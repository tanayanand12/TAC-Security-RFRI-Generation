"""
Company document indexing service.
Reuses existing pipeline components to index company capability documents into FAISS.

FIXED: Index merge order - now properly loads existing index BEFORE adding new documents.
"""

import logging
from pathlib import Path
from datetime import datetime
from typing import Optional
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from pipeline.doc_processor import DocProcessor
from pipeline.vectorizer import VectorizationModule
from pipeline.faiss_db_manager import FaissVectorDB
from app.models.company import CompanyIndex
from app.models.company_document import CompanyDocument

logger = logging.getLogger(__name__)


class CompanyIndexer:
    """
    Service for indexing company documents into FAISS.
    
    Reuses the same pipeline as proposal indexing:
    1. Process PDFs/DOCX files
    2. Create embeddings
    3. Build FAISS index
    4. Store index path in database
    """
    
    def __init__(self):
        self.doc_processor = DocProcessor()
        self.vectorizer = VectorizationModule()
        self.vector_db = FaissVectorDB()
    
    async def index_company_documents(
        self,
        company_name: str,
        docs_directory: str,
        db: AsyncSession
    ) -> CompanyIndex:
        """
        Index company documents and create/update FAISS index.
        
        Args:
            company_name: Name of the company
            docs_directory: Path to directory containing company documents
            db: Database session
            
        Returns:
            CompanyIndex record
        """
        try:
            logger.info(f"Starting indexing for company: {company_name}")
            docs_path = Path(docs_directory)
            
            if not docs_path.exists():
                raise FileNotFoundError(f"Documents directory not found: {docs_directory}")
            
            # Determine index path
            company_slug = company_name.lower().replace(" ", "_").replace("-", "_")
            index_dir = f"indexes/company_{company_slug}_index"
            Path(index_dir).parent.mkdir(parents=True, exist_ok=True)
            
            # =========================================================
            # FIXED: Check for existing index FIRST, before processing
            # =========================================================
            result = await db.execute(
                select(CompanyIndex).where(CompanyIndex.company_name == company_name)
            )
            existing_company_index = result.scalar_one_or_none()
            
            # Load existing FAISS index if it exists
            existing_doc_count = 0
            if existing_company_index and Path(f"{existing_company_index.index_path}.index").exists():
                logger.info(f"Loading existing index for {company_name} from {existing_company_index.index_path}")
                if self.vector_db.load(existing_company_index.index_path):
                    existing_doc_count = len(self.vector_db.documents)
                    logger.info(f"✅ Loaded existing index with {existing_doc_count} documents")
                else:
                    logger.warning(f"⚠️ Failed to load existing index, will create new one")
                    self.vector_db = FaissVectorDB()  # Reset to fresh instance
            else:
                logger.info(f"No existing index found for {company_name}, creating new one")
            
            # 1. Process documents
            logger.info(f"Processing documents in: {docs_directory}")
            chunks = self.doc_processor.process_folder(docs_directory)
            logger.info(f"Extracted {len(chunks)} chunks from company documents")
            
            # Track document metadata
            doc_files = {}  # filename -> {size, chunks_count}
            for chunk in chunks:
                source = chunk.get("source", "")
                if source not in doc_files:
                    doc_files[source] = {"chunks": 0, "size": 0}
                doc_files[source]["chunks"] += 1
            
            if not chunks:
                raise ValueError(f"No documents found in {docs_directory}")
            
            # 2. Create embeddings for new documents
            logger.info("Creating embeddings...")
            embedded = self.vectorizer.embed_chunks(chunks)
            logger.info(f"Created {len(embedded)} embeddings")
            
            # 3. Add new documents to index (existing or new)
            logger.info("Adding documents to FAISS index...")
            self.vector_db.add_documents(embedded)
            
            total_docs = len(self.vector_db.documents)
            logger.info(f"Index now contains {total_docs} total documents ({existing_doc_count} existing + {len(embedded)} new)")
            
            # 4. Save the merged index
            self.vector_db.save(index_dir)
            logger.info(f"✅ FAISS index saved to: {index_dir}")
            
            # 4.5 Invalidate proposal answer cache since company docs changed
            import shutil
            cache_dir = Path("cache/proposal_answers")
            if cache_dir.exists():
                shutil.rmtree(cache_dir)
                logger.info("🗑️ Cleared proposal answer cache (company docs updated)")
            # ==============================


            # 5. Update or create database record
            if existing_company_index:
                # Update existing record
                existing_company_index.documents_count = total_docs
                existing_company_index.last_indexed_at = datetime.utcnow()
                company_index = existing_company_index
                logger.info(f"Updated index record for {company_name}: {total_docs} total chunks")
            else:
                # Create new record
                company_index = CompanyIndex(
                    company_name=company_name,
                    index_path=index_dir,
                    documents_count=len(chunks),
                    last_indexed_at=datetime.utcnow()
                )
                db.add(company_index)
                await db.flush()  # Get ID
                logger.info(f"Created new index record for {company_name}")
            
            # 6. Create document records (only for new documents)
            for filename, info in doc_files.items():
                # Check if document already exists
                existing_doc = await db.execute(
                    select(CompanyDocument).where(
                        CompanyDocument.company_index_id == company_index.id,
                        CompanyDocument.document_name == filename
                    )
                )
                if existing_doc.scalar_one_or_none():
                    logger.info(f"Document {filename} already indexed, skipping record creation")
                    continue
                
                # Infer document type from filename
                doc_type = self._infer_document_type(filename)
                
                file_path = str(Path(docs_directory) / filename)
                file_size = Path(file_path).stat().st_size if Path(file_path).exists() else 0
                
                company_doc = CompanyDocument(
                    company_index_id=company_index.id,
                    document_name=filename,
                    document_type=doc_type,
                    file_path=file_path,
                    file_size=file_size,
                    chunks_count=info["chunks"],
                    uploaded_at=datetime.utcnow()
                )
                db.add(company_doc)
                logger.info(f"Added document record: {filename} ({doc_type})")
            
            await db.commit()
            await db.refresh(company_index)
            
            logger.info(
                f"✅ Company indexing complete for {company_name}: "
                f"{len(chunks)} new chunks added, {total_docs} total in index"
            )
            
            return company_index
            
        except Exception as e:
            logger.error(f"Error indexing company documents: {e}", exc_info=True)
            raise
    
    async def get_company_index(
        self,
        company_name: str,
        db: AsyncSession
    ) -> Optional[CompanyIndex]:
        """
        Get company index record from database.
        
        Args:
            company_name: Name of the company
            db: Database session
            
        Returns:
            CompanyIndex or None if not found
        """
        result = await db.execute(
            select(CompanyIndex).where(CompanyIndex.company_name == company_name)
        )
        return result.scalar_one_or_none()
    
    def load_company_faiss_index(self, index_path: str) -> FaissVectorDB:
        """
        Load FAISS index from disk.
        
        Args:
            index_path: Path to the index directory
            
        Returns:
            Loaded FaissVectorDB
        """
        vector_db = FaissVectorDB()
        if not vector_db.load(index_path):
            raise FileNotFoundError(f"Failed to load FAISS index from: {index_path}")
        return vector_db
    
    async def reset_company_index(
        self,
        company_name: str,
        db: AsyncSession
    ) -> bool:
        """
        Delete company index and all associated documents.
        Useful for re-indexing from scratch.
        
        Args:
            company_name: Name of the company
            db: Database session
            
        Returns:
            True if deleted, False if not found
        """
        result = await db.execute(
            select(CompanyIndex).where(CompanyIndex.company_name == company_name)
        )
        company_index = result.scalar_one_or_none()
        
        if not company_index:
            return False
        
        # Delete FAISS index files
        index_path = company_index.index_path
        for ext in [".index", ".meta.json"]:
            file_path = Path(f"{index_path}{ext}")
            if file_path.exists():
                file_path.unlink()
                logger.info(f"Deleted {file_path}")
        
        # Delete database records (cascade should handle CompanyDocument)
        await db.delete(company_index)
        await db.commit()
        
        logger.info(f"✅ Reset index for {company_name}")
        return True
    
    def _infer_document_type(self, filename: str) -> str:
        """
        Infer document type from filename.
        
        Args:
            filename: Document filename
            
        Returns:
            Document type category
        """
        filename_lower = filename.lower()
        
        if any(kw in filename_lower for kw in ["fedramp", "iso", "soc", "cert", "compliance"]):
            return "certification"
        elif any(kw in filename_lower for kw in ["project", "performance", "past", "client", "reference"]):
            return "past_performance"
        elif any(kw in filename_lower for kw in ["technical", "capability", "tech"]):
            return "capability"
        elif any(kw in filename_lower for kw in ["financial", "revenue", "balance"]):
            return "financial"
        elif any(kw in filename_lower for kw in ["insurance", "liability", "coverage"]):
            return "insurance"
        elif any(kw in filename_lower for kw in ["team", "resume", "cv", "staff"]):
            return "team"
        elif any(kw in filename_lower for kw in ["forensic", "incident", "chain", "custody", "witness"]):
            return "forensic"  # Added for your test documents
        else:
            return "general"


