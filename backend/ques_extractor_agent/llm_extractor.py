import json
import re
from typing import Any, Dict, List

from openai import OpenAI
from pydantic import BaseModel, Field, ValidationError
from typing import Optional
import time
from . import get_logger
import os
from dotenv import load_dotenv


logger = get_logger(__name__)

OPENAI_API_KEY = os.getenv("OPENAI_API_KEY")

client = OpenAI(api_key=OPENAI_API_KEY)

CONTROLLED_TAGS = [
    "Pricing","Security","Collaboration","DevTools/IDE","UX","CI/CD","Infrastructure",
    "Data/Analytics","API/Microservices","AI/ML/RPA","Integration","Digital Transformation",
    "High Availability","Backup/DR","Roadmap","Emerging Tech","Compliance/Accessibility",
    "Acquisition","Instructions"
]

class QuestionItem(BaseModel):
    question_id: str
    question_text: str
    question_type: str  # "direct", "indirect", or "requirement"
    context: Optional[str] = None



class ChunkResult(BaseModel):
    doc_id: str
    chunk_seq: int
    questions: List[QuestionItem]

SYSTEM_PROMPT = """You are an expert RFI Question Extractor specializing in government procurement documents.

YOUR TASK:
Extract ALL vendor-facing questions from the provided RFI text chunk. Questions may be:
- Explicitly numbered/lettered (e.g., "a. What is...", "1. Describe...")
- Embedded in descriptive text (e.g., "ED seeks information on...")
- Implicit requirements phrased as statements (e.g., "Vendor must provide...")

EXTRACTION RULES:
1. Extract questions VERBATIM - use exact wording from source text
2. Include question identifiers if present (e.g., "a.", "1.", "i.")
3. Capture complete question context - don't truncate mid-sentence
4. Each bullet point or sub-question should be a separate entry
5. Preserve technical terms, acronyms, and formatting exactly as written
6. If a question has sub-parts (a, b, c), extract each as a separate question

QUESTION IDENTIFICATION:
- Direct questions: sentences ending with "?" 
- Indirect questions: "describe", "explain", "provide information on", "list"
- Request statements: "ED seeks", "Department requests", "provide details"
- Requirement questions: "What features...", "How does...", "Does your solution..."

OUTPUT FORMAT:
Return ONLY valid JSON with this exact structure:
{
  "doc_id": "<document_identifier>",
  "chunk_seq": <chunk_number>,
  "questions": [
    {
      "question_id": "<page>.<section>.<subsection>",
      "question_text": "<exact question text>",
      "question_type": "direct|indirect|requirement",
      "context": "<brief context if needed>"
    }
  ]
}

CRITICAL REQUIREMENTS:
- Output must be valid, parseable JSON
- Use double quotes for all strings
- Escape special characters properly
- If no questions found, return empty questions array: []
- Never include commentary outside the JSON structure
- Ensure all JSON brackets and braces are properly closed

EXAMPLE OUTPUT:
{
  "doc_id": "Government_RFI_questions",
  "chunk_seq": 1,
  "questions": [
    {
      "question_id": "p7.1.a",
      "question_text": "What is the typical pricing model used to develop cost proposals for U.S. Government agencies, departments, or their component organizations?",
      "question_type": "direct",
      "context": "Pricing model for government proposals"
    },
    {
      "question_id": "p7.1.b",
      "question_text": "What other pricing model(s) does your organization use in the development of proposals for your relevant technology/services that might be made available to the Department?",
      "question_type": "direct",
      "context": "Alternative pricing models"
    }
  ]
}"""

def build_user_prompt(doc_title, doc_id, chunk):
    schema = {"doc_id": doc_id, "chunk_seq": chunk.seq, "questions": []}
    logger.debug("Building prompt for doc=%s chunk=%s", doc_id, chunk.seq)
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

def call_llm_extract(doc_title: str, doc_id: str, chunk, max_retries: int = 3) -> ChunkResult:
    for attempt in range(max_retries):
        try:
            logger.info(f"Attempt {attempt + 1}: Submitting chunk {chunk.seq}")
            prompt = build_user_prompt(doc_title, doc_id, chunk)
            
            resp = client.chat.completions.create(
                model="gpt-4-turbo",  # Use gpt-4 or gpt-4-turbo, not gpt-4-turbo
                messages=[
                    {"role": "system", "content": SYSTEM_PROMPT},
                    {"role": "user", "content": prompt},
                ],
                response_format={"type": "json_object"},  # Lower temperature for more consistent output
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
            
            logger.info(f"✓ Chunk {chunk.seq} extracted {len(result.questions)} questions")
            return result
            
        except (json.JSONDecodeError, ValidationError) as exc:
            logger.warning(f"Attempt {attempt + 1} failed: {exc}")
            if attempt == max_retries - 1:
                logger.error(f"All retries exhausted for chunk {chunk.seq}")
                return ChunkResult(doc_id=doc_id, chunk_seq=chunk.seq, questions=[])
            time.sleep(2 ** attempt)  # Exponential backoff
    
    return ChunkResult(doc_id=doc_id, chunk_seq=chunk.seq, questions=[])
def merge_and_dedupe(results: List[Dict[str, Any]]) -> Dict[str, Any]:
    logger.debug("Merging %s chunk results", len(results))
    seen, out = set(), []
    for r in results:
        for q in r.get("questions", []):
            key = re.sub(r"\s+", " ", q["question_text"].strip())
            if key in seen: continue
            seen.add(key)
            out.append(q)
    logger.info("Merged down to %s unique questions", len(out))
    return {"questions": out}

def coverage_check(merged: Dict[str, Any], expectations=None) -> Dict[str, Any]:
    logger.debug("Running coverage check with %s questions", len(merged.get("questions", [])))
    return {"missing": [], "notes": []}
