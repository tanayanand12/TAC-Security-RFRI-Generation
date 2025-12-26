"""
Application constants and configuration.
"""

from enum import Enum


# ============================================================================
# Company Configuration
# ============================================================================

COMPANY_NAME = "TAC Securities"  # Fixed company name


# ============================================================================
# Enums
# ============================================================================

class EligibilityStatus(str, Enum):
    """Eligibility status for RFP bids."""
    GREEN = "GREEN"  # Fully eligible, strong position to bid
    YELLOW = "YELLOW"  # Conditionally eligible, addressable gaps
    RED = "RED"  # Not eligible, critical gaps


# ============================================================================
# Eligibility Checker Configuration
# ============================================================================

# Batch processing settings
ELIGIBILITY_BATCH_SIZE = 10  # Number of requirements to process in a single LLM call
ELIGIBILITY_MAX_WORKERS = 3  # Number of parallel batch processing workers
ELIGIBILITY_RAG_TOP_K = 3    # Number of context chunks to retrieve per requirement

# Eligibility status thresholds
ELIGIBILITY_GREEN_THRESHOLD = 85  # Score >= 85: GREEN
ELIGIBILITY_YELLOW_THRESHOLD = 60  # Score >= 60: YELLOW, else RED

# ============================================================================
# File Upload Configuration
# ============================================================================

MAX_FILE_SIZE_MB = 50
ALLOWED_EXTENSIONS = {".pdf", ".docx", ".doc"}

# ============================================================================
# Proposal Creator Configuration (Agent 3)
# ============================================================================

PROPOSAL_MAX_CONCURRENT_CALLS = 5  # Max concurrent LLM calls for answer generation
PROPOSAL_RAG_TOP_K = 5              # Context chunks per question
PROPOSAL_INDEX_PATH = "indexes/proposal_index"  # Historical proposals FAISS index

# ============================================================================
# RAG Configuration
# ============================================================================

DEFAULT_TOP_K = 5  # Default number of chunks to retrieve
EMBEDDING_BATCH_SIZE = 128
EMBEDDING_CACHE_PATH = "cache/embeddings_cache.jsonl"

