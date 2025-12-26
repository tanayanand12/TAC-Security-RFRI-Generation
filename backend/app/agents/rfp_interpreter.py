"""
Agent 1: RFP Interpreter API endpoints.
"""

import logging
from datetime import datetime
from uuid import UUID
from typing import Optional
from fastapi import APIRouter, Depends, File, UploadFile, Form, HTTPException, BackgroundTasks, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from sqlalchemy.orm import selectinload

from app.config.database import get_db
from app.models.rfp import RFPJob, InterpreterOutput, RFPStatus
from app.schemas.rfp import (
    RFPJobResponse,
    RFPJobDetailResponse,
    InterpreterOutputSchema,
    RFPSummary,
    Requirement,
    QuestionSchema,
    ChecklistItem,
    InterpreterMetadata
)
from app.services.file_service import FileService
from app.services.interpreter_service import RFPInterpreterService

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/agents/interpreter", tags=["Agent 1: RFP Interpreter"])


@router.get("/jobs/summary")
async def list_rfp_jobs_summary(
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=500),
    db: AsyncSession = Depends(get_db)
):
    """
    List all RFP jobs with summary information (lightweight).
    
    Returns basic info without full nested data - faster for dashboards.
    """
    result = await db.execute(
        select(RFPJob)
        .order_by(RFPJob.created_at.desc())
        .offset(skip)
        .limit(limit)
    )
    rfp_jobs = result.scalars().all()
    
    return [
        {
            "id": job.id,
            "file_name": job.file_name,
            "status": job.status.value,
            "relevance_score": job.relevance_score,
            "agency_name": job.agency_name,
            "uploaded_at": job.uploaded_at,
            "created_at": job.created_at,
        }
        for job in rfp_jobs
    ]


@router.get("/jobs")
async def list_all_rfp_jobs(
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=500),
    db: AsyncSession = Depends(get_db)
):
    """
    List all RFP jobs with their current status.
    
    Returns a list of all RFP jobs in the system with:
    - Job metadata (file name, upload time, etc.)
    - Current processing status
    - Agent completion status
    
    Useful for:
    - Dashboard views
    - Tracking multiple RFPs
    - Finding job IDs
    
    Query Parameters:
    - skip: Number of records to skip (for pagination)
    - limit: Maximum number of records to return (default 100)
    """
    result = await db.execute(
        select(RFPJob)
        .options(selectinload(RFPJob.interpreter_output))
        .options(selectinload(RFPJob.eligibility_output))
        .options(selectinload(RFPJob.proposal_output))
        .order_by(RFPJob.created_at.desc())
        .offset(skip)
        .limit(limit)
    )
    rfp_jobs = result.scalars().all()
    
    # Build response for each job (return dict to avoid validation issues)
    jobs_list = []
    for rfp_job in rfp_jobs:
        job_data = {
            "id": str(rfp_job.id),
            "file_name": rfp_job.file_name,
            "file_size": rfp_job.file_size,
            "status": rfp_job.status.value,
            "relevance_score": rfp_job.relevance_score,
            "agency_name": rfp_job.agency_name,
            "source_url": rfp_job.source_url,
            "uploaded_at": rfp_job.uploaded_at.isoformat(),
            "created_at": rfp_job.created_at.isoformat(),
            "updated_at": rfp_job.updated_at.isoformat(),
            "agent_status": {
                "interpreter_completed": rfp_job.interpreter_output is not None,
                "eligibility_completed": rfp_job.eligibility_output is not None,
                "proposal_completed": rfp_job.proposal_output is not None
            }
        }
        
        # Add scoring details if available
        if rfp_job.scoring_metadata:
            job_data["scoring_details"] = rfp_job.scoring_metadata
        
        # Add summary info if available
        if rfp_job.interpreter_output:
            job_data["rfp_summary"] = rfp_job.interpreter_output.rfp_summary
            job_data["total_questions"] = len(rfp_job.interpreter_output.questions)
            job_data["total_requirements"] = len(rfp_job.interpreter_output.requirements_map)
        
        if rfp_job.eligibility_output:
            job_data["eligibility_status"] = rfp_job.eligibility_output.status
        
        if rfp_job.proposal_output:
            job_data["proposal_document"] = rfp_job.proposal_output.document_path
        
        jobs_list.append(job_data)
    
    return jobs_list


