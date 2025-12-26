"""
Pydantic schemas for RFP operations.
"""

from datetime import datetime
from typing import Optional, List, Dict, Any
from uuid import UUID
from pydantic import BaseModel, Field


# ============================================================================
# Legacy schemas (for backward compatibility with existing /process-rfi endpoint)
# ============================================================================

class RFIRequest(BaseModel):
    requestId: str
    file: str             # base64 PDF
    fileName: str         # original name
    recievedAt: str
    uploadedAt: str


class RFIResponse(BaseModel):
    requestId: str
    timestampCompleted: str
    processingTimeSeconds: float
    status: str
    totalQuestions: int
    outputPdfBase64: str
    outputFileName: str


# ============================================================================
# New Agent 1 schemas
# ============================================================================

class RFPUploadRequest(BaseModel):
    """Request schema for RFP file upload metadata."""
    file_name: Optional[str] = Field(None, description="Original filename")
    description: Optional[str] = Field(None, description="Optional RFP description")


class RFPSummary(BaseModel):
    """RFP summary extracted by Agent 1."""
    title: str = Field(..., description="RFP title")
    issuing_agency: Optional[str] = Field(None, description="Government agency issuing RFP")
    submission_deadline: Optional[str] = Field(None, description="Proposal submission deadline")
    contract_type: Optional[str] = Field(None, description="Type of contract (BPA, IDIQ, etc.)")
    estimated_value: Optional[str] = Field(None, description="Estimated contract value")
    key_focus_areas: List[str] = Field(default_factory=list, description="Key focus areas or themes")
    additional_info: Optional[Dict[str, Any]] = Field(None, description="Additional metadata")


class Requirement(BaseModel):
    """Single requirement extracted from RFP."""
    id: str = Field(..., description="Unique requirement ID (e.g., REQ-001)")
    category: str = Field(..., description="Category (Technical, Experience, Pricing, etc.)")
    requirement_text: str = Field(..., description="The actual requirement text")
    priority: Optional[str] = Field(None, description="Priority level (mandatory, important, optional)")
    compliance_evidence_needed: List[str] = Field(
        default_factory=list,
        description="Types of evidence needed to demonstrate compliance"
    )
    page_reference: Optional[str] = Field(None, description="Page number or section reference")


class QuestionSchema(BaseModel):
    """Question extracted from RFP."""
    question_id: str = Field(..., description="Unique question ID")
    question_text: str = Field(..., description="The actual question text")
    question_type: str = Field(..., description="Type: direct, indirect, or requirement")
    context: Optional[str] = Field(None, description="Brief context about the question")
    linked_requirement_ids: List[str] = Field(
        default_factory=list,
        description="IDs of requirements this question relates to"
    )
    page_reference: Optional[str] = Field(None, description="Page number or section reference")


class ChecklistItem(BaseModel):
    """Checklist item for proposal preparation."""
    item: str = Field(..., description="Description of what needs to be done")
    requirement_ids: List[str] = Field(
        default_factory=list,
        description="Requirement IDs this item addresses"
    )
    status: str = Field(default="pending", description="Status: pending, in_progress, completed")
    priority: Optional[str] = Field(None, description="Priority level")


class InterpreterMetadata(BaseModel):
    """Metadata about the interpretation process."""
    total_requirements: int = Field(..., description="Total number of requirements extracted")
    total_questions: int = Field(..., description="Total number of questions extracted")
    processing_time_seconds: float = Field(..., description="Time taken to process")
    created_at: str = Field(..., description="Timestamp of processing")


class InterpreterOutputSchema(BaseModel):
    """Complete output from Agent 1 (RFPInterpreter)."""
    id: UUID = Field(..., description="Interpreter output ID")
    rfp_job_id: UUID = Field(..., description="Associated RFP job ID")
    rfp_summary: RFPSummary
    requirements_map: List[Requirement]
    questions: List[QuestionSchema]
    checklist: List[ChecklistItem]
    metadata: InterpreterMetadata
    created_at: datetime
    updated_at: datetime


