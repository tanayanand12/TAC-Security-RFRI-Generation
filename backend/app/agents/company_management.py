"""
Company Management API endpoints.
Handles company document indexing and profile management.
"""

import logging
import shutil
from pathlib import Path
from typing import List
from uuid import uuid4
from fastapi import APIRouter, Depends, HTTPException, Body, UploadFile, File, Form
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.config.database import get_db
from app.models.company import CompanyIndex
from app.models.company_document import CompanyDocument
from app.schemas.company import (
    CompanyIndexRequest,
    CompanyIndexResponse,
    CompanyIndexStatus
)
from app.services.company_indexer import CompanyIndexer
from app.constants import COMPANY_NAME

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/company", tags=["Company Management"])


@router.post("/upload-and-index", response_model=CompanyIndexResponse)
async def upload_and_index_documents(
    files: List[UploadFile] = File(..., description="Company capability documents (PDFs/DOCX)"),
    db: AsyncSession = Depends(get_db)
):
    """
    Upload and index company capability documents into FAISS.
    
    This endpoint:
    1. Accepts multiple PDF/DOCX file uploads
    2. Saves files temporarily
    3. Processes and creates embeddings using OpenAI
    4. Builds a FAISS index for fast similarity search
    5. Saves index metadata to database
    6. Cleans up temporary files
    
    The indexed documents will be used by Agent 2 (Eligibility Checker)
    to determine if the company meets RFP requirements.
    
    **Upload document types:**
    - Certifications (FedRAMP, ISO, SOC 2, etc.)
    - Past performance descriptions
    - Technical capability statements
    - Team resumes and qualifications
    - Company profile
    """
    temp_dir = None
    try:
        # Create temporary directory for uploaded files
        temp_id = str(uuid4())
        temp_dir = Path(f"uploads/company_docs_temp/{temp_id}")
        temp_dir.mkdir(parents=True, exist_ok=True)
        
        logger.info(f"Uploading {len(files)} files for company: {COMPANY_NAME}")
        
        # Save uploaded files
        for file in files:
            # Validate file type
            file_ext = Path(file.filename or "").suffix.lower()
            if file_ext not in [".pdf", ".docx", ".doc"]:
                raise HTTPException(
                    status_code=400,
                    detail=f"Invalid file type: {file.filename}. Only PDF and DOCX files allowed."
                )
            
            # Save file
            file_path = temp_dir / (file.filename or f"document{file_ext}")
            with open(file_path, "wb") as buffer:
                content = await file.read()
                buffer.write(content)
            
            logger.info(f"Saved: {file.filename}")
        
        # Index documents (using fixed company name)
        indexer = CompanyIndexer()
        company_index = await indexer.index_company_documents(
            company_name=COMPANY_NAME,
            docs_directory=str(temp_dir),
            db=db
        )
        
        return CompanyIndexResponse(
            id=company_index.id,
            company_name=company_index.company_name,
            index_path=company_index.index_path,
            documents_count=company_index.documents_count,
            last_indexed_at=company_index.last_indexed_at,
            message=f"Successfully uploaded and indexed {len(files)} documents ({company_index.documents_count} chunks) for {company_index.company_name}"
        )
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error indexing company documents: {e}", exc_info=True)
        raise HTTPException(
            status_code=500,
            detail=f"Failed to index company documents: {str(e)}"
        )
    finally:
        # Clean up temporary directory
        if temp_dir and temp_dir.exists():
            try:
                shutil.rmtree(temp_dir)
                logger.info(f"Cleaned up temporary directory: {temp_dir}")
            except Exception as e:
                logger.warning(f"Failed to clean up temp directory: {e}")