@router.post("/upload", response_model=RFPJobResponse)
async def upload_rfp(
    file: UploadFile = File(..., description="RFP PDF or DOCX file"),
    description: Optional[str] = Form(None, description="Optional description"),
    db: AsyncSession = Depends(get_db)
):
    """
    Upload an RFP file (without processing).
    
    This endpoint:
    1. Validates and saves the uploaded file
    2. Creates an RFP job record in the database with status UPLOADED
    3. Returns the job ID
    
    To process the RFP, call: POST /agents/interpreter/process/{job_id}
    """
    try:
        # Create new RFP job
        rfp_job = RFPJob(
            file_name=file.filename or "unknown.pdf",
            file_path="",  # Will be updated after saving
            file_size=0,  # Will be updated after saving
            status=RFPStatus.UPLOADED,
            uploaded_at=datetime.utcnow()
        )
        
        db.add(rfp_job)
        await db.flush()  # Get the ID without committing
        
        # Save file to disk
        file_path, file_size = await FileService.save_file(file, rfp_job.id)
        
        # Update job with file info
        rfp_job.file_path = file_path
        rfp_job.file_size = file_size
        
        await db.commit()
        await db.refresh(rfp_job)
        
        logger.info(f"RFP uploaded: {rfp_job.id} - {rfp_job.file_name}")
        
        return RFPJobResponse(
            job_id=rfp_job.id,
            file_name=rfp_job.file_name,
            status=rfp_job.status.value,
            uploaded_at=rfp_job.uploaded_at,
            message="RFP uploaded successfully. Use POST /agents/interpreter/process/{job_id} to process."
        )
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error uploading RFP: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"Failed to upload RFP: {str(e)}")


@router.post("/process/{job_id}")
async def process_rfp(
    job_id: UUID,
    db: AsyncSession = Depends(get_db)
):
    """
    Process an uploaded RFP with Agent 1 (Interpreter).
    
    This endpoint triggers Agent 1 to:
    - Extract questions
    - Generate RFP summary
    - Map requirements
    - Create compliance checklist
    
    Prerequisites:
    - RFP must be uploaded first (POST /upload or from BidPrime scraping)
    - RFP status must be UPLOADED
    """
    try:
        # Get RFP job
        result = await db.execute(
            select(RFPJob).where(RFPJob.id == job_id)
        )
        rfp_job = result.scalar_one_or_none()
        
        if not rfp_job:
            raise HTTPException(
                status_code=404,
                detail=f"RFP job not found: {job_id}"
            )
        
        if rfp_job.status != RFPStatus.UPLOADED:
            raise HTTPException(
                status_code=400,
                detail=f"RFP already processed or in progress. Current status: {rfp_job.status.value}"
            )
        
        # Trigger Agent 1 processing
        logger.info(f"Starting Agent 1 processing for job {job_id}")
        interpreter_service = RFPInterpreterService()
        await interpreter_service.process_rfp(job_id, db)
        
        return {
            "job_id": job_id,
            "status": rfp_job.status.value,
            "message": "RFP interpretation completed successfully"
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error processing RFP {job_id}: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"Failed to process RFP: {str(e)}")


@router.post("/upload-and-process", response_model=RFPJobResponse, deprecated=True)
async def upload_and_process_rfp(
    file: UploadFile = File(...),
    description: Optional[str] = Form(None),
    db: AsyncSession = Depends(get_db)
):
    """
    Upload and process RFP in one call (legacy endpoint).
    
    DEPRECATED: Use POST /upload then POST /process/{job_id} instead.
    This allows better control and supports BidPrime integration.
    """
    # Upload
    upload_result = await upload_rfp(file, description, db)
    
    # Process
    await process_rfp(upload_result.job_id, db)
    
    return upload_result


@router.get("/status/{job_id}", response_model=RFPJobDetailResponse)
async def get_job_status(
    job_id: UUID,
    db: AsyncSession = Depends(get_db)
):
    """
    Get the current status of an RFP processing job.
    
    Returns detailed job information including:
    - Job metadata (file name, upload time, etc.)
    - Current processing status
    - Interpreter output (if processing is complete)
    """
    result = await db.execute(
        select(RFPJob)
        .options(selectinload(RFPJob.interpreter_output))
        .where(RFPJob.id == job_id)
    )
    rfp_job = result.scalar_one_or_none()
    
    if not rfp_job:
        raise HTTPException(status_code=404, detail=f"RFP job not found: {job_id}")
    
    # Build response
    response_data = {
        "id": rfp_job.id,
        "file_name": rfp_job.file_name,
        "file_path": rfp_job.file_path,
        "file_size": rfp_job.file_size,
        "status": rfp_job.status.value,
        "uploaded_at": rfp_job.uploaded_at,
        "created_at": rfp_job.created_at,
        "updated_at": rfp_job.updated_at,
    }
    
    # Include interpreter output if available
    if rfp_job.interpreter_output:
        interp = rfp_job.interpreter_output
        response_data["interpreter_output"] = {
            "id": interp.id,
            "rfp_job_id": interp.rfp_job_id,
            "rfp_summary": interp.rfp_summary,
            "requirements_map": interp.requirements_map,
            "questions": interp.questions,
            "checklist": interp.checklist,
            "metadata": interp.processing_metadata,
            "created_at": interp.created_at,
            "updated_at": interp.updated_at,
        }
    
    return RFPJobDetailResponse(**response_data)


