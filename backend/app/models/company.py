"""
Company-related database models.
"""

import uuid
from datetime import datetime
from typing import Optional
from sqlalchemy import String, DateTime
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base, TimestampMixin
from typing import TYPE_CHECKING, List as TypeList

if TYPE_CHECKING:
    from app.models.company_document import CompanyDocument


class CompanyIndex(Base, TimestampMixin):
    """
    Minimal model to track company document indexes.
    
    The actual capability data is stored as vectors in FAISS,
    not in database tables. This just tracks which companies
    have been indexed and where their indexes are stored.
    """
    __tablename__ = "company_indexes"
    
    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4
    )
    
    company_name: Mapped[str] = mapped_column(
        String(255),
        nullable=False,
        unique=True,
        index=True
    )
    
    index_path: Mapped[str] = mapped_column(
        String(512),
        nullable=False,
        comment="Path to FAISS index directory, e.g., 'indexes/company_acme_index'"
    )
    
    documents_count: Mapped[int] = mapped_column(
        default=0,
        comment="Number of documents indexed"
    )
    
    last_indexed_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        default=datetime.utcnow
    )
    
    # Relationship to documents
    documents: Mapped[TypeList["CompanyDocument"]] = relationship(
        "CompanyDocument",
        back_populates="company_index",
        cascade="all, delete-orphan"
    )
    
    def __repr__(self) -> str:
        return f"<CompanyIndex(company_name={self.company_name}, index_path={self.index_path})>"

