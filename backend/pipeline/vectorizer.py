"""
vectorization.py
---------------------------------
Fast embedding module with batching + simple on-disk cache + progress bars.
"""

import os
import time
import json
import hashlib
import logging
import math
from typing import List, Dict, Any, Optional
from pathlib import Path

import numpy as np
from dotenv import load_dotenv
import openai
from tqdm import tqdm  # <-- NEW

logger = logging.getLogger(__name__)

from dotenv import load_dotenv

load_dotenv()
OPENAI_API_KEY = os.getenv("OPENAI_API_KEY")

def _norm_text(s: str) -> str:
    return " ".join((s or "").split())


def _sha1(s: str) -> str:
    return hashlib.sha1(s.encode("utf-8")).hexdigest()


class VectorizationModule:
    """
    Embeds text chunks efficiently:
      - Batches requests
      - Optional smaller model for speed
      - Simple JSON cache by content-hash
      - Progress bars with 1/total + batch indicators
    """

    def __init__(
        self,
        model: str = "text-embedding-3-large",  # switch to "text-embedding-3-small" for speed
        batch_size: int = 128,
        cache_path: Optional[str] = "cache/embeddings_cache.jsonl",
        max_retries: int = 5,
        retry_base_delay: float = 1.0,
    ):
        load_dotenv()
        self.model = model
        self.batch_size = batch_size
        self.cache_path = cache_path
        self.max_retries = max_retries
        self.retry_base_delay = retry_base_delay

        api_key = OPENAI_API_KEY
        if not api_key:
            raise ValueError("Missing OPENAI_API_KEY")
        self.client = openai.OpenAI(api_key=api_key)

        self._cache = {}
        if self.cache_path:
            self._load_cache()

    # ---------------------------- public API ---------------------------- #
    def embed_chunks(self, chunks: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
        """
        Takes [{'text': ..., ...}, ...] -> attaches 'embedding' using batched calls.
        Shows a tqdm progress bar with 1/total done and current batch x/y.
        Uses cache to skip duplicates.
        """
        total = len(chunks)
        cached = 0

        to_embed_texts: List[str] = []
        to_embed_keys: List[int] = []

        # First pass: fill from cache where possible
        for i, ch in enumerate(chunks):
            txt = _norm_text(ch.get("text", ""))
            if not txt:
                continue
            h = _sha1(txt)
            cached_vec = self._cache.get(h)
            if cached_vec is not None:
                ch["embedding"] = cached_vec
                cached += 1
            else:
                to_embed_texts.append(txt)
                to_embed_keys.append(i)

        # Progress bar across ALL chunks (cached count pre-filled)
        pbar = tqdm(
            total=total,
            initial=cached,
            desc=f"Embedding chunks",
            unit="chunk",
            bar_format="{l_bar}{bar} {n_fmt}/{total_fmt} [{elapsed}<{remaining}]"
        )

        # Batch the remainder
        n_batches = math.ceil(len(to_embed_texts) / self.batch_size) if to_embed_texts else 0
        for b in range(n_batches):
            start = b * self.batch_size
            end = start + self.batch_size
            batch = to_embed_texts[start:end]
            key_slice = to_embed_keys[start:end]

            # show which batch we’re on
            pbar.set_postfix_str(f"batch {b+1}/{n_batches}")

            embs = self._embed_batch(batch)  # List[List[float]]

            for idx_in_batch, emb in enumerate(embs):
                chunk_idx = key_slice[idx_in_batch]
                txt = _norm_text(chunks[chunk_idx]["text"])
                h = _sha1(txt)
                chunks[chunk_idx]["embedding"] = emb
                self._cache[h] = emb
                if self.cache_path:
                    self._append_cache_record(h, emb)

            # advance by how many we just embedded
            pbar.update(len(batch))

        pbar.close()
        return [c for c in chunks if "embedding" in c]

    def embed_query(self, query: str) -> np.ndarray:
        vec = self._embed_batch([_norm_text(query)])[0]
        return np.array(vec, dtype=np.float32)

    # --------------------------- internals ------------------------------ #
    def _embed_batch(self, texts: List[str]) -> List[List[float]]:
        # robust retry on rate limits/transient errors
        for attempt in range(1, self.max_retries + 1):
            try:
                resp = self.client.embeddings.create(model=self.model, input=texts)
                return [d.embedding for d in resp.data]
            except Exception as e:
                wait = self.retry_base_delay * (2 ** (attempt - 1))
                logger.warning(
                    f"Embedding batch failed (attempt {attempt}/{self.max_retries}): {e}. "
                    f"Retrying in {wait:.1f}s"
                )
                time.sleep(wait)
        # final attempt without catching to surface error
        resp = self.client.embeddings.create(model=self.model, input=texts)
        return [d.embedding for d in resp.data]

    # ---------------------------- caching ------------------------------- #
    def _load_cache(self):
        path = Path(self.cache_path)
        if not path.exists():
            path.parent.mkdir(parents=True, exist_ok=True)
            return
        try:
            with path.open("r", encoding="utf-8") as f:
                for line in f:
                    line = line.strip()
                    if not line:
                        continue
                    rec = json.loads(line)
                    h = rec.get("hash")
                    emb = rec.get("embedding")
                    if h and emb:
                        self._cache[h] = emb
            logger.info(f"Loaded {len(self._cache)} cached embeddings from {self.cache_path}")
        except Exception as e:
            logger.warning(f"Failed to load cache {self.cache_path}: {e}")

    def _append_cache_record(self, h: str, emb: List[float]):
        try:
            with open(self.cache_path, "a", encoding="utf-8") as f:
                f.write(json.dumps({"hash": h, "embedding": emb}) + "\n")
        except Exception as e:
            logger.warning(f"Failed to append cache record: {e}")