# CLI tool for indexing
if __name__ == "__main__":
    import argparse
    import asyncio
    from app.config.database import async_session_maker
    
    async def main():
        parser = argparse.ArgumentParser(description="Index company documents into FAISS")
        parser.add_argument("--company", required=True, help="Company name")
        parser.add_argument("--docs", required=True, help="Path to company documents directory")
        parser.add_argument("--reset", action="store_true", help="Reset existing index before indexing")
        args = parser.parse_args()
        
        indexer = CompanyIndexer()
        
        async with async_session_maker() as db:
            try:
                if args.reset:
                    print(f"Resetting index for {args.company}...")
                    await indexer.reset_company_index(args.company, db)
                
                result = await indexer.index_company_documents(
                    company_name=args.company,
                    docs_directory=args.docs,
                    db=db
                )
                print(f"\n✅ Success!")
                print(f"   Company: {result.company_name}")
                print(f"   Index: {result.index_path}")
                print(f"   Documents: {result.documents_count}")
                print(f"   Last indexed: {result.last_indexed_at}")
            except Exception as e:
                print(f"\n❌ Error: {e}")
                return 1
        
        return 0
    
    exit(asyncio.run(main()))


# """
# Company document indexing service.
# Reuses existing pipeline components to index company capability documents into FAISS.
# """

