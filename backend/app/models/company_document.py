"""
Company document tracking model.
"""

import uuid
from datetime import datetime
from typing import Optional
from sqlalchemy import String, Integer, DateTime, ForeignKey
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base, TimestampMixin


class CompanyDocument(Base, TimestampMixin):
    """
    Track individual company documents that have been uploaded and indexed.
    
    This allows us to:
    - Know what documents a company has provided
    - Track when documents were uploaded
    - Reference specific documents in responses
    - Manage document updates
    """
    __tablename__ = "company_documents"
    
    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4
    )
    
    company_index_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("company_indexes.id", ondelete="CASCADE"),
        nullable=False
    )
    
    document_name: Mapped[str] = mapped_column(
        String(255),
        nullable=False,
        comment="Original filename"
    )
    
    document_type: Mapped[str] = mapped_column(
        String(100),
        nullable=False,
        comment="Type: certification, past_performance, capability, financial, insurance, etc."
    )
    
    file_path: Mapped[str] = mapped_column(
        String(512),
        nullable=False,
        comment="Path to the document file"
    )
    
    file_size: Mapped[int] = mapped_column(
        Integer,
        nullable=False,
        comment="File size in bytes"
    )
    
    chunks_count: Mapped[int] = mapped_column(
        Integer,
        default=0,
        comment="Number of chunks extracted from this document"
    )
    
    uploaded_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        default=datetime.utcnow
    )
    
    # Relationship back to company index
    company_index: Mapped["CompanyIndex"] = relationship(
        "CompanyIndex",
        back_populates="documents"
    )
    
    def __repr__(self) -> str:
        return f"<CompanyDocument(name={self.document_name}, type={self.document_type})>"

