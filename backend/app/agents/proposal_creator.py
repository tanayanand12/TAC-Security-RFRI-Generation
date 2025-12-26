"""
Agent 3: Proposal Creator API endpoints.
"""

import logging
from uuid import UUID
from pathlib import Path
from datetime import datetime
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Body, UploadFile, File, Form
from fastapi.responses import FileResponse
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from sqlalchemy.orm import selectinload

from app.config.database import get_db, async_session_maker
from app.models.rfp import RFPJob, ProposalOutput, RFPStatus
from app.schemas.proposal import (
    ProposalGenerationRequest,
    ProposalOutputResponse,
    ProposalGenerationStatus,
    ProposalSections,
    ProposalAnswer,
    CoverNote,
    ApproachMethodology,
    TeamSection,
    PastExperience,
    Timeline,
    CostBreakdown,
    CriteriaResponseItem,
    Testimonial,
    Reference
)
from app.services.proposal_service import ProposalCreatorService
from app.services.markdown_pdf_converter import MarkdownPDFConverter
from app.services.email_service import EmailService

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/agents/proposal", tags=["Agent 3: Proposal Creator"])


@router.post("/generate/{job_id}")
async def generate_proposal(
    job_id: UUID,
    request: ProposalGenerationRequest = Body(default=ProposalGenerationRequest()),
    db: AsyncSession = Depends(get_db)
):
    """
    Generate complete proposal for an RFP job.
    
    This endpoint triggers Agent 3 to:
    1. Load questions from Agent 1 (interpreter) output
    2. Use RAG to retrieve relevant context from historical proposals
    3. Generate answers for all questions in parallel
    4. Compile answers into 13 proposal sections:
       - Cover Note
       - Table of Contents
       - Approach & Methodology
       - Relevant Team
       - Relevant Past Experience
       - Timeline
       - Criteria Response
       - Cost Breakdown
       - Past Testimonials
       - References
       - Financial Sustainability
       - Insurance
       - Additional Requirements
    5. Generate professional PDF document
    6. Save to database
    
    Prerequisites:
    - RFP must be processed by Agent 1 (Interpreter) first
    - Historical proposals must be indexed in FAISS
    - Optionally: Agent 2 (Eligibility) completed for insights
    
    Returns job status and begins processing.
    """
    try:
        # Verify job exists and has interpreter output
        result = await db.execute(
            select(RFPJob)
            .options(selectinload(RFPJob.interpreter_output))
            .options(selectinload(RFPJob.eligibility_output))
            .options(selectinload(RFPJob.proposal_output))
            .where(RFPJob.id == job_id)
        )
        rfp_job = result.scalar_one_or_none()
        
        if not rfp_job:
            raise HTTPException(
                status_code=404,
                detail=f"RFP job not found: {job_id}"
            )
        
        if not rfp_job.interpreter_output:
            raise HTTPException(
                status_code=400,
                detail=f"No interpreter output found for job {job_id}. Run Agent 1 first."
            )
        
        # Check if already generated
        # if rfp_job.proposal_output:
        #     logger.warning(f"Proposal already generated for job {job_id}")
        #     return {
        #         "job_id": job_id,
        #         "status": rfp_job.status.value,
        #         "message": "Proposal already generated. Use GET /agents/proposal/result/{job_id} to view.",
        #         "proposal_id": rfp_job.proposal_output.id
        #     }
        
        # Kick off background generation and return immediately
        logger.info(f"Starting proposal generation (non-blocking) for job {job_id}")

        # Ensure a placeholder ProposalOutput exists and mark IN_PROGRESS immediately
        po_result = await db.execute(select(ProposalOutput).where(ProposalOutput.rfp_job_id == job_id))
        existing_po = po_result.scalar_one_or_none()
        started_at = datetime.utcnow().isoformat() + "Z"
        if existing_po:
            try:
                existing_po.generation_status = "IN_PROGRESS"
                meta = existing_po.processing_metadata or {}
                meta["started_at"] = started_at
                meta["progress_percent"] = meta.get("progress_percent", 5)
                meta["progress_text"] = meta.get("progress_text", "Starting generation")
                existing_po.processing_metadata = meta
            except Exception:
                existing_po.processing_metadata = {"started_at": started_at, "progress_percent": 5, "progress_text": "Starting generation"}
        else:
            placeholder = ProposalOutput(
                rfp_job_id=job_id,
                sections={},
                generation_status="IN_PROGRESS",
                processing_metadata={
                    "started_at": started_at,
                    "progress_percent": 5,
                    "progress_text": "Starting generation"
                }
            )
            db.add(placeholder)
        # Also set coarse RFP job status
        rfp_job.status = RFPStatus.CREATING_PROPOSAL
        await db.commit()

        # Launch background task using a new session
        import asyncio
        async def _background_generate():
            async with async_session_maker() as bg_db:
                try:
                    service = ProposalCreatorService()
                    proposal_output = await service.generate_proposal(
                        job_id=job_id,
                        db=bg_db,
                        include_eligibility=request.include_eligibility_insights
                    )
                    # Update progress before PDF generation
                    try:
                        po_res2 = await bg_db.execute(select(ProposalOutput).where(ProposalOutput.rfp_job_id == job_id))
                        po2 = po_res2.scalar_one_or_none()
                        if po2:
                            meta2 = po2.processing_metadata or {}
                            meta2["progress_percent"] = 90
                            meta2["progress_text"] = "Generating PDF"
                            po2.processing_metadata = meta2
                            await bg_db.commit()
                    except Exception:
                        await bg_db.rollback()

                    # Generate PDF from Markdown
                    logger.info("Generating PDF document from Markdown (background)...")
                    pdf_path = f"output/proposals/{job_id}.pdf"
                    Path(pdf_path).parent.mkdir(parents=True, exist_ok=True)
                    pdf_converter = MarkdownPDFConverter()
                    # Load RFP summary for PDF context
                    job_res = await bg_db.execute(
                        select(RFPJob).options(selectinload(RFPJob.interpreter_output)).where(RFPJob.id == job_id)
                    )
                    job_obj = job_res.scalar_one_or_none()
                    rfp_summary_bg = job_obj.interpreter_output.rfp_summary if (job_obj and job_obj.interpreter_output) else {}
                    pdf_converter.generate_proposal_pdf(
                        sections=proposal_output.sections,
                        rfp_summary=rfp_summary_bg,
                        output_path=pdf_path
                    )
                    # Persist document path and final 100%
                    po_res3 = await bg_db.execute(select(ProposalOutput).where(ProposalOutput.rfp_job_id == job_id))
                    po3 = po_res3.scalar_one_or_none()
                    if po3:
                        po3.document_path = pdf_path
                        meta3 = po3.processing_metadata or {}
                        meta3["progress_percent"] = 100
                        meta3["progress_text"] = "Completed"
                        po3.processing_metadata = meta3
                        await bg_db.commit()
                except Exception as e:
                    logger.error(f"Background generation failed for job {job_id}: {e}", exc_info=True)
                    try:
                        po_res_err = await bg_db.execute(select(ProposalOutput).where(ProposalOutput.rfp_job_id == job_id))
                        po_err = po_res_err.scalar_one_or_none()
                        if po_err:
                            po_err.generation_status = "FAILED"
                            metae = po_err.processing_metadata or {}
                            metae["progress_text"] = f"Failed: {str(e)[:120]}"
                            po_err.processing_metadata = metae
                            await bg_db.commit()
                    except Exception:
                        await bg_db.rollback()

        asyncio.create_task(_background_generate())

        return {
            "job_id": job_id,
            "status": rfp_job.status.value,
            "message": "Proposal generation started",
            "generation_status": "IN_PROGRESS"
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error generating proposal for job {job_id}: {e}", exc_info=True)
        raise HTTPException(
            status_code=500,
            detail=f"Failed to generate proposal: {str(e)}"
        )


@router.get("/status/{job_id}", response_model=ProposalGenerationStatus)
async def get_proposal_status(
    job_id: UUID,
    db: AsyncSession = Depends(get_db)
):
    """
    Get current status of proposal generation.
    
    Returns status information including progress if generation is in progress.
    """
    result = await db.execute(
        select(RFPJob)
        .options(selectinload(RFPJob.proposal_output))
        .where(RFPJob.id == job_id)
    )
    rfp_job = result.scalar_one_or_none()
    
    if not rfp_job:
        raise HTTPException(
            status_code=404,
            detail=f"RFP job not found: {job_id}"
        )
    
    if not rfp_job.proposal_output:
        return ProposalGenerationStatus(
            job_id=job_id,
            generation_status="NOT_STARTED",
            progress=None,
            current_section=None,
            progress_percent=None,
            progress_text=None
        )
    
    proposal = rfp_job.proposal_output
    metadata = proposal.processing_metadata or {}
    
    return ProposalGenerationStatus(
        job_id=job_id,
        generation_status=proposal.generation_status,
        progress=f"{metadata.get('total_answers', 0)}/{metadata.get('total_questions', 0)} questions answered",
        current_section="All sections completed" if proposal.generation_status == "COMPLETED" else None,
        progress_percent=metadata.get("progress_percent"),
        progress_text=metadata.get("progress_text")
    )


@router.get("/result/{job_id}")
async def get_proposal_result(
    job_id: UUID,
    db: AsyncSession = Depends(get_db)
):
    """
    Get complete proposal data (JSON format).
    
    Returns all proposal sections with answers, citations, and metadata.
    """
    result = await db.execute(
        select(ProposalOutput).where(ProposalOutput.rfp_job_id == job_id)
    )
    proposal = result.scalar_one_or_none()
    
    if not proposal:
        # Check if job exists
        job_result = await db.execute(select(RFPJob).where(RFPJob.id == job_id))
        job = job_result.scalar_one_or_none()
        
        if not job:
            raise HTTPException(
                status_code=404,
                detail=f"RFP job not found: {job_id}"
            )
        else:
            raise HTTPException(
                status_code=404,
                detail=f"Proposal not generated yet. Current status: {job.status.value}. "
                       f"Run POST /agents/proposal/generate/{job_id} first."
            )
    
    return {
        "id": proposal.id,
        "rfp_job_id": proposal.rfp_job_id,
        "generation_status": proposal.generation_status,
        "document_path": proposal.document_path,
        "sections": proposal.sections,
        "processing_metadata": proposal.processing_metadata,
        "created_at": proposal.created_at,
        "updated_at": proposal.updated_at
    }


@router.get("/download/{job_id}")
async def download_proposal_pdf(
    job_id: UUID,
    db: AsyncSession = Depends(get_db)
):
    """
    Download generated proposal PDF.
    
    Returns the PDF file for download.
    """
    result = await db.execute(
        select(ProposalOutput).where(ProposalOutput.rfp_job_id == job_id)
    )
    proposal = result.scalar_one_or_none()
    
    if not proposal:
        raise HTTPException(
            status_code=404,
            detail=f"Proposal not found for job {job_id}"
        )
    
    if not proposal.document_path:
        raise HTTPException(
            status_code=404,
            detail="Proposal PDF not generated yet"
        )
    
    pdf_path = Path(proposal.document_path)
    if not pdf_path.exists():
        raise HTTPException(
            status_code=404,
            detail=f"Proposal PDF file not found at: {proposal.document_path}"
        )
    
    return FileResponse(
        path=str(pdf_path),
        media_type="application/pdf",
        filename=f"proposal_{job_id}.pdf"
    )


@router.get("/answers/{job_id}")
async def get_proposal_answers(
    job_id: UUID,
    db: AsyncSession = Depends(get_db)
):
    """
    Get just the Q&A section (questions and answers with citations).
    
    Useful for reviewing answers before full proposal generation.
    """
    result = await db.execute(
        select(ProposalOutput).where(ProposalOutput.rfp_job_id == job_id)
    )
    proposal = result.scalar_one_or_none()
    
    if not proposal:
        raise HTTPException(
            status_code=404,
            detail=f"Proposal not found for job {job_id}"
        )
    
    # Extract answers from sections (they're stored in criteria_response or as separate field)
    sections = proposal.sections or {}
    
    return {
        "job_id": job_id,
        "total_questions": proposal.processing_metadata.get("total_questions", 0),
        "criteria_response": sections.get("criteria_response", []),
        "created_at": proposal.created_at
    }


@router.post("/send-generated/{job_id}")
async def send_generated_proposal(
    job_id: UUID,
    to_email: Optional[str] = None,
    custom_message: Optional[str] = None,
    db: AsyncSession = Depends(get_db)
):
    """
    Send generated proposal via email.
    
    This endpoint:
    1. Retrieves the generated proposal PDF
    2. Gets submission email from RFI (or uses provided email)
    3. Sends professional email with PDF attachment
    
    Args:
        to_email: Override submission email (optional)
        custom_message: Add custom message to email body (optional)
    """
    try:
        # Get RFP job and proposal
        result = await db.execute(
            select(RFPJob)
            .options(selectinload(RFPJob.interpreter_output))
            .options(selectinload(RFPJob.proposal_output))
            .where(RFPJob.id == job_id)
        )
        rfp_job = result.scalar_one_or_none()
        
        if not rfp_job:
            raise HTTPException(status_code=404, detail=f"RFP job not found: {job_id}")
        
        if not rfp_job.proposal_output:
            raise HTTPException(
                status_code=400,
                detail="Proposal not generated yet. Run POST /agents/proposal/generate/{job_id} first."
            )
        
        if not rfp_job.proposal_output.document_path:
            raise HTTPException(
                status_code=400,
                detail="Proposal PDF not found. Generation may have failed."
            )
        
        # Determine recipient email(s)
        if to_email:
            recipient_emails = [to_email]
        elif rfp_job.submission_email:
            # Handle multiple emails (comma or semicolon separated)
            emails_str = rfp_job.submission_email.replace(";", ",")
            recipient_emails = [e.strip() for e in emails_str.split(",") if e.strip()]
        else:
            raise HTTPException(
                status_code=400,
                detail="No submission email found. Please provide to_email parameter or ensure RFI contains submission email."
            )
        
        if not recipient_emails:
            raise HTTPException(
                status_code=400,
                detail="No valid submission email addresses found."
            )
        
        # Get RFP details
        rfp_title = "Request for Proposal"
        agency_name = rfp_job.agency_name
        
        if rfp_job.interpreter_output:
            rfp_summary = rfp_job.interpreter_output.rfp_summary
            rfp_title = rfp_summary.get("title", rfp_title)
            if not agency_name:
                agency_name = rfp_summary.get("issuing_agency")
        
        # Send email
        email_service = EmailService()
        success = await email_service.send_proposal(
            to_email=recipient_emails,
            rfp_title=rfp_title,
            proposal_pdf_path=rfp_job.proposal_output.document_path,
            agency_name=agency_name,
            additional_message=custom_message
        )
        
        if success:
            return {
                "message": f"Proposal sent successfully to {len(recipient_emails)} recipient(s)",
                "recipients": recipient_emails,
                "rfp_title": rfp_title,
                "sent_at": datetime.utcnow().isoformat() + "Z"
            }
        else:
            raise HTTPException(
                status_code=500,
                detail="Failed to send proposal email. Check server logs for details."
            )
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error sending proposal for job {job_id}: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"Failed to send proposal: {str(e)}")