# import logging
# from pathlib import Path
# from datetime import datetime
# from typing import Optional
# from sqlalchemy.ext.asyncio import AsyncSession
# from sqlalchemy import select

# from pipeline.doc_processor import DocProcessor
# from pipeline.vectorizer import VectorizationModule
# from pipeline.faiss_db_manager import FaissVectorDB
# from app.models.company import CompanyIndex
# from app.models.company_document import CompanyDocument

# logger = logging.getLogger(__name__)


# class CompanyIndexer:
#     """
#     Service for indexing company documents into FAISS.
    
#     Reuses the same pipeline as proposal indexing:
#     1. Process PDFs/DOCX files
#     2. Create embeddings
#     3. Build FAISS index
#     4. Store index path in database
#     """
    
#     def __init__(self):
#         self.doc_processor = DocProcessor()
#         self.vectorizer = VectorizationModule()
#         self.vector_db = FaissVectorDB()
    
#     async def index_company_documents(
#         self,
#         company_name: str,
#         docs_directory: str,
#         db: AsyncSession
#     ) -> CompanyIndex:
#         """
#         Index company documents and create FAISS index.
        
#         Args:
#             company_name: Name of the company
#             docs_directory: Path to directory containing company documents
#             db: Database session
            
#         Returns:
#             CompanyIndex record
#         """
#         try:
#             logger.info(f"Starting indexing for company: {company_name}")
#             docs_path = Path(docs_directory)
            
#             if not docs_path.exists():
#                 raise FileNotFoundError(f"Documents directory not found: {docs_directory}")
            
#             # 1. Process documents and track each file
#             logger.info(f"Processing documents in: {docs_directory}")
#             chunks = self.doc_processor.process_folder(docs_directory)
#             logger.info(f"Extracted {len(chunks)} chunks from company documents")
            
#             # Track document metadata
#             doc_files = {}  # filename -> {size, chunks_count}
#             for chunk in chunks:
#                 source = chunk.get("source", "")
#                 if source not in doc_files:
#                     doc_files[source] = {"chunks": 0, "size": 0}
#                 doc_files[source]["chunks"] += 1
            
#             if not chunks:
#                 raise ValueError(f"No documents found in {docs_directory}")
            
#             # 2. Create embeddings
#             logger.info("Creating embeddings...")
#             embedded = self.vectorizer.embed_chunks(chunks)
#             logger.info(f"Created {len(embedded)} embeddings")
            
#             # 3. Build FAISS index
#             logger.info("Building FAISS index...")
#             self.vector_db.add_documents(embedded)
            
#             # 4. Save index
#             company_slug = company_name.lower().replace(" ", "_").replace("-", "_")
#             index_dir = f"indexes/company_{company_slug}_index"
#             Path(index_dir).parent.mkdir(parents=True, exist_ok=True)
            
#             self.vector_db.save(index_dir)
#             logger.info(f"FAISS index saved to: {index_dir}")
            
#             # 5. Update or create database record
#             result = await db.execute(
#                 select(CompanyIndex).where(CompanyIndex.company_name == company_name)
#             )
#             company_index = result.scalar_one_or_none()
            
#             if company_index:
#                 # Update existing - add to existing index, don't replace
#                 logger.info(f"Adding documents to existing index for {company_name}")
                
#                 # Load existing FAISS index
#                 existing_vector_db = FaissVectorDB()
#                 if existing_vector_db.load(company_index.index_path):
#                     logger.info(f"Loaded existing index with {len(existing_vector_db.documents)} documents")
#                     # Add new documents to existing index
#                     self.vector_db = existing_vector_db
#                     self.vector_db.add_documents(embedded)
#                     logger.info(f"Added {len(embedded)} new chunks to existing index")
                
