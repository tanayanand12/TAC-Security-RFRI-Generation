"""
RFP Interpreter Service - Agent 1.
Orchestrates question extraction, RFP summary, requirements mapping, and checklist generation.
"""

import json
import logging
import time
from datetime import datetime
from typing import Dict, Any, List
from uuid import UUID
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, update
from openai import OpenAI
from dotenv import load_dotenv
import os

from app.models.rfp import RFPJob, InterpreterOutput, RFPStatus
from app.services.extractor_service import ExtractorService
from app.prompts.rfp_summary import RFP_SUMMARY_PROMPT
from app.prompts.requirements_extraction import REQUIREMENTS_EXTRACTION_PROMPT
from ques_extractor_agent.segmenter import extract_pdf_pages, normalize_text_block

load_dotenv()
logger = logging.getLogger(__name__)


class RFPInterpreterService:
    """Agent 1: RFP Interpreter - extracts and analyzes RFP structure."""
    
    def __init__(self):
        self.api_key = os.getenv("OPENAI_API_KEY")
        if not self.api_key:
            raise ValueError("OPENAI_API_KEY environment variable is not set")
        self.client = OpenAI(api_key=self.api_key)
        self.model = "gpt-4-turbo"
        self.extractor = ExtractorService()
    
    async def process_rfp(self, job_id: UUID, db: AsyncSession) -> InterpreterOutput:
        """
        Main processing method for Agent 1.
        
        Args:
            job_id: UUID of the RFP job
            db: Database session
            
        Returns:
            InterpreterOutput object with all extracted data
        """
        start_time = time.time()
        
        try:
            # 1. Load RFP job from database
            result = await db.execute(select(RFPJob).where(RFPJob.id == job_id))
            rfp_job = result.scalar_one_or_none()
            
            if not rfp_job:
                raise ValueError(f"RFP job not found: {job_id}")
            
            logger.info(f"Processing RFP job {job_id}: {rfp_job.file_name}")
            
            # 2. Update status to INTERPRETING
            rfp_job.status = RFPStatus.INTERPRETING
            await db.commit()
            
            # 3. Extract questions using extractor service
            logger.info("Extracting questions...")
            questions = self.extractor.extract_questions(rfp_job.file_path)
            
            # 4. Generate RFP summary and extract submission details
            logger.info("Generating RFP summary...")
            rfp_summary = self._generate_rfp_summary(rfp_job.file_path)
            
            # Log submission details if found (stored in rfp_summary.additional_info)
            submission_email = rfp_summary.get("additional_info", {}).get("submission_email")
            if submission_email:
                logger.info(f"Found submission email: {submission_email}")
            
            deadline_str = rfp_summary.get("submission_deadline")
            if deadline_str:
                logger.info(f"Found deadline: {deadline_str}")
            
            # 5. Extract requirements map
            logger.info("Extracting requirements...")
            requirements_map = self._extract_requirements(rfp_job.file_path)
            
            # 6. Auto-generate checklist from requirements
            logger.info("Generating checklist...")
            checklist = self._generate_checklist(requirements_map)
            
            # 7. Prepare metadata
            processing_time = time.time() - start_time
            processing_metadata = {
                "total_requirements": len(requirements_map),
                "total_questions": len(questions),
                "processing_time_seconds": round(processing_time, 2),
                "created_at": datetime.utcnow().isoformat() + "Z"
            }
            
            # 8. Save to interpreter_output table
            interpreter_output = InterpreterOutput(
                rfp_job_id=job_id,
                rfp_summary=rfp_summary,
                requirements_map=requirements_map,
                questions=questions,
                checklist=checklist,
                processing_metadata=processing_metadata
            )
            
            db.add(interpreter_output)
            
            # 9. Update job status to INTERPRETED
            rfp_job.status = RFPStatus.INTERPRETED
            await db.commit()
            await db.refresh(interpreter_output)
            
            logger.info(
                f"RFP interpretation completed for job {job_id}: "
                f"{len(questions)} questions, {len(requirements_map)} requirements, "
                f"processed in {processing_time:.2f}s"
            )
            
            return interpreter_output
            
        except Exception as e:
            logger.error(f"Error processing RFP job {job_id}: {e}", exc_info=True)
            # Rollback the session before attempting any new operations
            await db.rollback()
            
            # Update status to FAILED in a new transaction
            try:
                await db.execute(
                    update(RFPJob)
                    .where(RFPJob.id == job_id)
                    .values(status=RFPStatus.FAILED)
                )
                await db.commit()
            except Exception as status_error:
                logger.error(f"Error updating job status to FAILED: {status_error}", exc_info=True)
                await db.rollback()
            
            raise
    
    def _generate_rfp_summary(self, file_path: str) -> Dict[str, Any]:
        """
        Generate RFP summary using GPT-4.
        
        Args:
            file_path: Path to RFP file
            
        Returns:
            Dictionary with RFP summary data
        """
        # Extract first few pages for summary (usually contains key info)
        pages = extract_pdf_pages(file_path)
        
        # Take first 5 pages or all if less than 5
        summary_text = "\n\n".join([
            f"=== Page {pno} ===\n{text}"
            for pno, text in pages[:5]
        ])
        
        # Truncate if too long (GPT-4 can handle it but let's be safe)
        max_chars = 15000
        if len(summary_text) > max_chars:
            summary_text = summary_text[:max_chars] + "\n\n[... truncated ...]"
        
        for attempt in range(3):
            try:
                resp = self.client.chat.completions.create(
                    model=self.model,
                    messages=[
                        {"role": "system", "content": RFP_SUMMARY_PROMPT},
                        {"role": "user", "content": f"Extract RFP summary from this text:\n\n{summary_text}"},
                    ],
                    response_format={"type": "json_object"},
                    temperature=0.2,
                )
                
                content = resp.choices[0].message.content.strip()
                summary = json.loads(content)
                
                logger.info(f"RFP summary generated: {summary.get('title', 'Unknown')}")
                return summary
                
            except Exception as e:
                logger.warning(f"Attempt {attempt + 1} failed for RFP summary: {e}")
                if attempt == 2:
                    # Return default summary on failure
                    return {
                        "title": "Unknown RFP",
                        "issuing_agency": None,
                        "submission_deadline": None,
                        "contract_type": None,
                        "estimated_value": None,
                        "key_focus_areas": [],
                        "additional_info": {}
                    }
                time.sleep(2 ** attempt)
    
    def _extract_requirements(self, file_path: str) -> List[Dict[str, Any]]:
        """
        Extract requirements from RFP using GPT-4.
        
        Args:
            file_path: Path to RFP file
            
        Returns:
            List of requirement dictionaries
        """
        # Extract all pages
        pages = extract_pdf_pages(file_path)
        
        # Process in chunks (similar to question extraction)
        all_requirements = []
        req_counter = 1
        
        # Process pages in groups of 3 to manage token limits
        for i in range(0, len(pages), 3):
            page_group = pages[i:i+3]
            chunk_text = "\n\n".join([
                f"=== Page {pno} ===\n{text}"
                for pno, text in page_group
            ])
            
            # Truncate if too long
            max_chars = 10000
            if len(chunk_text) > max_chars:
                chunk_text = chunk_text[:max_chars] + "\n\n[... truncated ...]"
            
            try:
                resp = self.client.chat.completions.create(
                    model=self.model,
                    messages=[
                        {"role": "system", "content": REQUIREMENTS_EXTRACTION_PROMPT},
                        {"role": "user", "content": f"""
DOCUMENT: RFP Document
CHUNK: pages {page_group[0][0]}-{page_group[-1][0]}

TEXT:
{chunk_text}

Return valid JSON with extracted requirements.
"""},
                    ],
                    response_format={"type": "json_object"},
                    temperature=0.2,
                )
                
                content = resp.choices[0].message.content.strip()
                data = json.loads(content)
                
                # Add requirements with sequential IDs
                for req in data.get("requirements", []):
                    req["id"] = f"REQ-{req_counter:03d}"
                    req_counter += 1
                    all_requirements.append(req)
                
                logger.info(f"Extracted {len(data.get('requirements', []))} requirements from pages {page_group[0][0]}-{page_group[-1][0]}")
                
            except Exception as e:
                logger.warning(f"Failed to extract requirements from pages {page_group[0][0]}-{page_group[-1][0]}: {e}")
                continue
        
        logger.info(f"Total requirements extracted: {len(all_requirements)}")
        return all_requirements
    
    def _generate_checklist(self, requirements: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
        """
        Auto-generate checklist from requirements.
        
        Args:
            requirements: List of requirement dictionaries
            
        Returns:
            List of checklist items
        """
        checklist = []
        
        # Group requirements by category
        by_category: Dict[str, List[str]] = {}
        for req in requirements:
            category = req.get("category", "Other")
            req_id = req.get("id", "")
            if category not in by_category:
                by_category[category] = []
            by_category[category].append(req_id)
        
        # Create checklist items by category
        category_tasks = {
            "Technical": "Prepare technical architecture and capabilities documentation",
            "Experience": "Compile past performance references and project descriptions",
            "Certifications": "Gather all required certifications and compliance documentation",
            "Staffing": "Prepare resumes and qualifications for key personnel",
            "Compliance": "Document compliance with all regulatory requirements",
            "Pricing": "Develop pricing model and cost breakdown",
            "Delivery": "Create project timeline and deliverables schedule",
        }
        
        for category, req_ids in by_category.items():
            if category in category_tasks:
                checklist.append({
                    "item": category_tasks[category],
                    "requirement_ids": req_ids,
                    "status": "pending",
                    "priority": "high" if any(
                        req.get("priority") == "mandatory" 
                        for req in requirements 
                        if req.get("id") in req_ids
                    ) else "medium"
                })
        
        # Add general items
        checklist.insert(0, {
            "item": "Review complete RFP document and identify all requirements",
            "requirement_ids": [req.get("id", "") for req in requirements],
            "status": "pending",
            "priority": "high"
        })
        
        checklist.append({
            "item": "Conduct final compliance review before submission",
            "requirement_ids": [req.get("id", "") for req in requirements],
            "status": "pending",
            "priority": "high"
        })
        
        logger.info(f"Generated {len(checklist)} checklist items")
        return checklist