@router.post("/send-custom")
async def send_custom_proposal(
    to_emails: str = Form(..., description="Comma-separated email addresses"),
    rfp_title: str = Form(..., description="RFP title for subject line"),
    agency_name: str = Form(None, description="Agency name for personalization"),
    custom_message: str = Form(None, description="Custom message in email body"),
    proposal_pdf: UploadFile = File(..., description="Proposal PDF file to send")
):
    """
    Send a custom/edited proposal PDF via email.
    
    This endpoint allows sending any PDF (edited or custom) to specified email addresses.
    Useful when:
    - User has edited the generated proposal
    - Sending updated version
    - Sending to different recipients
    
    Args:
        to_emails: Comma-separated email addresses (e.g., "email1@gov.gov, email2@gov.gov")
        rfp_title: RFP title for email subject
        agency_name: Agency name for email personalization (optional)
        custom_message: Custom message to include in email body (optional)
        proposal_pdf: The PDF file to send as attachment
    
    Returns:
        Confirmation of sent email with recipient list
    """
    try:
        # Validate file type
        if not proposal_pdf.filename.endswith('.pdf'):
            raise HTTPException(
                status_code=400,
                detail="Only PDF files are allowed"
            )
        
        # Parse email addresses
        email_list = [email.strip() for email in to_emails.split(",") if email.strip()]
        
        if not email_list:
            raise HTTPException(
                status_code=400,
                detail="No valid email addresses provided"
            )
        
        # Save uploaded PDF temporarily
        import tempfile
        with tempfile.NamedTemporaryFile(delete=False, suffix='.pdf') as temp_file:
            content = await proposal_pdf.read()
            temp_file.write(content)
            temp_pdf_path = temp_file.name
        
        try:
            # Send email
            email_service = EmailService()
            success = await email_service.send_proposal(
                to_email=email_list,
                rfp_title=rfp_title,
                proposal_pdf_path=temp_pdf_path,
                agency_name=agency_name,
                additional_message=custom_message
            )
            
            if success:
                return {
                    "message": f"Proposal sent successfully to {len(email_list)} recipient(s)",
                    "recipients": email_list,
                    "rfp_title": rfp_title,
                    "file_name": proposal_pdf.filename,
                    "sent_at": datetime.utcnow().isoformat() + "Z"
                }
            else:
                raise HTTPException(
                    status_code=500,
                    detail="Failed to send email. Check server logs."
                )
        finally:
            # Clean up temp file
            import os
            try:
                os.unlink(temp_pdf_path)
            except:
                pass
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error sending custom proposal: {e}", exc_info=True)
        raise HTTPException(
            status_code=500,
            detail=f"Failed to send proposal: {str(e)}"
        )


