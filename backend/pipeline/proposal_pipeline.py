"""
proposal_pipeline.py
---------------------------------
End-to-end local RAG pipeline for proposal / RFI automation.
Processes documents → builds FAISS index → answers RFI questions.
"""

import os
import re
import json
import logging
import argparse
from pathlib import Path
from typing import List, Dict, Any

from .doc_processor import DocProcessor
from .faiss_db_manager import FaissVectorDB
from .proposal_rag_module import ProposalRAG
from .local_answer_cache import LocalAnswerCache
import asyncio
from tqdm.asyncio import tqdm_asyncio
# You should already have your vectorization module; for now we assume:
from .vectorizer import VectorizationModule  # simple OpenAI embedding wrapper
from ques_extractor_agent.main import extract_questions_llm


logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


class ProposalPipeline:
    """Main orchestrator for building the local index and generating RFI answers."""

    def __init__(self):
        self.doc_processor = DocProcessor()
        self.vectorizer = VectorizationModule()
        self.vector_db = FaissVectorDB()
        self.rag = ProposalRAG()

    # ------------------------------------------------------------------ #
    def process_docs(self, input_dir: str, index_dir: str = "indexes/proposal_index") -> bool:
        """Extract text, chunk, embed, and store in local FAISS index."""
        try:
            logger.info(f"Processing documents in: {input_dir}")
            chunks = self.doc_processor.process_folder(input_dir)
            logger.info(f"Extracted {len(chunks)} chunks from documents")

            # Create embeddings
            embedded = self.vectorizer.embed_chunks(chunks)
            logger.info("Embeddings created")

            # Add to vector DB
            self.vector_db.add_documents(embedded)
            Path(index_dir).parent.mkdir(parents=True, exist_ok=True)
            self.vector_db.save(index_dir)
            logger.info(f"Index saved locally at: {index_dir}")

            return True
        except Exception as e:
            logger.error(f"Error processing documents: {e}")
            return False

    # ------------------------------------------------------------------ #

    async def query_rfi(self, rfi_path: str, index_dir: str, output_path: str, top_k: int = 5) -> None:
        """Parse RFI questions and generate answers concurrently (limit=3)."""
        try:
            if not self.vector_db.load(index_dir):
                raise ValueError(f"Index not found at {index_dir}")

            questions = self._extract_questions(rfi_path)
            logger.info(f"Found {len(questions)} questions in RFI")

            cache = LocalAnswerCache("cache/rfi_answers.jsonl")
            semaphore = asyncio.Semaphore(3)  # concurrency limit = 3
            answers = []
            tqdm_bar = tqdm_asyncio(total=len(questions), desc="Generating answers")

            async def handle_question(q_no: int, question: str):
                async with semaphore:
                    q_emb = self.vectorizer.embed_query(question)
                    results, scores = self.vector_db.similarity_search(q_emb, k=top_k)
                    contexts = self.vector_db.get_langchain_documents(results)

                    cached = cache.get(question, contexts)
                    if cached:
                        cached_result = dict(cached)
                        cached_result.pop("hash", None)
                        tqdm_bar.write(f"⚡ Cached → [{q_no}] {question[:80]}...")
                        return cached_result

                    answer_text = await self.rag.async_generate_answer(question, contexts)
                    citations = [
                        {
                            "id": f"[{i+1}]",
                            "source": doc.metadata.get("source", "unknown"),
                            "page": doc.metadata.get("page_number"),
                        }
                        for i, doc in enumerate(contexts)
                    ]
                    result = {
                        "question": question,
                        "answer": answer_text,
                        "citations": citations,
                        "score_avg": float(sum(scores) / len(scores)) if scores else 0.0,
                    }
                    cache.add(question, contexts, result)
                    return result

            # progress bar for all questions
            results = await tqdm_bar.gather(
                *(handle_question(i, q) for i, q in enumerate(questions, start=1)),
                total=len(questions),
            )
            tqdm_bar.close()

            answers.extend(results)

            Path(output_path).parent.mkdir(parents=True, exist_ok=True)
            with open(output_path, "w", encoding="utf-8") as f:
                json.dump(answers, f, indent=2, ensure_ascii=False)
            logger.info(f"Answers written to {output_path}")

        except Exception as e:
            logger.error(f"Error answering RFI: {e}")

    # ------------------------------------------------------------------ #


    def _extract_questions(self, rfi_path: str):
        return extract_questions_llm(rfi_path)


# ---------------------------------------------------------------------- #
def main():
    parser = argparse.ArgumentParser(description="Proposal RAG pipeline (local mode)")
    sub = parser.add_subparsers(dest="command")

    # Build index
    p_proc = sub.add_parser("process", help="Process input docs and build index")
    p_proc.add_argument("--input_dir", "-i", default="input_docs/prepared_docs", help="Folder with proposal docs")
    p_proc.add_argument("--index_dir", "-x", default="indexes/proposal_index", help="Output index path")

    # Query RFI
    p_query = sub.add_parser("query", help="Generate answers for an RFI file")
    p_query.add_argument("--rfi_path", "-r", default="input/rfi/current_rfi.pdf", help="RFI PDF/DOCX/TXT path")
    p_query.add_argument("--index_dir", "-x", default="indexes/proposal_index", help="Index path")
    p_query.add_argument("--output_path", "-o", default="output/rfi_responses/current_rfi_answers.json", help="Where to save answers")
    p_query.add_argument("--top_k", "-k", type=int, default=5, help="Number of context chunks to retrieve")

    args = parser.parse_args()
    pipeline = ProposalPipeline()

    if args.command == "process":
        ok = pipeline.process_docs(args.input_dir, args.index_dir)
        print("✅ Index built" if ok else "❌ Failed to build index")
    elif args.command == "query":
        pipeline.query_rfi(args.rfi_path, args.index_dir, args.output_path, args.top_k)
        print("✅ Answers generated and saved")
    else:
        parser.print_help()


if __name__ == "__main__":
    main()
