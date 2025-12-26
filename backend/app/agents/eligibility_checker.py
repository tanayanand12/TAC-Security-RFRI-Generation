"""
Agent 2: Eligibility Checker API endpoints.
"""

import logging
from uuid import UUID
from fastapi import APIRouter, Depends, HTTPException, Body
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from sqlalchemy.orm import selectinload

from app.config.database import get_db
from app.models.rfp import RFPJob, EligibilityOutput
from app.models.company import CompanyIndex
from app.models.company_document import CompanyDocument
from app.schemas.rfp import (
    EligibilityCheckRequest,
    EligibilityResultResponse,
    RequirementCheckResult,
    EligibilityGap,
    RequirementsMapOutput
)
from app.services.eligibility_service import EligibilityCheckerService
from app.constants import COMPANY_NAME

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/agents/eligibility", tags=["Agent 2: Eligibility Checker"])


@router.post("/check/{job_id}")
async def check_eligibility(
    job_id: UUID,
    db: AsyncSession = Depends(get_db)
):
    """
    Run eligibility check for an RFP job.
    
    This endpoint triggers Agent 2 to:
    1. Load requirements from Agent 1 (interpreter) output
    2. Use RAG to retrieve relevant company capability documents
    3. Batch-analyze requirements using LLM
    4. Determine GREEN/YELLOW/RED status
    5. Identify gaps and provide recommendations
    
    Prerequisites:
    - RFP must be processed by Agent 1 (Interpreter) first
    - Company documents must be indexed (POST /company/index)
    
    Returns job status and begins processing.
    """
    try:
        # Verify job exists and has interpreter output (eagerly load relationships)
        result = await db.execute(
            select(RFPJob)
            .options(selectinload(RFPJob.interpreter_output))
            .options(selectinload(RFPJob.eligibility_output))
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
                detail=f"No interpreter output found for job {job_id}. Run Agent 1 first: POST /agents/interpreter/upload-and-process"
            )
        
        # Check if already processed
        if rfp_job.eligibility_output:
            logger.warning(f"Eligibility already checked for job {job_id}. Returning existing result.")
            return {
                "job_id": job_id,
                "status": rfp_job.status.value,
                "message": "Eligibility already checked. Use GET /agents/eligibility/result/{job_id} to view results.",
                "eligibility_status": rfp_job.eligibility_output.status
            }
        
        # Run eligibility check (using fixed company name)
        logger.info(f"Starting eligibility check for job {job_id}, company: {COMPANY_NAME}")
        
        eligibility_service = EligibilityCheckerService()
        eligibility_output = await eligibility_service.check_eligibility(
            job_id=job_id,
            company_name=COMPANY_NAME,
            db=db
        )
        
        return {
            "job_id": job_id,
            "status": rfp_job.status.value,
            "message": "Eligibility check completed successfully",
            "eligibility_status": eligibility_output.status,
            "eligibility_id": eligibility_output.id
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error checking eligibility for job {job_id}: {e}", exc_info=True)
        raise HTTPException(
            status_code=500,
            detail=f"Failed to check eligibility: {str(e)}"
        )


@router.get("/status/{job_id}")
async def get_eligibility_status(
    job_id: UUID,
    db: AsyncSession = Depends(get_db)
):
    """
    Get current status of eligibility check for an RFP job.
    
    Returns basic status information without full analysis details.
    """
    result = await db.execute(
        select(RFPJob)
        .options(selectinload(RFPJob.eligibility_output))
        .where(RFPJob.id == job_id)
    )
    rfp_job = result.scalar_one_or_none()
    
    if not rfp_job:
        raise HTTPException(
            status_code=404,
            detail=f"RFP job not found: {job_id}"
        )
    
    if not rfp_job.eligibility_output:
        return {
            "job_id": job_id,
            "rfp_status": rfp_job.status.value,
            "eligibility_checked": False,
            "message": "Eligibility check not yet performed"
        }
    
    eligibility = rfp_job.eligibility_output
    metadata = eligibility.processing_metadata or {}
    
    return {
        "job_id": job_id,
        "rfp_status": rfp_job.status.value,
        "eligibility_checked": True,
        "eligibility_status": eligibility.status,
        "company_name": metadata.get("company_name", "Unknown"),
        "eligibility_id": eligibility.id,
        "checked_at": eligibility.created_at,
        "processing_time_seconds": metadata.get("processing_time_seconds", 0)
    }


@router.get("/result/{job_id}", response_model=EligibilityResultResponse)
async def get_eligibility_result(
    job_id: UUID,
    db: AsyncSession = Depends(get_db)
):
    """
    Get complete eligibility analysis result.
    
    Returns:
    - Overall status (GREEN/YELLOW/RED)
    - Eligibility score
    - Go/No-Go recommendation
    - Requirement-by-requirement analysis
    - Critical and addressable gaps
    - Company strengths
    - Strategic recommendations
    
    Raises 404 if eligibility check not performed yet.
    """
    result = await db.execute(
        select(EligibilityOutput).where(EligibilityOutput.rfp_job_id == job_id)
    )
    eligibility = result.scalar_one_or_none()
    
    if not eligibility:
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
                detail=f"Eligibility check not performed yet. Current status: {job.status.value}. "
                       f"Run POST /agents/eligibility/check/{job_id} first."
            )
    
    # Parse gap_analysis JSON
    gap_data = eligibility.gap_analysis or {}
    overall = gap_data.get("overall_assessment", {})
    metadata = eligibility.processing_metadata or {}
    
    return EligibilityResultResponse(
        id=eligibility.id,
        rfp_job_id=eligibility.rfp_job_id,
        company_name=gap_data.get("company_name", "Unknown"),
        overall_status=eligibility.status,
        eligibility_score=overall.get("eligibility_score", 0),
        go_no_go=overall.get("go_no_go", "NO_GO"),
        requirement_checks=[
            RequirementCheckResult(**check)
            for check in gap_data.get("requirement_checks", [])
        ],
        critical_gaps=[
            EligibilityGap(**gap)
            for gap in gap_data.get("critical_gaps", [])
        ],
        addressable_gaps=[
            EligibilityGap(**gap)
            for gap in gap_data.get("addressable_gaps", [])
        ],
        strengths=gap_data.get("strengths", []),
        recommendations=gap_data.get("recommendations", []),
        processing_time_seconds=metadata.get("processing_time_seconds", 0),
        created_at=eligibility.created_at
    )