@router.put("/html/{job_id}")
async def save_proposal_html(
    job_id: UUID,
    html_content: str = Body(..., embed=True),
    db: AsyncSession = Depends(get_db)
):
    """
    Save edited proposal HTML.
    
    Persists the user-edited HTML content to the database.
    Future GET requests will return this edited HTML instead of the generated version.
    """
    result = await db.execute(
        select(ProposalOutput).where(ProposalOutput.rfp_job_id == job_id)
    )
    proposal = result.scalar_one_or_none()
    
    if not proposal:
        raise HTTPException(
            status_code=404,
            detail=f"Proposal not found for job {job_id}"
        )
    
    # Save the edited HTML
    proposal.edited_html = html_content
    await db.commit()
    
    return {
        "message": "Edited HTML saved successfully",
        "job_id": job_id,
        "saved_at": datetime.utcnow().isoformat() + "Z"
    }


@router.delete("/cache/{job_id}")
async def clear_answers_cache(
    job_id: UUID
):
    """
    Clear cached answers for a job.
    
    Use this to force regeneration of answers with fresh LLM calls.
    Useful during testing or when you want to regenerate with different parameters.
    """
    from pathlib import Path
    
    cache_file = Path(f"cache/proposal_answers/{job_id}_answers.json")
    
    if cache_file.exists():
        cache_file.unlink()
        logger.info(f"Cleared cache for job {job_id}")
        return {
            "message": f"Cache cleared for job {job_id}",
            "cache_file": str(cache_file)
        }
    else:
        return {
            "message": f"No cache found for job {job_id}",
            "cache_file": str(cache_file)
        }