@router.post("/index-from-directory", response_model=CompanyIndexResponse)
async def index_from_directory(
    request: CompanyIndexRequest = Body(...),
    db: AsyncSession = Depends(get_db)
):
    """
    Index company documents from an existing directory (for local/dev use).
    
    This is useful when you have company documents already on the server.
    For production use, prefer POST /upload-and-index to upload files via API.
    
    **Example directory structure:**
    ```
    input_docs/company_docs/
    ├── certifications/
    │   ├── fedramp_authorization.pdf
    │   └── iso27001_certificate.pdf
    ├── past_performance/
    │   └── project_descriptions.pdf
    └── capabilities/
        └── technical_capabilities.pdf
    ```
    """
    try:
        # Validate directory exists
        docs_path = Path(request.docs_directory)
        if not docs_path.exists():
            raise HTTPException(
                status_code=404,
                detail=f"Documents directory not found: {request.docs_directory}"
            )
        
        # Index documents
        indexer = CompanyIndexer()
        company_index = await indexer.index_company_documents(
            company_name=request.company_name,
            docs_directory=request.docs_directory,
            db=db
        )
        
        return CompanyIndexResponse(
            id=company_index.id,
            company_name=company_index.company_name,
            index_path=company_index.index_path,
            documents_count=company_index.documents_count,
            last_indexed_at=company_index.last_indexed_at,
            message=f"Successfully indexed {company_index.documents_count} document chunks for {company_index.company_name}"
        )
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error indexing company documents: {e}", exc_info=True)
        raise HTTPException(
            status_code=500,
            detail=f"Failed to index company documents: {str(e)}"
        )


@router.get("/status", response_model=List[CompanyIndexStatus])
async def list_indexed_companies(
    db: AsyncSession = Depends(get_db)
):
    """
    List all companies that have been indexed.
    
    Returns information about each indexed company including:
    - Company name
    - Index path
    - Number of documents indexed
    - Last indexing timestamp
    """
    result = await db.execute(select(CompanyIndex))
    companies = result.scalars().all()
    return companies


@router.get("/{company_name}", response_model=CompanyIndexStatus)
async def get_company_index_status(
    company_name: str,
    db: AsyncSession = Depends(get_db)
):
    """
    Get indexing status for a specific company.
    
    Returns detailed information about the company's indexed documents.
    """
    indexer = CompanyIndexer()
    company_index = await indexer.get_company_index(company_name, db)
    
    if not company_index:
        raise HTTPException(
            status_code=404,
            detail=f"Company '{company_name}' not found. Please index company documents first."
        )
    
    return company_index


@router.get("/{company_name}/documents")
async def list_company_documents(
    company_name: str,
    db: AsyncSession = Depends(get_db)
):
    """
    List all documents uploaded for a specific company.
    
    Returns information about each document including:
    - Document name
    - Document type (certification, past_performance, capability, etc.)
    - File size
    - Number of chunks extracted
    - Upload timestamp
    """
    # Get company index
    indexer = CompanyIndexer()
    company_index = await indexer.get_company_index(company_name, db)
    
    if not company_index:
        raise HTTPException(
            status_code=404,
            detail=f"Company '{company_name}' not found"
        )
    
    # Get all documents for this company
    result = await db.execute(
        select(CompanyDocument)
        .where(CompanyDocument.company_index_id == company_index.id)
        .order_by(CompanyDocument.uploaded_at.desc())
    )
    documents = result.scalars().all()
    
    return {
        "company_name": company_name,
        "total_documents": len(documents),
        "documents": [
            {
                "id": str(doc.id),
                "document_name": doc.document_name,
                "document_type": doc.document_type,
                "file_size": doc.file_size,
                "chunks_count": doc.chunks_count,
                "uploaded_at": doc.uploaded_at.isoformat()
            }
            for doc in documents
        ]
    }


@router.delete("/{company_name}")
async def delete_company_index(
    company_name: str,
    db: AsyncSession = Depends(get_db)
):
    """
    Delete a company's index from the database.
    
    This will also delete all associated document records (cascades).
    Note: This does not delete the FAISS index files from disk.
    To fully remove, manually delete the index directory.
    """
    result = await db.execute(
        select(CompanyIndex).where(CompanyIndex.company_name == company_name)
    )
    company_index = result.scalar_one_or_none()
    
    if not company_index:
        raise HTTPException(
            status_code=404,
            detail=f"Company '{company_name}' not found"
        )
    
    await db.delete(company_index)
    await db.commit()
    
    logger.info(f"Deleted company index: {company_name}")
    
    return {
        "message": f"Company index for '{company_name}' deleted successfully",
        "note": f"FAISS index files at {company_index.index_path} not deleted. Remove manually if needed."
    }

