"""
Eligibility Checker Service - Agent 2.
Uses RAG to retrieve company documents, then batched LLM calls to analyze eligibility.
"""

import json
import logging
import time
from datetime import datetime
from typing import Dict, Any, List, Tuple
from uuid import UUID
from concurrent.futures import ThreadPoolExecutor, as_completed
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from openai import OpenAI
from dotenv import load_dotenv
import os

from app.models.rfp import RFPJob, InterpreterOutput, EligibilityOutput, RFPStatus
from app.models.company import CompanyIndex
from app.services.company_indexer import CompanyIndexer
from pipeline.vectorizer import VectorizationModule
from app.prompts.eligibility_check import BATCH_ELIGIBILITY_CHECK_PROMPT
from app.constants import (
    ELIGIBILITY_BATCH_SIZE,
    ELIGIBILITY_MAX_WORKERS,
    ELIGIBILITY_RAG_TOP_K,
    EligibilityStatus
)

load_dotenv()
logger = logging.getLogger(__name__)


class EligibilityCheckerService:
    """Agent 2: Eligibility Checker - determines if company meets RFP requirements."""
    
    def __init__(self):
        self.api_key = os.getenv("OPENAI_API_KEY")
        if not self.api_key:
            raise ValueError("OPENAI_API_KEY environment variable is not set")
        self.client = OpenAI(api_key=self.api_key)
        self.model = "gpt-4-turbo"
        self.vectorizer = VectorizationModule()
        self.company_indexer = CompanyIndexer()
    
    async def check_eligibility(
        self,
        job_id: UUID,
        company_name: str,
        db: AsyncSession
    ) -> EligibilityOutput:
        """
        Main method for Agent 2: Check company eligibility for RFP.
        
        Process:
        1. Load requirements from Agent 1 output
        2. Load company FAISS index
        3. For each requirement, use RAG to retrieve relevant company evidence
        4. Batch requirements and process in parallel with ThreadPoolExecutor
        5. Single LLM call per batch to analyze all requirements in that batch
        6. Aggregate results and determine GREEN/YELLOW/RED status
        7. Save to database
        
        Args:
            job_id: RFP job ID
            company_name: Name of company to check
            db: Database session
            
        Returns:
            EligibilityOutput with complete analysis
        """
        start_time = time.time()
        
        try:
            # 1. Load RFP job and interpreter output
            result = await db.execute(
                select(RFPJob)
                .where(RFPJob.id == job_id)
            )
            rfp_job = result.scalar_one_or_none()
            
            if not rfp_job:
                raise ValueError(f"RFP job not found: {job_id}")
            
            if not rfp_job.interpreter_output:
                raise ValueError(f"No interpreter output found for job {job_id}. Run Agent 1 first.")
            
            logger.info(f"Checking eligibility for job {job_id}, company: {company_name}")
            
            # Update status
            rfp_job.status = RFPStatus.CHECKING_ELIGIBILITY
            await db.commit()
            
            # 2. Load company index
            company_index_record = await self.company_indexer.get_company_index(company_name, db)
            if not company_index_record:
                raise ValueError(
                    f"Company '{company_name}' not indexed. "
                    f"Please index company documents first using: "
                    f"POST /company/index"
                )
            
            # Load FAISS index
            company_vector_db = self.company_indexer.load_company_faiss_index(
                company_index_record.index_path
            )
            logger.info(f"Loaded company index from: {company_index_record.index_path}")
            
            # 3. Get requirements from interpreter output
            requirements = rfp_job.interpreter_output.requirements_map
            logger.info(f"Found {len(requirements)} requirements to check")
            
            # 4. RAG: Retrieve relevant context for each requirement
            logger.info("Retrieving relevant company evidence using RAG...")
            requirements_with_context = self._retrieve_contexts_for_requirements(
                requirements,
                company_vector_db
            )
            
            # 5. Batch processing with ThreadPoolExecutor
            logger.info(f"Processing in batches of {ELIGIBILITY_BATCH_SIZE} with {ELIGIBILITY_MAX_WORKERS} workers")
            all_results = self._process_requirements_in_batches(requirements_with_context)
            
            # 6. Aggregate and determine overall status
            final_result = self._aggregate_results(all_results, company_name)
            
            # 7. Save to database - check if already exists
            processing_time = time.time() - start_time
            
            # Check if eligibility_output already exists
            existing_result = await db.execute(
                select(EligibilityOutput).where(EligibilityOutput.rfp_job_id == job_id)
            )
            existing_eligibility = existing_result.scalar_one_or_none()
            
            if existing_eligibility:
                # Update existing eligibility output
                logger.info(f"Updating existing eligibility output for job {job_id}")
                existing_eligibility.status = final_result["overall_assessment"]["status"]
                existing_eligibility.gap_analysis = final_result
                existing_eligibility.processing_metadata = {
                    "company_name": company_name,
                    "total_requirements_checked": len(requirements),
                    "processing_time_seconds": round(processing_time, 2),
                    "created_at": datetime.utcnow().isoformat() + "Z"
                }
                eligibility_output = existing_eligibility
            else:
                # Create new eligibility output
                eligibility_output = EligibilityOutput(
                    rfp_job_id=job_id,
                    status=final_result["overall_assessment"]["status"],
                    gap_analysis=final_result,
                    processing_metadata={
                        "company_name": company_name,
                        "total_requirements_checked": len(requirements),
                        "processing_time_seconds": round(processing_time, 2),
                        "created_at": datetime.utcnow().isoformat() + "Z"
                    }
                )
                db.add(eligibility_output)
            
            rfp_job.status = RFPStatus.ELIGIBILITY_CHECKED
            await db.commit()
            await db.refresh(eligibility_output)
            
            logger.info(
                f"✅ Eligibility check complete for job {job_id}: "
                f"Status={final_result['overall_assessment']['status']}, "
                f"Score={final_result['overall_assessment']['eligibility_score']}, "
                f"Time={processing_time:.2f}s"
            )
            
            return eligibility_output
            
        except Exception as e:
            logger.error(f"Error checking eligibility for job {job_id}: {e}", exc_info=True)
            # Rollback the session before attempting any new operations
            await db.rollback()
            
            # Update status to FAILED in a new transaction
            try:
                result = await db.execute(select(RFPJob).where(RFPJob.id == job_id))
                rfp_job = result.scalar_one_or_none()
                if rfp_job:
                    rfp_job.status = RFPStatus.FAILED
                    await db.commit()
            except Exception as status_error:
                logger.error(f"Error updating job status to FAILED: {status_error}", exc_info=True)
                await db.rollback()
            
            raise
    
    def _retrieve_contexts_for_requirements(
        self,
        requirements: List[Dict[str, Any]],
        company_vector_db
    ) -> List[Dict[str, Any]]:
        """
        Use RAG to retrieve relevant company documents for each requirement.
        
        Args:
            requirements: List of requirement dictionaries
            company_vector_db: Loaded FAISS vector database
            
        Returns:
            List of requirements with retrieved contexts
        """
        requirements_with_context = []
        
        for req in requirements:
            req_text = req.get("requirement_text", "")
            
            # Embed the requirement
            req_embedding = self.vectorizer.embed_query(req_text)
            
            # Search company documents for relevant evidence
            results, scores = company_vector_db.similarity_search(
                req_embedding,
                k=ELIGIBILITY_RAG_TOP_K
            )
            
            # Get LangChain documents with metadata
            contexts = company_vector_db.get_langchain_documents(results)
            
            # Format context for LLM
            formatted_context = self._format_contexts(contexts)
            
            requirements_with_context.append({
                "requirement": req,
                "retrieved_evidence": formatted_context,
                "similarity_scores": scores
            })
        
        logger.info(f"Retrieved context for {len(requirements)} requirements")
        return requirements_with_context
    
    def _format_contexts(self, contexts) -> str:
        """Format retrieved contexts for LLM prompt."""
        formatted = []
        for i, doc in enumerate(contexts, 1):
            source = doc.metadata.get("source", "unknown")
            page = doc.metadata.get("page_number")
            header = f"[Evidence {i}] ({source}{f', page {page}' if page else ''})"
            formatted.append(f"{header}\n{doc.page_content.strip()}\n")
        return "\n".join(formatted)
    
    def _process_requirements_in_batches(
        self,
        requirements_with_context: List[Dict[str, Any]]
    ) -> Dict[str, Any]:
        """
        Process requirements in batches using ThreadPoolExecutor.
        
        Each batch makes one LLM call analyzing multiple requirements.
        Batches are processed in parallel.
        
        Args:
            requirements_with_context: Requirements with retrieved evidence
            
        Returns:
            Aggregated results from all batches
        """
        # Split into batches
        batches = []
        for i in range(0, len(requirements_with_context), ELIGIBILITY_BATCH_SIZE):
            batch = requirements_with_context[i:i + ELIGIBILITY_BATCH_SIZE]
            batches.append(batch)
        
        logger.info(f"Processing {len(requirements_with_context)} requirements in {len(batches)} batches")
        
        # Process batches in parallel
        all_requirement_checks = []
        batch_results = [None] * len(batches)
        
        def process_batch(batch_idx: int, batch: List[Dict]) -> Dict:
            """Process one batch of requirements."""
            logger.info(f"Processing batch {batch_idx + 1}/{len(batches)} ({len(batch)} requirements)")
            return self._check_batch_with_llm(batch)
        
        with ThreadPoolExecutor(max_workers=ELIGIBILITY_MAX_WORKERS) as executor:
            futures = {
                executor.submit(process_batch, idx, batch): idx
                for idx, batch in enumerate(batches)
            }
            
            for future in as_completed(futures):
                batch_idx = futures[future]
                try:
                    batch_result = future.result()
                    batch_results[batch_idx] = batch_result
                    logger.info(f"Batch {batch_idx + 1}/{len(batches)} completed")
                except Exception as e:
                    logger.error(f"Batch {batch_idx + 1} failed: {e}")
                    # Create empty result for failed batch
                    batch_results[batch_idx] = {
                        "requirement_checks": [],
                        "error": str(e)
                    }
        
        # Aggregate all batch results
        for batch_result in batch_results:
            if batch_result and "requirement_checks" in batch_result:
                all_requirement_checks.extend(batch_result["requirement_checks"])
        
        # Return combined results (will be aggregated in next step)
        return {"requirement_checks": all_requirement_checks}
    
    def _check_batch_with_llm(self, batch: List[Dict[str, Any]]) -> Dict[str, Any]:
        """
        Make single LLM call to analyze a batch of requirements.
        
        Args:
            batch: List of requirements with their retrieved contexts
            
        Returns:
            Batch analysis result
        """
        # Format requirements with evidence for prompt
        formatted_requirements = []
        for idx, item in enumerate(batch, 1):
            req = item["requirement"]
            evidence = item["retrieved_evidence"]
            
            formatted_requirements.append(f"""
REQUIREMENT {idx}:
ID: {req.get('id', 'N/A')}
Category: {req.get('category', 'N/A')}
Priority: {req.get('priority', 'N/A')}
Text: {req.get('requirement_text', '')}

RETRIEVED COMPANY EVIDENCE:
{evidence if evidence.strip() else '[No relevant evidence found in company documents]'}

---
""")
        
        prompt = BATCH_ELIGIBILITY_CHECK_PROMPT.replace(
            "{requirements_with_evidence}",
            "\n".join(formatted_requirements)
        )
        
        # Make LLM call with retry logic
        for attempt in range(3):
            try:
                resp = self.client.chat.completions.create(
                    model=self.model,
                    messages=[
                        {"role": "user", "content": prompt}
                    ],
                    response_format={"type": "json_object"},
                    temperature=0.2,
                )
                
                content = resp.choices[0].message.content.strip()
                result = json.loads(content)
                
                logger.info(f"Batch analyzed: {len(batch)} requirements")
                return result
                
            except Exception as e:
                logger.warning(f"Batch LLM call attempt {attempt + 1} failed: {e}")
                if attempt == 2:
                    # Return empty result on final failure
                    return {
                        "requirement_checks": [],
                        "overall_assessment": {
                            "status": "RED",
                            "eligibility_score": 0,
                            "go_no_go": "NO_GO",
                            "summary": f"Analysis failed: {str(e)}"
                        },
                        "critical_gaps": [],
                        "addressable_gaps": [],
                        "strengths": [],
                        "recommendations": []
                    }
                time.sleep(2 ** attempt)
    
    def _aggregate_results(
        self,
        batch_results: Dict[str, Any],
        company_name: str
    ) -> Dict[str, Any]:
        """
        Aggregate results from all batches into final assessment.
        
        Args:
            batch_results: Combined results from all batches
            company_name: Company name being checked
            
        Returns:
            Final aggregated eligibility assessment
        """
        requirement_checks = batch_results.get("requirement_checks", [])
        
        if not requirement_checks:
            return {
                "company_name": company_name,
                "requirement_checks": [],
                "overall_assessment": {
                    "status": "RED",
                    "eligibility_score": 0,
                    "go_no_go": "NO_GO",
                    "summary": "No requirements could be analyzed"
                },
                "critical_gaps": [],
                "addressable_gaps": [],
                "strengths": [],
                "recommendations": ["Unable to perform eligibility check"]
            }
        
        # Calculate overall status based on results
        mandatory_not_met = []
        important_not_met = []
        strengths = []
        total_score = 0
        
        for check in requirement_checks:
            status = check.get("status", "NOT_MET")
            priority = (check.get("priority") or "").lower()
            confidence = check.get("confidence", 0)
            
            # Track mandatory failures
            if priority == "mandatory" and status == "NOT_MET":
                mandatory_not_met.append(check)
            
            # Track important failures
            if priority == "important" and status == "NOT_MET":
                important_not_met.append(check)
            
            # Track strengths
            if status == "MET" and confidence >= 90:
                strengths.append(check.get("requirement_text", ""))
            
            # Calculate score contribution
            if status == "MET":
                total_score += confidence
            elif status == "PARTIAL":
                total_score += confidence * 0.5
            # NOT_MET contributes 0
        
        # Calculate average eligibility score
        eligibility_score = round(total_score / len(requirement_checks), 2) if requirement_checks else 0
        
        # Determine overall status using enum
        if mandatory_not_met:
            overall_status = EligibilityStatus.RED.value
            go_no_go = "NO_GO"
        elif important_not_met or eligibility_score < 70:
            overall_status = EligibilityStatus.YELLOW.value
            go_no_go = "CONDITIONAL"
        else:
            overall_status = EligibilityStatus.GREEN.value
            go_no_go = "GO"
        
        # Categorize gaps
        critical_gaps = []
        addressable_gaps = []
        
        for check in requirement_checks:
            if check.get("status") in ["NOT_MET", "PARTIAL"] and check.get("gap"):
                gap = {
                    "requirement_id": check.get("requirement_id"),
                    "requirement_text": check.get("requirement_text"),
                    "severity": "CRITICAL" if check.get("priority") == "mandatory" else "MEDIUM",
                    "gap_description": check.get("gap"),
                    "recommendation": self._generate_gap_recommendation(check)
                }
                
                if check.get("priority") == "mandatory":
                    critical_gaps.append(gap)
                else:
                    addressable_gaps.append(gap)
        
        # Generate recommendations
        recommendations = self._generate_recommendations(
            overall_status,
            critical_gaps,
            addressable_gaps,
            strengths
        )
        
        return {
            "company_name": company_name,
            "requirement_checks": requirement_checks,
            "overall_assessment": {
                "status": overall_status,
                "eligibility_score": eligibility_score,
                "go_no_go": go_no_go,
                "summary": self._generate_summary(overall_status, eligibility_score, len(requirement_checks))
            },
            "critical_gaps": critical_gaps,
            "addressable_gaps": addressable_gaps,
            "strengths": strengths[:5],  # Top 5 strengths
            "recommendations": recommendations
        }
    
    def _generate_gap_recommendation(self, check: Dict[str, Any]) -> str:
        """Generate recommendation for addressing a gap."""
        priority = check.get("priority", "").lower()
        category = check.get("category", "").lower()
        
        if "certification" in category or "compliance" in category:
            return "Obtain required certification or form partnership with certified firm"
        elif "experience" in category or "performance" in category:
            return "Partner with firm having required experience or highlight additional relevant projects"
        elif "technical" in category:
            return "Acquire technology/expertise through hiring or partnership"
        elif "staffing" in category:
            return "Plan hiring or subcontracting to meet staffing requirements"
        else:
            return "Address through teaming arrangement or capability development"
    
    def _generate_recommendations(
        self,
        status: str,
        critical_gaps: List[Dict],
        addressable_gaps: List[Dict],
        strengths: List[str]
    ) -> List[str]:
        """Generate strategic recommendations."""
        recommendations = []
        
        if status == EligibilityStatus.RED.value:
            recommendations.append("❌ NOT RECOMMENDED: Critical mandatory requirements not met")
            recommendations.append("Consider passing on this opportunity")
            for gap in critical_gaps[:3]:  # Top 3 critical gaps
                recommendations.append(f"Critical gap: {gap['gap_description']}")
        
        elif status == "YELLOW":
            recommendations.append("⚠️ CONDITIONAL: Pursue with caution")
            recommendations.append("Address gaps before bidding or through teaming")
            for gap in addressable_gaps[:3]:
                recommendations.append(f"Address: {gap['gap_description']}")
        
        else:  # GREEN
            recommendations.append("✅ RECOMMENDED: Strong position to bid")
            recommendations.append("Company meets all mandatory and most important requirements")
            if strengths:
                recommendations.append(f"Leverage strengths: {', '.join(strengths[:2])}")
        
        return recommendations
    
    def _generate_summary(self, status: str, score: float, total_reqs: int) -> str:
        """Generate brief summary of eligibility check."""
        if status == EligibilityStatus.RED.value:
            return f"Company does not meet mandatory requirements. Eligibility score: {score}/100 across {total_reqs} requirements."
        elif status == EligibilityStatus.YELLOW.value:
            return f"Company meets mandatory requirements but has addressable gaps. Eligibility score: {score}/100 across {total_reqs} requirements."
        else:  # GREEN
            return f"Company is well-positioned to bid. Eligibility score: {score}/100 across {total_reqs} requirements."

