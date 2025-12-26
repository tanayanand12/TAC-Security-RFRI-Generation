"""
RFI Relevance Scoring Service.
Scores RFIs based on key parameters to help prioritize opportunities.
"""

import logging
import json
from typing import Dict, Any
from openai import AsyncOpenAI
from dotenv import load_dotenv
import os

load_dotenv()
logger = logging.getLogger(__name__)


class RelevanceScorer:
    """
    Score RFI relevance based on multiple parameters.
    
    Scoring Parameters:
    - Agency (federal vs state, known agencies)
    - State/Federal level
    - Deadline (urgency and feasibility)
    - Budget/TCV (contract value)
    - Compliance prerequisites (do we meet them?)
    - Scope summary (alignment with capabilities)
    - Keywords (technology match)
    """
    
    def __init__(self):
        self.api_key = os.getenv("OPENAI_API_KEY")
        if not self.api_key:
            raise ValueError("OPENAI_API_KEY not set")
        self.async_client = AsyncOpenAI(api_key=self.api_key)
        self.model = "gpt-4-turbo"
    
    async def score_rfi_from_text(self, rfi_text: str, file_name: str) -> Dict[str, Any]:
        """
        Score RFI relevance by analyzing the document text.
        
        Args:
            rfi_text: First few pages of RFI text
            file_name: RFI filename
            
        Returns:
            Dict with relevance_score (0-100) and breakdown
        """
        prompt = f"""You are an RFI relevance analyst for TAC Securities, a technology consulting firm specializing in federal government modernization, cloud services, and IT infrastructure.

ANALYZE THIS RFI AND SCORE ITS RELEVANCE (0-100):

RFI FILENAME: {file_name}

RFI TEXT (first pages):
{rfi_text[:8000]}

SCORING CRITERIA:

1. **Agency (0-15 points)**
   - Federal agencies: 15 pts
   - State agencies: 10 pts
   - Local/other: 5 pts

2. **Government Level (0-10 points)**
   - Federal: 10 pts
   - State: 7 pts
   - Local: 4 pts

3. **Deadline (0-15 points)**
   - 30+ days: 15 pts (feasible)
   - 15-30 days: 10 pts (tight)
   - <15 days: 5 pts (very tight)
   - Not specified: 8 pts

4. **Budget/TCV (0-15 points)**
   - >$5M: 15 pts (large opportunity)
   - $1M-$5M: 12 pts (medium)
   - $500K-$1M: 8 pts (small)
   - Not specified: 10 pts

5. **Compliance Prerequisites (0-15 points)**
   - No special requirements: 15 pts
   - Common requirements (FedRAMP, ISO): 12 pts
   - Specialized clearances: 8 pts
   - Restrictive set-asides: 5 pts

6. **Scope Alignment (0-20 points)**
   - Perfect match (cloud, modernization, IT): 20 pts
   - Good match (technology services): 15 pts
   - Partial match: 10 pts
   - Poor match: 5 pts

7. **Keywords Match (0-10 points)**
   - High match (cloud, AWS, modernization, DevOps): 10 pts
   - Medium match: 7 pts
   - Low match: 4 pts

RETURN JSON:
{{
  "relevance_score": 85,
  "breakdown": {{
    "agency_score": 15,
    "government_level_score": 10,
    "deadline_score": 12,
    "budget_score": 15,
    "compliance_score": 12,
    "scope_score": 18,
    "keywords_score": 9
  }},
  "extracted_info": {{
    "agency": "Department of Education",
    "government_level": "Federal",
    "deadline": "2025-02-15",
    "budget_estimate": "$5M-$10M",
    "key_requirements": ["FedRAMP", "Cloud Migration"],
    "scope_summary": "G5 system modernization and cloud migration",
    "matched_keywords": ["cloud", "modernization", "AWS", "DevSecOps"]
  }},
  "recommendation": "HIGH PRIORITY - Strong alignment with TAC capabilities",
  "reasoning": "Federal agency, large budget, perfect scope match for cloud modernization"
}}

Be objective and specific. Base scores on actual content from the RFI.
"""
        
        try:
            response = await self.async_client.chat.completions.create(
                model=self.model,
                messages=[{"role": "user", "content": prompt}],
                response_format={"type": "json_object"},
                temperature=0.2,
                max_tokens=1000
            )
            
            result = json.loads(response.choices[0].message.content)
            logger.info(f"RFI relevance score: {result.get('relevance_score', 0)}/100")
            
            return result
            
        except Exception as e:
            logger.error(f"Error scoring RFI: {e}", exc_info=True)
            # Return default score on error
            return {
                "relevance_score": 50,
                "breakdown": {},
                "extracted_info": {},
                "recommendation": "Unable to score - manual review needed",
                "reasoning": f"Scoring error: {str(e)}"
            }
    
    async def score_rfi_file(self, file_path: str, file_name: str) -> Dict[str, Any]:
        """
        Score RFI from a PDF file.
        
        Args:
            file_path: Path to RFI PDF
            file_name: Filename
            
        Returns:
            Scoring result dict
        """
        try:
            # Extract first few pages of text
            from PyPDF2 import PdfReader
            
            reader = PdfReader(file_path)
            # Get first 5 pages
            text_parts = []
            for i, page in enumerate(reader.pages[:5]):
                try:
                    text = page.extract_text() or ""
                    text_parts.append(text)
                except Exception:
                    continue
            
            rfi_text = "\n\n".join(text_parts)
            
            if not rfi_text.strip():
                logger.warning(f"No text extracted from {file_name}")
                return {
                    "relevance_score": 50,
                    "breakdown": {},
                    "extracted_info": {},
                    "recommendation": "Unable to extract text - manual review needed",
                    "reasoning": "PDF text extraction failed"
                }
            
            # Score the RFI
            return await self.score_rfi_from_text(rfi_text, file_name)
            
        except Exception as e:
            logger.error(f"Error reading RFI file {file_path}: {e}")
            return {
                "relevance_score": 50,
                "breakdown": {},
                "extracted_info": {},
                "recommendation": "Error reading file",
                "reasoning": str(e)
            }

