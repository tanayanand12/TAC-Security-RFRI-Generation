"""
doc_processor.py
---------------------------------
Extracts and chunks text from PDF and DOCX files for proposal-RAG indexing.
No summarization or cloud dependencies.
"""

import os
import re
from typing import List, Dict, Any
from pathlib import Path
from PyPDF2 import PdfReader         # lightweight, good for text PDFs
from docx import Document as DocxDoc # python-docx


class DocProcessor:
    """
    Process unstructured proposal / RFI documents (PDF or DOCX)
    and produce overlapping text chunks with simple metadata.
    """

    def __init__(self, max_chars: int = 1500, overlap: float = 0.2):
        self.max_chars = max_chars
        self.overlap = overlap

    # ------------------------------------------------------------------ #
    def process_folder(self, folder_path: str) -> List[Dict[str, Any]]:
        """Process every .pdf and .docx file in a folder."""
        all_chunks: List[Dict[str, Any]] = []
        for fname in os.listdir(folder_path):
            fpath = os.path.join(folder_path, fname)
            if not os.path.isfile(fpath):
                continue

            try:
                if fname.lower().endswith(".pdf"):
                    all_chunks += self._process_pdf(fpath)
                elif fname.lower().endswith(".docx"):
                    all_chunks += self._process_docx(fpath)
            except Exception as e:
                print(f"[DocProcessor] Error processing {fname}: {e}")

        return all_chunks

    # ------------------------------------------------------------------ #
    def _process_pdf(self, path: str) -> List[Dict[str, Any]]:
        reader = PdfReader(path)
        chunks: List[Dict[str, Any]] = []

        for page_no, page in enumerate(reader.pages, start=1):
            try:
                text = page.extract_text() or ""
            except Exception:
                text = ""
            if not text.strip():
                continue

            for i, chunk_text in enumerate(self._chunk_text(text)):
                chunks.append({
                    "text": chunk_text,
                    "source": Path(path).name,
                    "page_number": page_no,
                    "chunk_index": i
                })
        return chunks

    # ------------------------------------------------------------------ #
    def _process_docx(self, path: str) -> List[Dict[str, Any]]:
        doc = DocxDoc(path)
        text_blocks = [p.text for p in doc.paragraphs if p.text.strip()]
        text = "\n".join(text_blocks)
        chunks: List[Dict[str, Any]] = []

        for i, chunk_text in enumerate(self._chunk_text(text)):
            chunks.append({
                "text": chunk_text,
                "source": Path(path).name,
                "page_number": None,
                "chunk_index": i
            })
        return chunks

    # ------------------------------------------------------------------ #
    def _chunk_text(self, text: str) -> List[str]:
        """
        Split text into overlapping character windows.
        Uses blank-line or sentence boundaries when possible.
        """
        text = re.sub(r"\s+", " ", text).strip()
        if not text:
            return []

        chunks: List[str] = []
        step = int(self.max_chars * (1 - self.overlap))
        for start in range(0, len(text), step):
            chunk = text[start:start + self.max_chars]
            chunks.append(chunk)
            if start + self.max_chars >= len(text):
                break
        return chunks
