"""
Pydantic schemas for company-related operations.
"""

from datetime import datetime
from uuid import UUID
from pydantic import BaseModel, Field


class CompanyIndexRequest(BaseModel):
    """Request to index company documents."""
    company_name: str = Field(..., description="Name of the company")
    docs_directory: str = Field(..., description="Path to company documents directory")


class CompanyIndexResponse(BaseModel):
    """Response after indexing company documents."""
    id: UUID
    company_name: str
    index_path: str
    documents_count: int
    last_indexed_at: datetime
    message: str


class CompanyIndexStatus(BaseModel):
    """Company index status information."""
    id: UUID
    company_name: str
    index_path: str
    documents_count: int
    last_indexed_at: datetime
    created_at: datetime
    updated_at: datetime
    
    class Config:
        from_attributes = True

