"""
RFP-related database models.
"""

import uuid
import enum
from datetime import datetime
from typing import Optional
from sqlalchemy import String, Integer, DateTime, Enum, ForeignKey, Text
from sqlalchemy.dialects.postgresql import UUID, JSONB
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base, TimestampMixin


class RFPStatus(str, enum.Enum):
    """Status enum for RFP job processing."""
    UPLOADED = "UPLOADED"
    INTERPRETING = "INTERPRETING"
    INTERPRETED = "INTERPRETED"
    CHECKING_ELIGIBILITY = "CHECKING_ELIGIBILITY"
    ELIGIBILITY_CHECKED = "ELIGIBILITY_CHECKED"
    CREATING_PROPOSAL = "CREATING_PROPOSAL"
    PROPOSAL_CREATED = "PROPOSAL_CREATED"
    READY_TO_SUBMIT = "READY_TO_SUBMIT"
    FAILED = "FAILED"


class RFPJob(Base, TimestampMixin):
    """
    Main table for tracking RFP processing jobs.
    """
    __tablename__ = "rfp_jobs"
    
    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4
    )
    
    file_name: Mapped[str] = mapped_column(String(255), nullable=False)
    file_path: Mapped[str] = mapped_column(String(512), nullable=False)
    file_size: Mapped[int] = mapped_column(Integer, nullable=False)
    
    # GCS storage (for BidPrime scraped RFIs)
    gcs_uri: Mapped[Optional[str]] = mapped_column(
        String(512),
        nullable=True,
        comment="GCS URI if file from BidPrime (gs://bucket/path)"
    )
    public_url: Mapped[Optional[str]] = mapped_column(
        String(512),
        nullable=True,
        comment="Public HTTPS URL for GCS file"
    )
    source_url: Mapped[Optional[str]] = mapped_column(
        String(512),
        nullable=True,
        comment="Original BidPrime download URL"
    )
    agency_name: Mapped[Optional[str]] = mapped_column(
        String(255),
        nullable=True,
        comment="Issuing agency name from email metadata"
    )
    
    # Relevance scoring
    relevance_score: Mapped[Optional[float]] = mapped_column(
        nullable=True,
        comment="Relevance score 0-100 based on RFI parameters"
    )
    
    scoring_metadata: Mapped[Optional[dict]] = mapped_column(
        JSONB,
        nullable=True,
        comment="Detailed scoring breakdown by parameter"
    )
    
    status: Mapped[RFPStatus] = mapped_column(
        Enum(RFPStatus),
        nullable=False,
        default=RFPStatus.UPLOADED
    )
    
    uploaded_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        default=datetime.utcnow
    )
    
    # Relationships
    interpreter_output: Mapped[Optional["InterpreterOutput"]] = relationship(
        "InterpreterOutput",
        back_populates="rfp_job",
        uselist=False
    )
    eligibility_output: Mapped[Optional["EligibilityOutput"]] = relationship(
        "EligibilityOutput",
        back_populates="rfp_job",
        uselist=False
    )
    proposal_output: Mapped[Optional["ProposalOutput"]] = relationship(
        "ProposalOutput",
        back_populates="rfp_job",
        uselist=False
    )
    
    def __repr__(self) -> str:
        return f"<RFPJob(id={self.id}, file_name={self.file_name}, status={self.status})>"


class InterpreterOutput(Base, TimestampMixin):
    """
    Output from Agent 1 (RFPInterpreter).
    Stores extracted questions, RFP summary, requirements map, and checklist.
    """
    __tablename__ = "interpreter_output"
    
    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4
    )
    
    rfp_job_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("rfp_jobs.id", ondelete="CASCADE"),
        nullable=False,
        unique=True
    )
    
    # JSONB fields for structured data
    rfp_summary: Mapped[dict] = mapped_column(JSONB, nullable=False)
    requirements_map: Mapped[list] = mapped_column(JSONB, nullable=False)
    questions: Mapped[list] = mapped_column(JSONB, nullable=False)
    checklist: Mapped[list] = mapped_column(JSONB, nullable=False)
    processing_metadata: Mapped[dict] = mapped_column(JSONB, nullable=True)
    
    # Relationship
    rfp_job: Mapped["RFPJob"] = relationship(
        "RFPJob",
        back_populates="interpreter_output"
    )
    
    def __repr__(self) -> str:
        return f"<InterpreterOutput(id={self.id}, rfp_job_id={self.rfp_job_id})>"


class EligibilityOutput(Base, TimestampMixin):
    """
    Output from Agent 2 (EligibilityChecker).
    Stores eligibility status and gap analysis.
    """
    __tablename__ = "eligibility_output"
    
    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4
    )
    
    rfp_job_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("rfp_jobs.id", ondelete="CASCADE"),
        nullable=False,
        unique=True
    )
    
    status: Mapped[str] = mapped_column(String(50), nullable=False)  # GREEN, YELLOW, RED
    gap_analysis: Mapped[dict] = mapped_column(JSONB, nullable=True)
    processing_metadata: Mapped[Optional[dict]] = mapped_column(JSONB, nullable=True)
    
    # Relationship
    rfp_job: Mapped["RFPJob"] = relationship(
        "RFPJob",
        back_populates="eligibility_output"
    )
    
    def __repr__(self) -> str:
        return f"<EligibilityOutput(id={self.id}, rfp_job_id={self.rfp_job_id}, status={self.status})>"


class ProposalOutput(Base, TimestampMixin):
    """
    Output from Agent 3 (ProposalCreator).
    Stores generated proposal sections and document path.
    """
    __tablename__ = "proposal_output"
    
    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4
    )
    
    rfp_job_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("rfp_jobs.id", ondelete="CASCADE"),
        nullable=False,
        unique=True
    )
    
    # Structured proposal sections (JSONB)
    sections: Mapped[dict] = mapped_column(
        JSONB,
        nullable=False,
        comment="All 13 proposal sections with answers and content"
    )
    
    # Generated document path
    document_path: Mapped[Optional[str]] = mapped_column(
        String(512),
        nullable=True,
        comment="Path to generated PDF proposal document"
    )
    
    # Generation status tracking
    generation_status: Mapped[str] = mapped_column(
        String(50),
        nullable=True,
        default="PENDING",
        comment="PENDING, GENERATING, COMPLETED, FAILED"
    )
    
    # Processing metadata
    processing_metadata: Mapped[Optional[dict]] = mapped_column(
        JSONB,
        nullable=True,
        comment="Processing stats: time, question count, etc."
    )
    
    # Edited HTML content
    edited_html: Mapped[Optional[str]] = mapped_column(
        Text,
        nullable=True,
        comment="User-edited HTML content (overrides generated content when present)"
    )
    
    # Relationship
    rfp_job: Mapped["RFPJob"] = relationship(
        "RFPJob",
        back_populates="proposal_output"
    )
    
    def __repr__(self) -> str:
        return f"<ProposalOutput(id={self.id}, rfp_job_id={self.rfp_job_id}, status={self.generation_status})>"

