"""
Pydantic schemas for API requests and responses.
"""

from app.schemas.rfp import (
    RFPUploadRequest,
    RFPSummary,
    Requirement,
    ChecklistItem,
    QuestionSchema,
    InterpreterOutputSchema,
    RFPJobResponse,
    RFPJobDetailResponse,
    # Eligibility schemas
    RequirementCheckResult,
    OverallAssessment,
    EligibilityGap,
    EligibilityCheckRequest,
    EligibilityOutputSchema,
    EligibilityResultResponse,
    # Legacy schemas for backward compatibility
    RFIRequest,
    RFIResponse,
)

from app.schemas.company import (
    CompanyIndexRequest,
    CompanyIndexResponse,
    CompanyIndexStatus,
)

from app.schemas.proposal import (
    ProposalGenerationRequest,
    ProposalOutputResponse,
    ProposalGenerationStatus,
    ProposalSections,
    ProposalAnswer,
)

__all__ = [
    # RFP schemas
    "RFPUploadRequest",
    "RFPSummary",
    "Requirement",
    "ChecklistItem",
    "QuestionSchema",
    "InterpreterOutputSchema",
    "RFPJobResponse",
    "RFPJobDetailResponse",
    # Eligibility schemas
    "RequirementCheckResult",
    "OverallAssessment",
    "EligibilityGap",
    "EligibilityCheckRequest",
    "EligibilityOutputSchema",
    "EligibilityResultResponse",
    # Company schemas
    "CompanyIndexRequest",
    "CompanyIndexResponse",
    "CompanyIndexStatus",
    # Proposal schemas
    "ProposalGenerationRequest",
    "ProposalOutputResponse",
    "ProposalGenerationStatus",
    "ProposalSections",
    "ProposalAnswer",
    # Legacy
    "RFIRequest",
    "RFIResponse",
]

