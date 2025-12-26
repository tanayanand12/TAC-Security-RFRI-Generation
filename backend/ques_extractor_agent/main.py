from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path
from typing import List

from .segmenter import extract_pdf_pages, segment_pages_into_chunks, normalize_text_block
from .llm_extractor import call_llm_extract, merge_and_dedupe
from .cache_manager import load_cache, save_cache
from . import get_logger
import os
from dotenv import load_dotenv

load_dotenv()

logger = get_logger(__name__)

def extract_questions_llm(input_path: str) -> List[str]:
    """
    High-level orchestration for question extraction.
    Handles caching, segmentation, LLM calls, and merging.
    """
    p = Path(input_path)
    if not p.exists():
        raise FileNotFoundError(input_path)
    logger.info("Starting question extraction for %s", p)

    doc_id = p.stem.replace(" ", "_")
    cache_dir = Path(__file__).parent / ".cache" / doc_id
    cache_dir.mkdir(parents=True, exist_ok=True)
    logger.debug("Using cache directory %s", cache_dir)

    # --- Check cache for merged output ---
    cached_final = load_cache(cache_dir / "merged_questions.json")
    if cached_final:
        logger.info("Loaded cached merged questions for %s", doc_id)
        return [q["question_text"] for q in cached_final["questions"]]

    # --- Load / extract text ---
    raw_text = load_cache(cache_dir / "raw_text.json")
    if raw_text:
        pages = raw_text
    else:
        logger.debug("No cached raw text for %s; extracting source document", doc_id)
        if p.suffix.lower() == ".pdf":
            pages = extract_pdf_pages(str(p))
        elif p.suffix.lower() == ".docx":
            from docx import Document
            doc = Document(str(p))
            text = normalize_text_block("\n".join(par.text for par in doc.paragraphs))
            pages = [(1, text)]
        else:
            text = normalize_text_block(p.read_text(encoding="utf-8"))
            pages = [(1, text)]
        save_cache(cache_dir / "raw_text.json", pages)
        logger.debug("Cached raw text for %s", doc_id)

    # Ensure newline characters are removed even for cached content
    pages = [(int(pno), normalize_text_block(text)) for pno, text in pages]

    # --- Segment into chunks ---
    chunks = segment_pages_into_chunks(pages, doc_id)
    save_cache(cache_dir / "chunks.json", [c.__dict__ for c in chunks])
    logger.info("Prepared %s chunks for extraction", len(chunks))

    # --- Extract per chunk ---
    all_results: List[dict] = [None] * len(chunks)

    def _extract_chunk(idx: int, chunk, chunk_file: Path) -> dict:
        res = call_llm_extract(p.stem, doc_id, chunk)
        payload = res.dict()
        save_cache(chunk_file, payload)
        logger.debug(
            "Cached new result for chunk %s (%s questions)",
            chunk.seq,
            len(res.questions),
        )
        return payload

    futures = {}
    with ThreadPoolExecutor(max_workers=3) as executor:
        for idx, ch in enumerate(chunks):
            chunk_file = cache_dir / f"chunk_{ch.seq:03d}.json"
            cached_chunk = load_cache(chunk_file)
            if cached_chunk:
                logger.info("Loaded cached chunk %s for %s", ch.seq, doc_id)
                all_results[idx] = cached_chunk
                continue

            futures[executor.submit(_extract_chunk, idx, ch, chunk_file)] = idx

        for future in as_completed(futures):
            idx = futures[future]
            all_results[idx] = future.result()

    all_results = [result for result in all_results if result is not None]

    # --- Merge and dedupe ---
    merged = merge_and_dedupe(all_results)
    save_cache(cache_dir / "merged_questions.json", merged)
    logger.info("Extracted %s unique questions for %s", len(merged["questions"]), doc_id)
    return [q["question_text"] for q in merged["questions"]]
