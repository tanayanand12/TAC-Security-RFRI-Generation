"""
faiss_db_manager.py
---------------------------------
Minimal FAISS-based vector store for proposal-RAG.
Stores embeddings and metadata locally.
"""

import os
import json
import numpy as np
import faiss
import logging
from typing import List, Dict, Any, Tuple
from langchain_core.documents import Document

logger = logging.getLogger(__name__)


class FaissVectorDB:
    """Simple FAISS vector index with metadata tracking."""

    def __init__(self, dimension: int = None):
        self.dimension = dimension
        self.index = None
        self.documents: List[Dict[str, Any]] = []
        self.is_populated = False

    # ------------------------------------------------------------------ #
    def add_documents(self, documents: List[Dict[str, Any]]) -> bool:
        """Add embedded documents to FAISS index."""
        if not documents:
            logger.warning("No documents to add")
            return False

        try:
            embeddings = [doc["embedding"] for doc in documents if "embedding" in doc]
            if not embeddings:
                raise ValueError("No embeddings found")

            if self.dimension is None:
                self.dimension = len(embeddings[0])
                self.index = faiss.IndexFlatIP(self.dimension)
                logger.info(f"Initialized FAISS index, dim={self.dimension}")

            emb_arr = np.array(embeddings, dtype=np.float32)
            faiss.normalize_L2(emb_arr)
            self.index.add(emb_arr)

            # Store metadata
            for doc in documents:
                meta = dict(doc)
                meta.pop("embedding", None)
                self.documents.append(meta)

            self.is_populated = True
            logger.info(f"Added {len(documents)} docs to FAISS")
            return True
        except Exception as e:
            logger.error(f"Add docs error: {e}")
            return False

    # ------------------------------------------------------------------ #
    def similarity_search(
        self,
        query_embedding: np.ndarray,
        k: int = 5
    ) -> Tuple[List[Dict[str, Any]], List[float]]:
        """Return top-k similar documents."""
        if not self.is_populated or self.index is None:
            logger.warning("Index empty")
            return [], []

        q = np.array([query_embedding], dtype=np.float32)
        faiss.normalize_L2(q)
        scores, idxs = self.index.search(q, k)
        scores = scores[0]
        idxs = idxs[0]

        results, result_scores = [], []
        for i, ix in enumerate(idxs):
            if ix < 0 or ix >= len(self.documents):
                continue
            results.append(self.documents[ix])
            result_scores.append(float(scores[i]))
        return results, result_scores

    # ------------------------------------------------------------------ #
    def save(self, path: str) -> bool:
        """Save index and metadata to disk."""
        try:
            os.makedirs(os.path.dirname(path), exist_ok=True)
            faiss.write_index(self.index, f"{path}.index")
            with open(f"{path}.meta.json", "w", encoding="utf-8") as f:
                json.dump(self.documents, f, indent=2, ensure_ascii=False)
            logger.info(f"Saved index to {path}")
            return True
        except Exception as e:
            logger.error(f"Save error: {e}")
            return False

    # ------------------------------------------------------------------ #
    def load(self, path: str) -> bool:
        """Load index and metadata."""
        try:
            idx_path = f"{path}.index"
            meta_path = f"{path}.meta.json"
            if not os.path.exists(idx_path):
                logger.error(f"No index found at {idx_path}")
                return False

            self.index = faiss.read_index(idx_path)
            with open(meta_path, "r", encoding="utf-8") as f:
                self.documents = json.load(f)

            self.dimension = self.index.d
            self.is_populated = True
            logger.info(f"Loaded index ({len(self.documents)} docs)")
            return True
        except Exception as e:
            logger.error(f"Load error: {e}")
            return False

    # ------------------------------------------------------------------ #
    def get_langchain_documents(self, docs: List[Dict[str, Any]]) -> List[Document]:
        """Convert stored chunks to LangChain-style Documents."""
        lang_docs = []
        for d in docs:
            txt = d.get("text", "")
            meta = {k: v for k, v in d.items() if k != "text"}
            lang_docs.append(Document(page_content=txt, metadata=meta))
        return lang_docs