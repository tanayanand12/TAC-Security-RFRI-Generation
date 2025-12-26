import re
from dataclasses import dataclass
from typing import List, Tuple, Optional

from PyPDF2 import PdfReader

from . import get_logger

logger = get_logger(__name__)

# --- Text normalization helper ---
def normalize_text_block(text: str) -> str:
    text = (text or "").replace("\u00A0", " ")
    text = text.replace("\n", " ")
    text = re.sub(r"[ \t]+", " ", text)
    return text.strip()

# --- Token counter (fallback if no tiktoken) ---
try:
    import tiktoken
    _enc = tiktoken.get_encoding("cl100k_base")
    def count_tokens(s: str) -> int: return len(_enc.encode(s))
except Exception:
    def count_tokens(s: str) -> int: return max(1, len(s) // 4)

CHUNK_TARGET_TOKENS = 1500
CHUNK_MAX_TOKENS = 2000

@dataclass
class Chunk:
    seq: int
    text: str
    page_start: int
    page_end: int
    section_path: List[str]
    question_type_hint: str
    expected_enum: Optional[str] = None

# --- PDF extraction ---
def extract_pdf_pages(pdf_path: str) -> List[Tuple[int, str]]:
    logger.info("Extracting pages from %s", pdf_path)
    reader = PdfReader(pdf_path)
    pages = []
    for i, p in enumerate(reader.pages, start=1):
        t = normalize_text_block(p.extract_text() or "")
        pages.append((i, t))
    logger.debug("Extracted %s pages from %s", len(pages), pdf_path)
    return pages

# --- Section / heading detection ---
_SECTION_RX = re.compile(r"(?imx)^\s*(?:\d{1,2}\.\s+[A-Z].+|(?:\d{1,2}\.\d{1,2})\s+[A-Z].+)$")

def detect_section_path(text: str) -> List[str]:
    lines = [l.strip() for l in text.splitlines() if l.strip()]
    for l in lines[:100]:
        m = _SECTION_RX.search(l)
        if m:
            return [m.group(0).split()[0]]
    return []

def infer_question_type(section_path: List[str]) -> str:
    joined = " ".join(section_path).lower()
    if "2.1" in joined or "paas" in joined: return "PaaS"
    if "2.2" in joined or "saas" in joined: return "SaaS"
    return "General"

# --- Chunk splitting helpers ---
def to_page_anchors(pages: List[Tuple[int, str]]) -> str:
    return "\n".join(f"[[p.{pno}]]\n{t}\n" for pno, t in pages)

def safe_slice(text: str, target_tokens: int, max_tokens: int) -> List[str]:
    paragraphs = re.split(r"\n{2,}", text)
    logger.debug("Segmenting %s paragraphs into chunks (target=%s max=%s)", len(paragraphs), target_tokens, max_tokens)
    out, cur, cur_tokens = [], [], 0
    for para in paragraphs:
        ptok = count_tokens(para)
        if cur_tokens + ptok > max_tokens and cur:
            out.append("\n\n".join(cur))
            cur, cur_tokens = [para], ptok
        else:
            cur.append(para); cur_tokens += ptok
            if cur_tokens >= target_tokens:
                out.append("\n\n".join(cur))
                cur, cur_tokens = [], 0
    if cur:
        out.append("\n\n".join(cur))
    logger.debug("Produced %s candidate chunks", len(out))
    return out

def segment_pages_into_chunks(pages: List[Tuple[int, str]], doc_id: str) -> List[Chunk]:
    joined = to_page_anchors(pages)
    blocks = safe_slice(joined, CHUNK_TARGET_TOKENS, CHUNK_MAX_TOKENS)
    chunks = []
    for i, block in enumerate(blocks, start=1):
        pnos = [int(x) for x in re.findall(r"\[\[p\.(\d+)\]\]", block)]
        pmin, pmax = (min(pnos), max(pnos)) if pnos else (1, 1)
        path = detect_section_path(block)
        qtype = infer_question_type(path)
        chunks.append(Chunk(i, block, pmin, pmax, path, qtype))
    logger.info("Segmented %s chunks from document %s", len(chunks), doc_id)
    return chunks