@router.get("/summary/{job_id}")
async def get_eligibility_summary(
    job_id: UUID,
    db: AsyncSession = Depends(get_db)
):
    """
    Get a quick eligibility summary without full details.
    
    Useful for dashboard views or quick go/no-go decisions.
    """
    result = await db.execute(
        select(EligibilityOutput).where(EligibilityOutput.rfp_job_id == job_id)
    )
    eligibility = result.scalar_one_or_none()
    
    if not eligibility:
        raise HTTPException(
            status_code=404,
            detail=f"Eligibility check not found for job {job_id}"
        )
    
    gap_data = eligibility.gap_analysis or {}
    overall = gap_data.get("overall_assessment", {})
    
    return {
        "job_id": job_id,
        "company_name": gap_data.get("company_name", "Unknown"),
        "status": eligibility.status,
        "eligibility_score": overall.get("eligibility_score", 0),
        "go_no_go": overall.get("go_no_go", "NO_GO"),
        "summary": overall.get("summary", ""),
        "critical_gaps_count": len(gap_data.get("critical_gaps", [])),
        "addressable_gaps_count": len(gap_data.get("addressable_gaps", [])),
        "strengths_count": len(gap_data.get("strengths", [])),
        "checked_at": eligibility.created_at
    }


@router.get("/requirements-map/{job_id}", response_model=RequirementsMapOutput)
async def get_requirements_map_for_frontend(
    job_id: UUID,
    db: AsyncSession = Depends(get_db)
):
    """
    Get requirements map in frontend-friendly format with upload status tracking.
    
    Returns a structured output specifically designed for frontend display:
    - What needs to be filled (forms, questionnaires)
    - What needs to be created (new documents, proposals)
    - What needs to be uploaded (existing documents) - WITH UPLOAD STATUS
    - Risks, red flags, and exclusions
    - Response strategy recommendations
    
    This endpoint:
    1. Extracts required documents from RFP requirements
    2. Checks which documents TAC Securities has already uploaded
    3. Returns only MISSING documents in "what_needs_to_be_uploaded"
    4. Combines data from Agent 1 and Agent 2
    """
    # Get RFP job with all outputs
    rfp_result = await db.execute(
        select(RFPJob)
        .options(selectinload(RFPJob.interpreter_output))
        .options(selectinload(RFPJob.eligibility_output))
        .where(RFPJob.id == job_id)
    )
    rfp_job = rfp_result.scalar_one_or_none()
    
    # Get company's uploaded documents
    company_result = await db.execute(
        select(CompanyIndex).where(CompanyIndex.company_name == COMPANY_NAME)
    )
    company_index = company_result.scalar_one_or_none()
    
    uploaded_docs = set()
    if company_index:
        docs_result = await db.execute(
            select(CompanyDocument).where(CompanyDocument.company_index_id == company_index.id)
        )
        uploaded_documents = docs_result.scalars().all()
        # Create set of uploaded document types for matching
        for doc in uploaded_documents:
            uploaded_docs.add(doc.document_type.lower())
            uploaded_docs.add(doc.document_name.lower())
    
    if not rfp_job:
        raise HTTPException(
            status_code=404,
            detail=f"RFP job not found: {job_id}"
        )
    
    if not rfp_job.interpreter_output:
        raise HTTPException(
            status_code=400,
            detail="RFP not interpreted yet. Run Agent 1 first."
        )
    
    # Extract data from interpreter output
    requirements = rfp_job.interpreter_output.requirements_map
    questions = rfp_job.interpreter_output.questions
    
    # Categorize based on requirement analysis
    what_needs_to_be_filled = []
    what_needs_to_be_created = []
    what_needs_to_be_uploaded = []
    risks_red_flags = []
    response_strategy = []
    
    # Process requirements - extract document names, not full text
    for req in requirements:
        req_text = req.get("requirement_text", "")
        category = req.get("category", "").lower()
        priority = (req.get("priority") or "").lower()
        
        # Extract document name or key requirement (not full text)
        doc_name = _extract_document_name(req_text, category)
        doc_type = _get_document_type_from_category(category)
        
        # Check if this document is already uploaded
        is_uploaded = _check_if_uploaded(doc_name, doc_type, uploaded_docs)
        
        # Categorize based on requirement type
        if "fill" in req_text.lower() or "complete" in req_text.lower() or "questionnaire" in req_text.lower():
            what_needs_to_be_filled.append(doc_name)
        elif category in ["certifications", "certification", "compliance"]:
            if not is_uploaded:  # Only add if NOT uploaded
                what_needs_to_be_uploaded.append(f"{doc_name} {'✓ Uploaded' if is_uploaded else '✗ Missing'}")
        elif category in ["technical", "staffing"]:
            what_needs_to_be_created.append(doc_name)
        elif "provide" in req_text.lower() or "submit" in req_text.lower():
            if category in ["experience", "past_performance"]:
                if not is_uploaded:
                    what_needs_to_be_uploaded.append(f"{doc_name} ✗ Missing")
            else:
                what_needs_to_be_created.append(doc_name)
        else:
            what_needs_to_be_created.append(doc_name)
        
        # Identify risks (mandatory requirements) - keep concise
        if priority == "mandatory":
            risk_summary = req_text[:100] + ("..." if len(req_text) > 100 else "")
            risks_red_flags.append(f"MANDATORY: {risk_summary}")
    
    # Add questions to "needs to be filled" (extract key topic, not full question)
    for q in questions:
        q_text = q.get("question_text", "")
        if q_text and len(what_needs_to_be_filled) < 20:
            # Extract key topic from question (first 80 chars or until question mark)
            if "?" in q_text:
                topic = q_text.split("?")[0][:80]
            else:
                topic = q_text[:80]
            what_needs_to_be_filled.append(topic + ("..." if len(q_text) > 80 else ""))
    
    # If eligibility check was run, add insights
    if rfp_job.eligibility_output:
        gap_data = rfp_job.eligibility_output.gap_analysis or {}
        
        # Add critical gaps as red flags
        for gap in gap_data.get("critical_gaps", []):
            risks_red_flags.append(f"CRITICAL GAP: {gap.get('gap_description', '')}")
        
        # Add addressable gaps as risks
        for gap in gap_data.get("addressable_gaps", []):
            risks_red_flags.append(f"GAP: {gap.get('gap_description', '')}")
        
        # Add recommendations as response strategy
        response_strategy.extend(gap_data.get("recommendations", []))
        
        # Add go/no-go as first strategy item
        overall = gap_data.get("overall_assessment", {})
        go_no_go = overall.get("go_no_go", "")
        status = overall.get("status", "")
        score = overall.get("eligibility_score", 0)
        
        response_strategy.insert(0, f"Eligibility: {status} ({score}/100) - {go_no_go}")
    
    # Add general response strategies
    if not response_strategy:
        response_strategy.append("Complete Agent 2 (Eligibility Check) for strategic recommendations")
    
    return RequirementsMapOutput(
        what_needs_to_be_filled=what_needs_to_be_filled[:20],  # Limit to top 20
        what_needs_to_be_created=what_needs_to_be_created[:20],
        what_needs_to_be_uploaded=what_needs_to_be_uploaded[:20],
        risks_red_flags_exclusions=risks_red_flags[:20],
        response_strategy_recommendations=response_strategy[:10]
    )