class RFPJobResponse(BaseModel):
    """Response after uploading an RFP file."""
    job_id: UUID = Field(..., description="Unique job ID")
    file_name: str = Field(..., description="Uploaded file name")
    status: str = Field(..., description="Current processing status")
    uploaded_at: datetime = Field(..., description="Upload timestamp")
    message: str = Field(..., description="Status message")


class RFPJobDetailResponse(BaseModel):
    """Detailed RFP job information."""
    id: UUID
    file_name: str
    file_path: str
    file_size: int
    status: str
    uploaded_at: datetime
    created_at: datetime
    updated_at: datetime
    
    # Optional related outputs
    interpreter_output: Optional[InterpreterOutputSchema] = None
    
    class Config:
        from_attributes = True


# ============================================================================
# Agent 2: Eligibility Checker Schemas
# ============================================================================

class RequirementCheckResult(BaseModel):
    """Result of checking a single requirement against company capabilities."""
    requirement_id: str = Field(..., description="Requirement ID (e.g., REQ-001)")
    requirement_text: str = Field(..., description="The requirement text")
    priority: str = Field(..., description="Priority: mandatory, important, optional")
    status: str = Field(..., description="MET, PARTIAL, or NOT_MET")
    confidence: float = Field(..., ge=0, le=100, description="Confidence score 0-100")
    evidence: str = Field(..., description="Quote from company documents")
    reasoning: str = Field(..., description="Explanation of the decision")
    citation: str = Field(..., description="Source document citation")
    gap: Optional[str] = Field(None, description="What's missing if PARTIAL or NOT_MET")


class OverallAssessment(BaseModel):
    """Overall eligibility assessment."""
    status: str = Field(..., description="GREEN, YELLOW, or RED")
    eligibility_score: float = Field(..., ge=0, le=100, description="Overall score 0-100")
    go_no_go: str = Field(..., description="GO, NO_GO, or CONDITIONAL")
    summary: str = Field(..., description="Brief overall summary")


class EligibilityGap(BaseModel):
    """Gap in company capabilities."""
    requirement_id: str
    requirement_text: str
    severity: str = Field(..., description="CRITICAL, HIGH, or MEDIUM")
    gap_description: str = Field(..., description="What's missing")
    recommendation: str = Field(..., description="How to address the gap")


class EligibilityCheckRequest(BaseModel):
    """Request to check eligibility for an RFP."""
    company_name: str = Field(..., description="Name of the company to check")


class EligibilityOutputSchema(BaseModel):
    """Complete output from Agent 2 (Eligibility Checker)."""
    id: UUID
    rfp_job_id: UUID
    status: str = Field(..., description="Overall status: GREEN, YELLOW, RED")
    gap_analysis: Dict[str, Any] = Field(..., description="Complete gap analysis data")
    processing_metadata: Optional[Dict[str, Any]] = None
    created_at: datetime
    updated_at: datetime


class EligibilityResultResponse(BaseModel):
    """Detailed eligibility result for API response."""
    id: UUID
    rfp_job_id: UUID
    company_name: str
    overall_status: str
    eligibility_score: float
    go_no_go: str
    requirement_checks: List[RequirementCheckResult]
    critical_gaps: List[EligibilityGap]
    addressable_gaps: List[EligibilityGap]
    strengths: List[str]
    recommendations: List[str]
    processing_time_seconds: float
    created_at: datetime


class RequirementsMapOutput(BaseModel):
    """Frontend-friendly requirements map output."""
    what_needs_to_be_filled: List[str] = Field(
        ...,
        description="List of forms, documents, or information that needs to be filled out"
    )
    what_needs_to_be_created: List[str] = Field(
        ...,
        description="List of documents or materials that need to be created from scratch"
    )
    what_needs_to_be_uploaded: List[str] = Field(
        ...,
        description="List of existing documents that need to be uploaded"
    )
    risks_red_flags_exclusions: List[str] = Field(
        ...,
        description="Potential risks, red flags, or exclusion criteria identified"
    )
    response_strategy_recommendations: List[str] = Field(
        ...,
        description="Strategic recommendations for responding to this RFP"
    )

