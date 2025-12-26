import hashlib
import json
from pathlib import Path

class LocalAnswerCache:
    """Tiny JSONL cache for storing RFI answers locally."""
    def __init__(self, path: str = "cache/rfi_answers.jsonl"):
        self.path = Path(path)
        self.path.parent.mkdir(parents=True, exist_ok=True)
        self._cache = {}
        self._load()

    def _load(self):
        if not self.path.exists():
            return
        try:
            with open(self.path, "r", encoding="utf-8") as f:
                for line in f:
                    rec = json.loads(line)
                    if "hash" in rec:
                        self._cache[rec["hash"]] = rec
            print(f"🧠 Loaded {len(self._cache)} cached answers")
        except Exception as e:
            print(f"[Cache] Failed to load cache: {e}")

    def _write(self, rec: dict):
        try:
            with open(self.path, "a", encoding="utf-8") as f:
                f.write(json.dumps(rec) + "\n")
        except Exception as e:
            print(f"[Cache] Failed to write cache: {e}")

    def _hash(self, question: str, contexts: list) -> str:
        # Combine question + source names to ensure uniqueness
        key = question + "||" + "|".join(
            f"{c.metadata.get('source','')}_{c.metadata.get('page_number')}" for c in contexts
        )
        return hashlib.sha1(key.encode("utf-8")).hexdigest()

    def get(self, question: str, contexts: list) -> dict | None:
        return self._cache.get(self._hash(question, contexts))

    def add(self, question: str, contexts: list, result: dict):
        h = self._hash(question, contexts)
        rec = {"hash": h, **result}
        self._cache[h] = rec
        self._write(rec)
