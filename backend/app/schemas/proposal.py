"""
Pydantic schemas for proposal generation (Agent 3).
"""

from datetime import datetime
from typing import List, Optional, Dict, Any
from uuid import UUID
from pydantic import BaseModel, Field


class Citation(BaseModel):
    """Citation to source document."""
    id: str = Field(..., description="Citation ID like [1], [2]")
    source: str = Field(..., description="Source document name")
    page: Optional[int] = Field(None, description="Page number if available")


class ProposalAnswer(BaseModel):
    """Answer to an RFP question with citations."""
    question_id: str
    question_text: str
    answer: str
    citations: List[Citation]
    confidence_score: Optional[float] = None


class CoverNote(BaseModel):
    """Cover note / executive summary."""
    content: str = Field(..., description="Executive summary content")
    key_highlights: List[str] = Field(default_factory=list)


class ApproachMethodology(BaseModel):
    """Technical approach and methodology section."""
    overview: str
    methodology: str
    key_phases: List[str]
    tools_technologies: List[str]
    risk_mitigation: Optional[str] = None


class TeamMember(BaseModel):
    """Team member information."""
    name: str
    role: str
    qualifications: str
    relevant_experience: str


class TeamSection(BaseModel):
    """Team composition section."""
    overview: str
    key_personnel: List[TeamMember]
    team_structure: Optional[str] = None


class PastProject(BaseModel):
    """Past performance project."""
    project_name: str
    client: str
    duration: str
    scope: str
    outcomes: str
    relevance: str


class PastExperience(BaseModel):
    """Past experience section."""
    overview: str
    projects: List[PastProject]


class TimelinePhase(BaseModel):
    """Project timeline phase."""
    phase_name: str
    duration: str
    key_activities: List[str]
    deliverables: List[str]


class Timeline(BaseModel):
    """Project timeline section."""
    overview: str
    phases: List[TimelinePhase]
    total_duration: str


class CostLineItem(BaseModel):
    """Cost breakdown line item."""
    category: str
    description: str
    amount: str


class CostBreakdown(BaseModel):
    """Cost section."""
    total_cost: str
    pricing_model: str
    line_items: List[CostLineItem]
    assumptions: List[str]


class Testimonial(BaseModel):
    """Client testimonial."""
    client_name: str
    project: str
    testimonial_text: str
    date: Optional[str] = None


class Reference(BaseModel):
    """Client reference."""
    client_name: str
    contact_person: str
    contact_email: Optional[str] = None
    contact_phone: Optional[str] = None
    project_description: str
    contract_value: Optional[str] = None


class CriteriaResponseItem(BaseModel):
    """Single requirement-response mapping."""
    requirement_id: str
    requirement_text: str
    response: str
    page_reference: Optional[str] = None
    compliance_status: str = Field(..., description="MET, PARTIAL, NOT_APPLICABLE")


class ProposalSections(BaseModel):
    """All 13 proposal sections."""
    cover_note: CoverNote
    table_of_contents: Optional[str] = Field(None, description="Auto-generated")
    approach_methodology: ApproachMethodology
    team: TeamSection
    past_experience: PastExperience
    timeline: Timeline
    criteria_response: List[CriteriaResponseItem]
    cost: CostBreakdown
    testimonials: List[Testimonial]
    references: List[Reference]
    financial_sustainability: str
    insurance: str
    additional_requirements: Optional[str] = None


class ProposalGenerationRequest(BaseModel):
    """Request to generate proposal."""
    include_eligibility_insights: bool = Field(
        default=True,
        description="Include insights from eligibility check"
    )
    custom_notes: Optional[str] = Field(
        None,
        description="Any custom notes or instructions for proposal generation"
    )


class ProposalOutputResponse(BaseModel):
    """Response with generated proposal."""
    id: UUID
    rfp_job_id: UUID
    generation_status: str
    document_path: Optional[str]
    sections: ProposalSections
    processing_metadata: Dict[str, Any]
    created_at: datetime
    updated_at: datetime


class ProposalGenerationStatus(BaseModel):
    """Status of proposal generation."""
    job_id: UUID
    generation_status: str
    progress: Optional[str] = Field(None, description="e.g., '15/23 questions answered'")
    current_section: Optional[str] = None
    estimated_completion: Optional[str] = None
    progress_percent: Optional[int] = Field(
        None,
        description="Numeric percentage 0-100 indicating approximate completion"
    )
    progress_text: Optional[str] = Field(
        None,
        description="Short human-readable progress state like 'Loading context', 'Generating answers'"
    )