@router.get("/html/{job_id}")
async def get_proposal_html(
    job_id: UUID,
    db: AsyncSession = Depends(get_db)
):
    """
    Get proposal as HTML.
    
    Returns the complete proposal in HTML format for editing in the frontend.
    If edited HTML exists, returns that; otherwise returns generated HTML.
    """
    result = await db.execute(
        select(RFPJob)
        .options(selectinload(RFPJob.interpreter_output))
        .options(selectinload(RFPJob.proposal_output))
        .where(RFPJob.id == job_id)
    )
    rfp_job = result.scalar_one_or_none()
    
    if not rfp_job:
        raise HTTPException(
            status_code=404,
            detail=f"RFP job not found: {job_id}"
        )
    
    if not rfp_job.proposal_output:
        raise HTTPException(
            status_code=404,
            detail=f"Proposal not generated yet for job {job_id}. "
                   f"Run POST /agents/proposal/generate/{job_id} first."
        )
    
    proposal = rfp_job.proposal_output
    
    # Return edited HTML if it exists
    if proposal.edited_html:
        html_content = proposal.edited_html
    else:
        # Generate HTML from sections
        rfp_summary = rfp_job.interpreter_output.rfp_summary if rfp_job.interpreter_output else {}
        pdf_converter = MarkdownPDFConverter()
        html_content = pdf_converter.generate_proposal_html(
            sections=proposal.sections,
            rfp_summary=rfp_summary
        )
    
    from fastapi.responses import Response
    return Response(
        content=html_content,
        media_type="text/html",
        headers={"Content-Disposition": f'inline; filename="proposal_{job_id}.html"'}
    )