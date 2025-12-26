"""
RFI Relevance Scoring API endpoints.
"""

import logging
from uuid import UUID
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from sqlalchemy.orm import selectinload

from app.config.database import get_db
from app.models.rfp import RFPJob
from app.services.relevance_scorer import RelevanceScorer

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/relevance", tags=["Relevance Scoring"])


@router.get("/score/{job_id}")
async def get_relevance_score(
    job_id: UUID,
    db: AsyncSession = Depends(get_db)
):
    """
    Get relevance score for an RFI.
    
    Returns:
    - Overall relevance score (0-100)
    - Detailed breakdown by parameter
    - Extracted information (agency, deadline, budget, etc.)
    - Recommendation (HIGH/MEDIUM/LOW priority)
    - Reasoning
    
    Useful for frontend to display RFI priority and details.
    """
    result = await db.execute(
        select(RFPJob).where(RFPJob.id == job_id)
    )
    rfp_job = result.scalar_one_or_none()
    
    if not rfp_job:
        raise HTTPException(status_code=404, detail=f"RFP job not found: {job_id}")
    
    if rfp_job.relevance_score is None:
        return {
            "job_id": job_id,
            "scored": False,
            "message": "RFI not scored yet. Score will be calculated during BidPrime import or can be triggered manually."
        }
    
    scoring_metadata = rfp_job.scoring_metadata or {}
    
    return {
        "job_id": job_id,
        "file_name": rfp_job.file_name,
        "scored": True,
        "relevance_score": rfp_job.relevance_score,
        "breakdown": scoring_metadata.get("breakdown", {}),
        "extracted_info": scoring_metadata.get("extracted_info", {}),
        "recommendation": scoring_metadata.get("recommendation", ""),
        "reasoning": scoring_metadata.get("reasoning", ""),
        "priority_level": _get_priority_level(rfp_job.relevance_score)
    }


@router.post("/score/{job_id}")
async def calculate_relevance_score(
    job_id: UUID,
    db: AsyncSession = Depends(get_db)
):
    """
    Calculate/recalculate relevance score for an RFI.
    
    Useful for:
    - Manually uploaded RFIs (not from BidPrime)
    - Recalculating score after RFI updates
    - Testing scoring algorithm
    """
    result = await db.execute(
        select(RFPJob).where(RFPJob.id == job_id)
    )
    rfp_job = result.scalar_one_or_none()
    
    if not rfp_job:
        raise HTTPException(status_code=404, detail=f"RFP job not found: {job_id}")
    
    if not rfp_job.file_path:
        raise HTTPException(
            status_code=400,
            detail="No file path found for this RFI"
        )
    
    # Score the RFI
    logger.info(f"Calculating relevance score for {rfp_job.file_name}...")
    scorer = RelevanceScorer()
    
    try:
        scoring_result = await scorer.score_rfi_file(
            file_path=rfp_job.file_path,
            file_name=rfp_job.file_name
        )
        
        rfp_job.relevance_score = scoring_result.get("relevance_score", 50)
        rfp_job.scoring_metadata = scoring_result
        
        await db.commit()
        
        logger.info(f"✅ RFI scored: {rfp_job.relevance_score}/100")
        
        return {
            "job_id": job_id,
            "relevance_score": rfp_job.relevance_score,
            "breakdown": scoring_result.get("breakdown", {}),
            "recommendation": scoring_result.get("recommendation", ""),
            "message": "Relevance score calculated successfully"
        }
        
    except Exception as e:
        logger.error(f"Error scoring RFI: {e}", exc_info=True)
        raise HTTPException(
            status_code=500,
            detail=f"Failed to calculate relevance score: {str(e)}"
        )


@router.get("/scores")
async def list_all_scores(
    min_score: float = 0,
    max_score: float = 100,
    skip: int = 0,
    limit: int = 100,
    db: AsyncSession = Depends(get_db)
):
    """
    List all RFIs with their relevance scores.
    
    Query Parameters:
    - min_score: Filter by minimum score (default: 0)
    - max_score: Filter by maximum score (default: 100)
    - skip: Pagination offset
    - limit: Max results
    
    Returns RFIs sorted by relevance score (highest first).
    """
    from sqlalchemy import and_
    
    result = await db.execute(
        select(RFPJob)
        .where(
            and_(
                RFPJob.relevance_score.isnot(None),
                RFPJob.relevance_score >= min_score,
                RFPJob.relevance_score <= max_score
            )
        )
        .order_by(RFPJob.relevance_score.desc())
        .offset(skip)
        .limit(limit)
    )
    rfp_jobs = result.scalars().all()
    
    return {
        "total": len(rfp_jobs),
        "rfis": [
            {
                "job_id": str(job.id),
                "file_name": job.file_name,
                "agency_name": job.agency_name,
                "relevance_score": job.relevance_score,
                "priority_level": _get_priority_level(job.relevance_score),
                "status": job.status.value,
                "uploaded_at": job.uploaded_at.isoformat()
            }
            for job in rfp_jobs
        ]
    }


def _get_priority_level(score: float) -> str:
    """Convert score to priority level."""
    if score >= 90:
        return "CRITICAL"
    elif score >= 75:
        return "HIGH"
    elif score >= 60:
        return "MEDIUM"
    elif score >= 45:
        return "LOW"
    else:
        return "SKIP"

