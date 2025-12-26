"""
Question extraction service.
Refactored from ques_extractor_agent for use as a service.
"""

import json
import logging
import time
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path
from typing import List, Dict, Any
from openai import OpenAI
from pydantic import BaseModel
from dotenv import load_dotenv
import os

# Import existing functionality from ques_extractor_agent
from ques_extractor_agent.segmenter import (
    extract_pdf_pages,
    segment_pages_into_chunks,
    normalize_text_block
)
from ques_extractor_agent.cache_manager import load_cache, save_cache

from app.prompts.question_extraction import QUESTION_EXTRACTION_PROMPT

load_dotenv()
logger = logging.getLogger(__name__)


class QuestionItem(BaseModel):
    question_id: str
    question_text: str
    question_type: str  # "direct", "indirect", or "requirement"
    context: str | None = None


class ChunkResult(BaseModel):
    doc_id: str
    chunk_seq: int
    questions: List[QuestionItem]


class ExtractorService:
    """Service for extracting questions from RFP/RFI documents."""
    
    def __init__(self):
        self.api_key = os.getenv("OPENAI_API_KEY")
        if not self.api_key:
            raise ValueError("OPENAI_API_KEY environment variable is not set")
        self.client = OpenAI(api_key=self.api_key)
        self.model = "gpt-4-turbo"
    
    def extract_questions(self, file_path: str) -> List[Dict[str, Any]]:
        """
        Extract questions from an RFP/RFI document.
        
        Args:
            file_path: Path to the RFP/RFI PDF or DOCX file
            
        Returns:
            List of question dictionaries with full metadata
        """
        p = Path(file_path)
        if not p.exists():
            raise FileNotFoundError(f"File not found: {file_path}")
        
        logger.info(f"Starting question extraction for {p.name}")
        
        doc_id = p.stem.replace(" ", "_")
        cache_dir = Path("cache/extractor") / doc_id
        cache_dir.mkdir(parents=True, exist_ok=True)
        
        # Check cache for merged output
        cached_final = load_cache(cache_dir / "merged_questions.json")
        if cached_final:
            logger.info(f"Loaded cached questions for {doc_id}")
            return cached_final["questions"]
        
        # Extract text from document
        raw_text = load_cache(cache_dir / "raw_text.json")
        if raw_text:
            pages = raw_text
        else:
            logger.debug(f"Extracting text from {p.name}")
            if p.suffix.lower() == ".pdf":
                pages = extract_pdf_pages(str(p))
            elif p.suffix.lower() in [".docx", ".doc"]:
                from docx import Document
                doc = Document(str(p))
                text = normalize_text_block("\n".join(par.text for par in doc.paragraphs))
                pages = [(1, text)]
            else:
                text = normalize_text_block(p.read_text(encoding="utf-8"))
                pages = [(1, text)]
            save_cache(cache_dir / "raw_text.json", pages)
        
        # Ensure newline characters are removed
        pages = [(int(pno), normalize_text_block(text)) for pno, text in pages]
        
        # Segment into chunks
        chunks = segment_pages_into_chunks(pages, doc_id)
        save_cache(cache_dir / "chunks.json", [c.__dict__ for c in chunks])
        logger.info(f"Prepared {len(chunks)} chunks for extraction")
        
        # Extract questions from each chunk
        all_results: List[dict] = [None] * len(chunks)
        
        def _extract_chunk(idx: int, chunk, chunk_file: Path) -> dict:
            res = self._call_llm_extract(p.stem, doc_id, chunk)
            payload = res.dict()
            save_cache(chunk_file, payload)
            return payload
        
        futures = {}
        with ThreadPoolExecutor(max_workers=3) as executor:
            for idx, ch in enumerate(chunks):
                chunk_file = cache_dir / f"chunk_{ch.seq:03d}.json"
                cached_chunk = load_cache(chunk_file)
                if cached_chunk:
                    logger.info(f"Loaded cached chunk {ch.seq}")
                    all_results[idx] = cached_chunk
                    continue
                
                futures[executor.submit(_extract_chunk, idx, ch, chunk_file)] = idx
            
            for future in as_completed(futures):
                idx = futures[future]
                all_results[idx] = future.result()
        
        all_results = [result for result in all_results if result is not None]
        
        # Merge and dedupe
        merged = self._merge_and_dedupe(all_results)
        save_cache(cache_dir / "merged_questions.json", merged)
        logger.info(f"Extracted {len(merged['questions'])} unique questions")
        
        return merged["questions"]
    
    def _call_llm_extract(self, doc_title: str, doc_id: str, chunk, max_retries: int = 3) -> ChunkResult:
        """Call LLM to extract questions from a text chunk."""
        for attempt in range(max_retries):
            try:
                prompt = self._build_user_prompt(doc_title, doc_id, chunk)
                
                resp = self.client.chat.completions.create(
                    model=self.model,
                    messages=[
                        {"role": "system", "content": QUESTION_EXTRACTION_PROMPT},
                        {"role": "user", "content": prompt},
                    ],
                    response_format={"type": "json_object"},
                )
                
                content = resp.choices[0].message.content.strip()
                
                # Clean potential markdown formatting
                if content.startswith("```json"):
                    content = content[7:]
                if content.endswith("```"):
                    content = content[:-3]
                content = content.strip()
                
                data = json.loads(content)
                result = ChunkResult(**data)
                
                logger.info(f"Chunk {chunk.seq} extracted {len(result.questions)} questions")
                return result
                
            except Exception as exc:
                logger.warning(f"Attempt {attempt + 1} failed: {exc}")
                if attempt == max_retries - 1:
                    logger.error(f"All retries exhausted for chunk {chunk.seq}")
                    return ChunkResult(doc_id=doc_id, chunk_seq=chunk.seq, questions=[])
                time.sleep(2 ** attempt)
        
        return ChunkResult(doc_id=doc_id, chunk_seq=chunk.seq, questions=[])
    
    def _build_user_prompt(self, doc_title: str, doc_id: str, chunk) -> str:
        """Build user prompt for question extraction."""
        schema = {"doc_id": doc_id, "chunk_seq": chunk.seq, "questions": []}
        return f"""
DOCUMENT: {doc_title}
CHUNK: pages {chunk.page_start}-{chunk.page_end}
SECTION PATH: {chunk.section_path}
QUESTION TYPE: {chunk.question_type_hint}

TEXT:
<<<BEGIN_TEXT
{chunk.text}
END_TEXT>>>

Return valid JSON matching:
{json.dumps(schema, indent=2)}
"""
    
    def _merge_and_dedupe(self, results: List[Dict[str, Any]]) -> Dict[str, Any]:
        """Merge results from multiple chunks and remove duplicates."""
        import re
        
        seen = set()
        out = []
        
        for r in results:
            for q in r.get("questions", []):
                # Normalize text for deduplication
                key = re.sub(r"\s+", " ", q["question_text"].strip())
                if key in seen:
                    continue
                seen.add(key)
                out.append(q)
        
        logger.info(f"Merged down to {len(out)} unique questions")
        return {"questions": out}