def _get_document_type_from_category(category: str) -> str:
    """Map requirement category to document type."""
    category_lower = category.lower()
    if "cert" in category_lower or "compliance" in category_lower:
        return "certification"
    elif "experience" in category_lower or "performance" in category_lower:
        return "past_performance"
    elif "technical" in category_lower:
        return "capability"
    elif "financial" in category_lower:
        return "financial"
    elif "insurance" in category_lower:
        return "insurance"
    elif "team" in category_lower or "staff" in category_lower:
        return "team"
    else:
        return "general"


def _check_if_uploaded(doc_name: str, doc_type: str, uploaded_docs: set) -> bool:
    """Check if a document is already uploaded."""
    doc_name_lower = doc_name.lower()
    doc_type_lower = doc_type.lower()
    
    # Check if document type is in uploaded set
    if doc_type_lower in uploaded_docs:
        return True
    
    # Check for specific document name matches
    if "fedramp" in doc_name_lower and any("fedramp" in d for d in uploaded_docs):
        return True
    if "iso" in doc_name_lower and any("iso" in d for d in uploaded_docs):
        return True
    if "soc" in doc_name_lower and any("soc" in d for d in uploaded_docs):
        return True
    
    return False


def _extract_document_name(req_text: str, category: str) -> str:
    """
    Extract document name or concise requirement from full requirement text.
    
    Examples:
    - "Contractor must provide FedRAMP authorization" → "FedRAMP Authorization"
    - "Submit past performance references for 3 projects" → "Past Performance References (3 projects)"
    - "Provide technical architecture documentation" → "Technical Architecture Documentation"
    """
    req_lower = req_text.lower()
    
    # Common document patterns
    if "fedramp" in req_lower:
        return "FedRAMP Authorization Certificate"
    elif "iso" in req_lower and "27001" in req_lower:
        return "ISO 27001 Certification"
    elif "soc 2" in req_lower or "soc2" in req_lower:
        return "SOC 2 Report"
    elif "past performance" in req_lower or "similar project" in req_lower:
        return "Past Performance References"
    elif "resume" in req_lower or "cv" in req_lower:
        return "Team Resumes and Qualifications"
    elif "financial" in req_lower and ("statement" in req_lower or "report" in req_lower):
        return "Financial Statements"
    elif "insurance" in req_lower:
        return "Insurance Coverage Documentation"
    elif "technical" in req_lower and ("architecture" in req_lower or "design" in req_lower):
        return "Technical Architecture Documentation"
    elif "proposal" in req_lower or "response" in req_lower:
        return "Proposal Response Document"
    else:
        # Extract first meaningful phrase (up to 60 chars)
        # Remove common prefixes
        for prefix in ["contractor must", "offeror must", "vendor must", "provide", "submit", "demonstrate"]:
            if req_text.lower().startswith(prefix):
                req_text = req_text[len(prefix):].strip()
                break
        
        # Capitalize first letter and limit length
        doc_name = req_text[0].upper() + req_text[1:] if req_text else "Required Documentation"
        return doc_name + ("..." if len(req_text) > 60 else "")

