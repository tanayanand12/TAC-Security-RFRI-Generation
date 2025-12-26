"""
LLM prompts for various agents.
"""

from app.prompts.question_extraction import QUESTION_EXTRACTION_PROMPT
from app.prompts.rfp_summary import RFP_SUMMARY_PROMPT
from app.prompts.requirements_extraction import REQUIREMENTS_EXTRACTION_PROMPT
from app.prompts.eligibility_check import BATCH_ELIGIBILITY_CHECK_PROMPT

__all__ = [
    "QUESTION_EXTRACTION_PROMPT",
    "RFP_SUMMARY_PROMPT",
    "REQUIREMENTS_EXTRACTION_PROMPT",
    "BATCH_ELIGIBILITY_CHECK_PROMPT",
]

