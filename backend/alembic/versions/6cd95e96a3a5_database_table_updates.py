"""database table updates

Revision ID: 6cd95e96a3a5
Revises: 7e0ba57ab24a
Create Date: 2025-12-14 09:42:55.654703

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision: str = '6cd95e96a3a5'
down_revision: Union[str, Sequence[str], None] = '7e0ba57ab24a'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    op.add_column('proposal_output', sa.Column('document_path', sa.String(length=512), nullable=True, comment='Path to generated PDF proposal document'))
    op.add_column('proposal_output', sa.Column('generation_status', sa.String(length=50), nullable=True, comment='PENDING, GENERATING, COMPLETED, FAILED'))
    op.alter_column('proposal_output', 'sections',
               existing_type=postgresql.JSONB(astext_type=sa.Text()),
               comment='All 13 proposal sections with answers and content',
               existing_nullable=False)
    op.alter_column('proposal_output', 'processing_metadata',
               existing_type=postgresql.JSONB(astext_type=sa.Text()),
               comment='Processing stats: time, question count, etc.',
               existing_nullable=True)
    op.drop_column('proposal_output', 'document_url')
    op.add_column('rfp_jobs', sa.Column('gcs_uri', sa.String(length=512), nullable=True, comment='GCS URI if file from BidPrime (gs://bucket/path)'))
    op.add_column('rfp_jobs', sa.Column('public_url', sa.String(length=512), nullable=True, comment='Public HTTPS URL for GCS file'))
    op.add_column('rfp_jobs', sa.Column('source_url', sa.String(length=512), nullable=True, comment='Original BidPrime download URL'))
    op.add_column('rfp_jobs', sa.Column('agency_name', sa.String(length=255), nullable=True, comment='Issuing agency name from email metadata'))
    op.add_column('rfp_jobs', sa.Column('relevance_score', sa.Float(), nullable=True, comment='Relevance score 0-100 based on RFI parameters'))
    op.add_column('rfp_jobs', sa.Column('scoring_metadata', postgresql.JSONB(astext_type=sa.Text()), nullable=True, comment='Detailed scoring breakdown by parameter'))


def downgrade() -> None:
    """Downgrade schema."""
    op.drop_column('rfp_jobs', 'scoring_metadata')
    op.drop_column('rfp_jobs', 'relevance_score')
    op.drop_column('rfp_jobs', 'agency_name')
    op.drop_column('rfp_jobs', 'source_url')
    op.drop_column('rfp_jobs', 'public_url')
    op.drop_column('rfp_jobs', 'gcs_uri')
    op.add_column('proposal_output', sa.Column('document_url', sa.VARCHAR(length=512), autoincrement=False, nullable=True))
    op.alter_column('proposal_output', 'processing_metadata',
               existing_type=postgresql.JSONB(astext_type=sa.Text()),
               comment=None,
               existing_comment='Processing stats: time, question count, etc.',
               existing_nullable=True)
    op.alter_column('proposal_output', 'sections',
               existing_type=postgresql.JSONB(astext_type=sa.Text()),
               comment=None,
               existing_comment='All 13 proposal sections with answers and content',
               existing_nullable=False)
    op.drop_column('proposal_output', 'generation_status')
    op.drop_column('proposal_output', 'document_path')