#                 # Update counts
#                 company_index.documents_count += len(chunks)
#                 company_index.last_indexed_at = datetime.utcnow()
#                 logger.info(f"Updated index for {company_name}: now {company_index.documents_count} total chunks")
#             else:
#                 # Create new
#                 company_index = CompanyIndex(
#                     company_name=company_name,
#                     index_path=index_dir,
#                     documents_count=len(chunks),
#                     last_indexed_at=datetime.utcnow()
#                 )
#                 db.add(company_index)
#                 await db.flush()  # Get ID
#                 logger.info(f"Created new index record for {company_name}")
            
#             # 6. Create document records (only for new documents)
#             for filename, info in doc_files.items():
#                 # Check if document already exists
#                 existing_doc = await db.execute(
#                     select(CompanyDocument).where(
#                         CompanyDocument.company_index_id == company_index.id,
#                         CompanyDocument.document_name == filename
#                     )
#                 )
#                 if existing_doc.scalar_one_or_none():
#                     logger.info(f"Document {filename} already indexed, skipping")
#                     continue
                
#                 # Infer document type from filename
#                 doc_type = self._infer_document_type(filename)
                
#                 file_path = str(Path(docs_directory) / filename)
#                 file_size = Path(file_path).stat().st_size if Path(file_path).exists() else 0
                
#                 company_doc = CompanyDocument(
#                     company_index_id=company_index.id,
#                     document_name=filename,
#                     document_type=doc_type,
#                     file_path=file_path,
#                     file_size=file_size,
#                     chunks_count=info["chunks"],
#                     uploaded_at=datetime.utcnow()
#                 )
#                 db.add(company_doc)
#                 logger.info(f"Added document record: {filename} ({doc_type})")
            
#             await db.commit()
#             await db.refresh(company_index)
            
#             logger.info(
#                 f"✅ Company indexing complete for {company_name}: "
#                 f"{len(chunks)} chunks indexed"
#             )
            
#             return company_index
            
#         except Exception as e:
#             logger.error(f"Error indexing company documents: {e}", exc_info=True)
#             raise
    
#     async def get_company_index(
#         self,
#         company_name: str,
#         db: AsyncSession
#     ) -> Optional[CompanyIndex]:
#         """
#         Get company index record from database.
        
#         Args:
#             company_name: Name of the company
#             db: Database session
            
#         Returns:
#             CompanyIndex or None if not found
#         """
#         result = await db.execute(
#             select(CompanyIndex).where(CompanyIndex.company_name == company_name)
#         )
#         return result.scalar_one_or_none()
    
#     def load_company_faiss_index(self, index_path: str) -> FaissVectorDB:
#         """
#         Load FAISS index from disk.
        
#         Args:
#             index_path: Path to the index directory
            
#         Returns:
#             Loaded FaissVectorDB
#         """
#         vector_db = FaissVectorDB()
#         if not vector_db.load(index_path):
#             raise FileNotFoundError(f"Failed to load FAISS index from: {index_path}")
#         return vector_db
    
#     def _infer_document_type(self, filename: str) -> str:
#         """
#         Infer document type from filename.
        
#         Args:
#             filename: Document filename
            
#         Returns:
#             Document type category
#         """
#         filename_lower = filename.lower()
        
#         if any(kw in filename_lower for kw in ["fedramp", "iso", "soc", "cert", "compliance"]):
#             return "certification"
#         elif any(kw in filename_lower for kw in ["project", "performance", "past", "client", "reference"]):
#             return "past_performance"
#         elif any(kw in filename_lower for kw in ["technical", "capability", "tech"]):
#             return "capability"
#         elif any(kw in filename_lower for kw in ["financial", "revenue", "balance"]):
#             return "financial"
#         elif any(kw in filename_lower for kw in ["insurance", "liability", "coverage"]):
#             return "insurance"
#         elif any(kw in filename_lower for kw in ["team", "resume", "cv", "staff"]):
#             return "team"
#         else:
#             return "general"


# # CLI tool for indexing
# if __name__ == "__main__":
#     import argparse
#     import asyncio
#     from app.config.database import async_session_maker
    
#     async def main():
#         parser = argparse.ArgumentParser(description="Index company documents into FAISS")
#         parser.add_argument("--company", required=True, help="Company name")
#         parser.add_argument("--docs", required=True, help="Path to company documents directory")
#         args = parser.parse_args()
        
#         indexer = CompanyIndexer()
        
#         async with async_session_maker() as db:
#             try:
#                 result = await indexer.index_company_documents(
#                     company_name=args.company,
#                     docs_directory=args.docs,
#                     db=db
#                 )
#                 print(f"\n✅ Success!")
#                 print(f"   Company: {result.company_name}")
#                 print(f"   Index: {result.index_path}")
#                 print(f"   Documents: {result.documents_count}")
#                 print(f"   Last indexed: {result.last_indexed_at}")
#             except Exception as e:
#                 print(f"\n❌ Error: {e}")
#                 return 1
        
#         return 0
    
#     exit(asyncio.run(main()))