@router.get("/submission-details/{job_id}")
async def get_submission_details(
    job_id: UUID,
    db: AsyncSession = Depends(get_db)
):
    """
    Get submission details for an RFI (email addresses, deadline, instructions).
    
    Returns:
    - Submission email address(es) extracted from RFI
    - Submission deadline
    - Submission instructions
    - Agency contact information
    
    This is useful for the frontend to show where and how to submit the proposal.
    """
    result = await db.execute(
        select(RFPJob)
        .options(selectinload(RFPJob.interpreter_output))
        .where(RFPJob.id == job_id)
    )
    rfp_job = result.scalar_one_or_none()
    
    if not rfp_job:
        raise HTTPException(status_code=404, detail=f"RFP job not found: {job_id}")
    
    if not rfp_job.interpreter_output:
        raise HTTPException(
            status_code=400,
            detail="RFI not interpreted yet. Run Agent 1 first."
        )
    
    # Extract submission details from RFP summary
    rfp_summary = rfp_job.interpreter_output.rfp_summary
    additional_info = rfp_summary.get("additional_info", {})
    
    # Get submission emails from additional_info (not from rfp_job column)
    submission_email = additional_info.get("submission_email", "")
    
    # Split if multiple emails
    submission_emails = []
    if submission_email:
        # Handle comma or semicolon separated emails
        emails = submission_email.replace(";", ",").split(",")
        submission_emails = [email.strip() for email in emails if email.strip()]
    
    return {
        "job_id": job_id,
        "rfp_title": rfp_summary.get("title", ""),
        "agency_name": rfp_summary.get("issuing_agency", ""),
        "submission_emails": submission_emails,
        "primary_email": submission_emails[0] if submission_emails else None,
        "submission_deadline": rfp_summary.get("submission_deadline"),
        "submission_instructions": additional_info.get("submission_instructions"),
        "solicitation_number": additional_info.get("solicitation_number"),
        "contact_info": {
            "agency": rfp_summary.get("issuing_agency"),
            "emails": submission_emails,
            "deadline": rfp_summary.get("submission_deadline")
        },
        "has_submission_email": len(submission_emails) > 0
    }


@router.get("/result/{job_id}", response_model=InterpreterOutputSchema)
async def get_interpretation_result(
    job_id: UUID,
    db: AsyncSession = Depends(get_db)
):
    """
    Get the complete interpretation result for a processed RFP.
    
    Returns:
    - RFP summary with metadata
    - Complete requirements map
    - All extracted questions
    - Auto-generated checklist
    - Processing metadata
    
    Raises 404 if job not found or not yet processed.
    """
    result = await db.execute(
        select(InterpreterOutput).where(InterpreterOutput.rfp_job_id == job_id)
    )
    interpreter_output = result.scalar_one_or_none()
    
    if not interpreter_output:
        # Check if job exists
        job_result = await db.execute(select(RFPJob).where(RFPJob.id == job_id))
        job = job_result.scalar_one_or_none()
        
        if not job:
            raise HTTPException(status_code=404, detail=f"RFP job not found: {job_id}")
        else:
            raise HTTPException(
                status_code=404,
                detail=f"Interpretation not yet complete. Current status: {job.status.value}"
            )
    
    # Convert to response schema
    return InterpreterOutputSchema(
        id=interpreter_output.id,
        rfp_job_id=interpreter_output.rfp_job_id,
        rfp_summary=RFPSummary(**interpreter_output.rfp_summary),
        requirements_map=[Requirement(**req) for req in interpreter_output.requirements_map],
        questions=[QuestionSchema(**q) for q in interpreter_output.questions],
        checklist=[ChecklistItem(**item) for item in interpreter_output.checklist],
        metadata=InterpreterMetadata(**interpreter_output.processing_metadata),
        created_at=interpreter_output.created_at,
        updated_at=interpreter_output.updated_at,
    )


@router.delete("/job/{job_id}")
async def delete_rfp_job(
    job_id: UUID,
    db: AsyncSession = Depends(get_db)
):
    """
    Delete an RFP job and all associated data.
    
    This will:
    - Delete the RFP job record
    - Delete associated interpretation output (cascades)
    - Delete the uploaded file from disk
    """
    result = await db.execute(select(RFPJob).where(RFPJob.id == job_id))
    rfp_job = result.scalar_one_or_none()
    
    if not rfp_job:
        raise HTTPException(status_code=404, detail=f"RFP job not found: {job_id}")
    
    # Delete file from disk
    FileService.delete_job_directory(job_id)
    
    # Delete from database (cascades to interpreter_output)
    await db.delete(rfp_job)
    await db.commit()
    
    logger.info(f"RFP job deleted: {job_id}")
    
    return {"message": f"RFP job {job_id} deleted successfully"}

