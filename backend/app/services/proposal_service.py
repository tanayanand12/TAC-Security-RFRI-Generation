"""
Proposal Creator Service - Agent 3.
Generates comprehensive proposals using RAG with parallel answer generation.

PATCHED: Added multi-index RAG support to query both proposal_index AND company_index
"""

import asyncio
import json
import logging
import time
from datetime import datetime
from typing import Dict, Any, List, Optional
from uuid import UUID
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from sqlalchemy.orm import selectinload
from openai import AsyncOpenAI
from dotenv import load_dotenv
import os
from pathlib import Path
import numpy as np
import faiss

from app.models.rfp import RFPJob, ProposalOutput, RFPStatus
from pipeline.faiss_db_manager import FaissVectorDB
from pipeline.vectorizer import VectorizationModule
from app.prompts.proposal_answer import PROPOSAL_ANSWER_PROMPT
from app.prompts.proposal_sections import (
    COVER_NOTE_PROMPT,
    APPROACH_METHODOLOGY_PROMPT,
    TEAM_SECTION_PROMPT,
    PAST_EXPERIENCE_PROMPT,
    TIMELINE_PROMPT,
    COST_SECTION_PROMPT,
    CRITERIA_RESPONSE_PROMPT
)
from app.constants import (
    PROPOSAL_MAX_CONCURRENT_CALLS,
    PROPOSAL_RAG_TOP_K,
    PROPOSAL_INDEX_PATH,
    COMPANY_NAME
)

load_dotenv()
logger = logging.getLogger(__name__)

ANSWERS_CACHE_DIR = Path("cache/proposal_answers")
ANSWERS_CACHE_DIR.mkdir(parents=True, exist_ok=True)


# =============================================================================
# NEW: Multi-Index Retriever for combined proposal + company search
# =============================================================================

class MultiIndexRetriever:
    """Retriever that searches multiple FAISS indexes and merges results."""
    
    def __init__(self):
        self.indexes: Dict[str, Dict[str, Any]] = {}
        self.is_ready = False
    
    def load_indexes(self, primary_index: str, company_index: Optional[str] = None) -> bool:
        """Load primary (proposal) and company indexes."""
        try:
            if not self._load_single_index("primary", primary_index):
                logger.error(f"Failed to load primary index: {primary_index}")
                return False
            
            if company_index and os.path.exists(f"{company_index}.index"):
                if self._load_single_index("company", company_index):
                    logger.info(f"✅ Loaded company index: {company_index}")
                else:
                    logger.warning(f"⚠️ Company index failed to load: {company_index}")
            else:
                logger.info(f"ℹ️ No company index found at: {company_index}")
            
            self.is_ready = len(self.indexes) > 0
            logger.info(f"MultiIndexRetriever ready with indexes: {list(self.indexes.keys())}")
            return self.is_ready
        except Exception as e:
            logger.error(f"Error loading indexes: {e}")
            return False
    
    def _load_single_index(self, name: str, path: str) -> bool:
        try:
            idx_path = f"{path}.index"
            meta_path = f"{path}.meta.json"
            if not os.path.exists(idx_path):
                return False
            index = faiss.read_index(idx_path)
            documents = []
            if os.path.exists(meta_path):
                with open(meta_path, "r", encoding="utf-8") as f:
                    documents = json.load(f)
            self.indexes[name] = {"index": index, "documents": documents, "path": path}
            logger.info(f"Loaded '{name}' index with {len(documents)} docs from {path}")
            return True
        except Exception as e:
            logger.error(f"Error loading index {name}: {e}")
            return False
    
    def similarity_search(self, query_embedding, k: int = 5, company_weight: float = 1.5) -> tuple:
        """Search all indexes and merge results with company boost."""
        if not self.is_ready:
            logger.warning("MultiIndexRetriever not ready - returning empty results")
            return [], []
        
        if query_embedding is None:
            logger.warning("Query embedding is None - returning empty results")
            return [], []
        
        try:
            all_results = []
            q = np.array([query_embedding], dtype=np.float32)
            faiss.normalize_L2(q)
            
            for idx_name, idx_data in self.indexes.items():
                index = idx_data["index"]
                documents = idx_data["documents"]
                search_k = min(k * 2, index.ntotal)
                if search_k == 0:
                    logger.debug(f"Index '{idx_name}' is empty, skipping")
                    continue
                    
                scores, idxs = index.search(q, search_k)
                logger.debug(f"Searched '{idx_name}': found {len([i for i in idxs[0] if i >= 0])} results")
                
                for i, idx in enumerate(idxs[0]):
                    if idx < 0 or idx >= len(documents):
                        continue
                    doc = dict(documents[idx])
                    score = float(scores[0][i])
                    if idx_name == "company":
                        score *= company_weight
                    doc["_retrieval_source"] = idx_name
                    doc["_score"] = score
                    all_results.append((doc, score))
            
            if not all_results:
                logger.warning("No results found from any index")
                return [], []
            
            all_results.sort(key=lambda x: x[1], reverse=True)
            final = all_results[:k]
            
            sources = {}
            for doc, _ in final:
                src = doc.get("_retrieval_source", "unknown")
                sources[src] = sources.get(src, 0) + 1
            
            logger.info(f"🔍 RAG retrieval: {len(final)} docs from {sources}")
            
            return [r[0] for r in final], [r[1] for r in final]
            
        except Exception as e:
            logger.error(f"Error in similarity_search: {e}", exc_info=True)
            return [], []
    
    def get_langchain_documents(self, docs):
        from langchain_core.documents import Document
        return [Document(page_content=d.get("text", ""), metadata={k: v for k, v in d.items() if k != "text"}) for d in docs]


def get_company_index_path(company_name: str) -> Optional[str]:
    if not company_name:
        return None
    slug = company_name.lower().strip().replace(" ", "_")
    slug = "".join(c if c.isalnum() or c == "_" else "" for c in slug)
    return f"indexes/company_{slug}_index"


# =============================================================================
# ProposalCreatorService with Multi-Index RAG
# =============================================================================

class ProposalCreatorService:
    """Agent 3: Proposal Creator - generates proposals using multi-index RAG."""
    
    def __init__(self):
        self.api_key = os.getenv("OPENAI_API_KEY")
        if not self.api_key:
            raise ValueError("OPENAI_API_KEY environment variable is not set")
        self.async_client = AsyncOpenAI(api_key=self.api_key)
        self.model = "gpt-4-turbo"
        self.vectorizer = VectorizationModule()
        self.faiss_db = FaissVectorDB()
        self.retriever = MultiIndexRetriever()  # NEW
    
    async def generate_proposal(self, job_id: UUID, db: AsyncSession, include_eligibility: bool = True) -> ProposalOutput:
        start_time = time.time()
        
        try:
            async def _set_progress(percent: int, text: str):
                try:
                    po_res = await db.execute(select(ProposalOutput).where(ProposalOutput.rfp_job_id == job_id))
                    po = po_res.scalar_one_or_none()
                    if po:
                        existing = po.processing_metadata or {}
                        seq = int(existing.get("progress_seq", 0))
                        po.processing_metadata = {**existing, "progress_percent": percent, "progress_text": text, "progress_seq": seq + 1}
                        po.generation_status = "IN_PROGRESS"
                        await db.commit()
                except Exception:
                    await db.rollback()

            result = await db.execute(
                select(RFPJob).options(selectinload(RFPJob.interpreter_output)).options(selectinload(RFPJob.eligibility_output)).where(RFPJob.id == job_id)
            )
            rfp_job = result.scalar_one_or_none()
            if not rfp_job:
                raise ValueError(f"RFP job not found: {job_id}")
            if not rfp_job.interpreter_output:
                raise ValueError(f"No interpreter output. Run Agent 1 first.")
            
            logger.info(f"Generating proposal for job {job_id}")
            rfp_job.status = RFPStatus.CREATING_PROPOSAL
            await db.commit()

            existing_po_result = await db.execute(select(ProposalOutput).where(ProposalOutput.rfp_job_id == job_id))
            existing_po = existing_po_result.scalar_one_or_none()
            started_at = datetime.utcnow().isoformat() + "Z"
            if existing_po:
                existing_po.generation_status = "IN_PROGRESS"
                existing_meta = existing_po.processing_metadata or {}
                existing_meta["started_at"] = started_at
                existing_po.processing_metadata = existing_meta
            else:
                db.add(ProposalOutput(rfp_job_id=job_id, sections={}, generation_status="IN_PROGRESS", processing_metadata={"started_at": started_at}))
            await db.commit()
            await _set_progress(10, "Loading knowledge indexes")
            
            # =========== CHANGED: Load BOTH indexes ===========
            company_index_path = get_company_index_path(COMPANY_NAME)
            logger.info(f"Loading indexes - Primary: {PROPOSAL_INDEX_PATH}, Company: {company_index_path}")
            
            if not self.retriever.load_indexes(primary_index=PROPOSAL_INDEX_PATH, company_index=company_index_path):
                raise ValueError(f"Failed to load FAISS indexes")
            
            indexes_info = {name: len(idx["documents"]) for name, idx in self.retriever.indexes.items()}
            logger.info(f"✅ Loaded {len(self.retriever.indexes)} indexes, {sum(indexes_info.values())} total docs: {indexes_info}")
            
            await _set_progress(15, "Preparing questions")
            
            interpreter_output = rfp_job.interpreter_output
            questions = interpreter_output.questions
            requirements = interpreter_output.requirements_map
            rfp_summary = interpreter_output.rfp_summary
            
            await _set_progress(25, "Generating answers (multi-index RAG)")
            
            cache_file = ANSWERS_CACHE_DIR / f"{job_id}_answers.json"
            if cache_file.exists():
                with open(cache_file, 'r', encoding='utf-8') as f:
                    answers = json.load(f)
                logger.info(f"✅ Loaded {len(answers)} cached answers")
            else:
                answers = await self._generate_answers_parallel(questions)
                with open(cache_file, 'w', encoding='utf-8') as f:
                    json.dump(answers, f, indent=2, ensure_ascii=False)
                logger.info(f"💾 Cached {len(answers)} answers")
            
            await _set_progress(70, "Building sections")
            sections = await self._generate_all_sections(answers, requirements, rfp_summary, rfp_job.eligibility_output if include_eligibility else None)
            await _set_progress(85, "Saving output")
            
            processing_time = time.time() - start_time
            existing_result = await db.execute(select(ProposalOutput).where(ProposalOutput.rfp_job_id == job_id))
            existing_proposal = existing_result.scalar_one_or_none()
            
            metadata = {
                "total_questions": len(questions), "total_answers": len(answers),
                "processing_time_seconds": round(processing_time, 2),
                "created_at": datetime.utcnow().isoformat() + "Z",
                "progress_percent": 90, "progress_text": "Generating PDF",
                "indexes_used": indexes_info, "company_name": COMPANY_NAME
            }
            
            if existing_proposal:
                existing_proposal.sections = sections
                existing_proposal.generation_status = "COMPLETED"
                existing_proposal.processing_metadata = metadata
                proposal_output = existing_proposal
            else:
                proposal_output = ProposalOutput(rfp_job_id=job_id, sections=sections, generation_status="COMPLETED", processing_metadata=metadata)
                db.add(proposal_output)
            
            rfp_job.status = RFPStatus.PROPOSAL_CREATED
            await db.commit()
            await db.refresh(proposal_output)
            
            logger.info(f"✅ Proposal complete for {job_id}: {len(answers)} answers in {processing_time:.2f}s using {indexes_info}")
            return proposal_output
            
        except Exception as e:
            logger.error(f"Error generating proposal for {job_id}: {e}", exc_info=True)
            await db.rollback()
            try:
                result = await db.execute(select(RFPJob).where(RFPJob.id == job_id))
                rfp_job = result.scalar_one_or_none()
                if rfp_job:
                    rfp_job.status = RFPStatus.FAILED
                    await db.commit()
                po_result = await db.execute(select(ProposalOutput).where(ProposalOutput.rfp_job_id == job_id))
                po = po_result.scalar_one_or_none()
                if po:
                    po.generation_status = "FAILED"
                    meta = po.processing_metadata or {}
                    meta["error"] = str(e)
                    po.processing_metadata = meta
                    await db.commit()
            except Exception:
                await db.rollback()
            raise
    
    async def _generate_answers_parallel(self, questions: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
        semaphore = asyncio.Semaphore(PROPOSAL_MAX_CONCURRENT_CALLS)
        
        async def generate_single_answer(question: Dict[str, Any]) -> Dict[str, Any]:
            async with semaphore:
                question_text = question.get("question_text", "")
                question_id = question.get("question_id", "")
                
                try:
                    # Step 1: Embed query
                    try:
                        q_embedding = self.vectorizer.embed_query(question_text)
                    except Exception as embed_err:
                        logger.error(f"Embedding failed for question {question_id}: {embed_err}")
                        return {
                            "question_id": question_id,
                            "question_text": question_text,
                            "answer": f"[Embedding error: {embed_err}]",
                            "citations": [],
                            "confidence_score": 0.0,
                            "source_distribution": {},
                            "error": str(embed_err)
                        }
                    
                    # Step 2: Retrieve from indexes
                    results, scores = self.retriever.similarity_search(
                        q_embedding, 
                        k=PROPOSAL_RAG_TOP_K, 
                        company_weight=1.5
                    )
                    
                    if not results:
                        logger.warning(f"No retrieval results for question {question_id}")
                        return {
                            "question_id": question_id,
                            "question_text": question_text,
                            "answer": "[No relevant context found in knowledge base]",
                            "citations": [],
                            "confidence_score": 0.0,
                            "source_distribution": {}
                        }
                    
                    # Step 3: Convert to LangChain docs and track sources
                    contexts = self.retriever.get_langchain_documents(results)
                    
                    citations = []
                    source_dist = {}
                    for i, doc in enumerate(contexts):
                        idx_src = doc.metadata.get("_retrieval_source", "unknown")
                        citations.append({
                            "id": f"[{i+1}]",
                            "source": doc.metadata.get("source", "unknown"),
                            "page": doc.metadata.get("page_number"),
                            "index": idx_src
                        })
                        source_dist[idx_src] = source_dist.get(idx_src, 0) + 1
                    
                    # Step 4: Format context and call LLM
                    formatted_context = self._format_contexts(contexts)
                    
                    try:
                        answer_text = await self._call_llm_for_answer(question_text, formatted_context)
                    except Exception as llm_err:
                        logger.error(f"LLM call failed for question {question_id}: {llm_err}")
                        # Still return sources even if LLM fails
                        return {
                            "question_id": question_id,
                            "question_text": question_text,
                            "answer": f"[LLM error - context was retrieved successfully: {llm_err}]",
                            "citations": citations,
                            "confidence_score": float(sum(scores) / len(scores)) if scores else 0.0,
                            "source_distribution": source_dist,
                            "error": str(llm_err)
                        }
                    
                    logger.info(f"✓ Q{question_id}: {question_text[:50]}... | Sources: {source_dist}")
                    
                    return {
                        "question_id": question_id,
                        "question_text": question_text,
                        "answer": answer_text,
                        "citations": citations,
                        "confidence_score": float(sum(scores) / len(scores)) if scores else 0.0,
                        "source_distribution": source_dist
                    }
                    
                except Exception as e:
                    logger.error(f"Unexpected error for question {question_id}: {e}", exc_info=True)
                    return {
                        "question_id": question_id,
                        "question_text": question_text,
                        "answer": f"[Error: {e}]",
                        "citations": [],
                        "confidence_score": 0.0,
                        "source_distribution": {},
                        "error": str(e)
                    }
        
        tasks = [generate_single_answer(q) for q in questions]
        answers = await asyncio.gather(*tasks)
        
        # Aggregate source distribution and count errors
        total_sources = {}
        error_count = 0
        success_count = 0
        
        for ans in answers:
            if ans.get("error"):
                error_count += 1
            else:
                success_count += 1
            for src, count in ans.get("source_distribution", {}).items():
                total_sources[src] = total_sources.get(src, 0) + count
        
        logger.info(
            f"📊 Answer generation: {success_count}/{len(answers)} successful, "
            f"{error_count} errors. Sources: {total_sources if total_sources else 'none (check embedding/retrieval)'}"
        )
        return answers
    
    def _format_contexts(self, contexts) -> str:
        formatted = []
        for i, doc in enumerate(contexts, 1):
            source = doc.metadata.get("source", "unknown")
            page = doc.metadata.get("page_number")
            idx_src = doc.metadata.get("_retrieval_source", "")
            tag = f" [{idx_src}]" if idx_src else ""
            header = f"[{i}] ({source}{f', page {page}' if page else ''}{tag})"
            formatted.append(f"{header}\n{doc.page_content.strip()}\n")
        return "\n\n".join(formatted)
    
    async def _call_llm_for_answer(self, question: str, context: str) -> str:
        prompt = PROPOSAL_ANSWER_PROMPT.format(question=question, context=context)
        
        max_retries = 3
        for attempt in range(max_retries):
            try:
                response = await asyncio.wait_for(
                    self.async_client.chat.completions.create(
                        model=self.model,
                        messages=[{"role": "user", "content": prompt}],
                        temperature=0.3,
                        max_tokens=1000,
                        timeout=60.0  # 60 second timeout
                    ),
                    timeout=90.0  # Overall timeout including network
                )
                return response.choices[0].message.content.strip()
            except asyncio.TimeoutError:
                logger.warning(f"LLM call timeout (attempt {attempt + 1}/{max_retries})")
                if attempt == max_retries - 1:
                    raise
                await asyncio.sleep(2 ** attempt)  # Exponential backoff
            except Exception as e:
                if "Connection" in str(e) or "timeout" in str(e).lower():
                    logger.warning(f"LLM connection error (attempt {attempt + 1}/{max_retries}): {e}")
                    if attempt == max_retries - 1:
                        raise
                    await asyncio.sleep(2 ** attempt)
                else:
                    raise
        
        raise Exception("LLM call failed after all retries")
    
    async def _generate_all_sections(self, answers, requirements, rfp_summary, eligibility_output):
        categorized = await self._categorize_answers(answers)
        return {
            "cover_note": await self._generate_cover_note(rfp_summary, answers, eligibility_output),
            "table_of_contents": None,
            "approach_methodology": await self._generate_approach_methodology(categorized.get("technical", [])),
            "team": await self._generate_team_section(categorized.get("team", [])),
            "past_experience": await self._generate_past_experience(categorized.get("experience", [])),
            "timeline": await self._generate_timeline(categorized.get("timeline", []), requirements),
            "criteria_response": await self._generate_criteria_response(requirements, answers, eligibility_output),
            "cost": await self._generate_cost_section(categorized.get("pricing", [])),
            "testimonials": [], "references": [],
            "financial_sustainability": await self._generate_financial_section(categorized.get("financial", [])),
            "insurance": await self._generate_insurance_section(categorized.get("insurance", [])),
            "additional_requirements": await self._generate_additional_section(categorized.get("other", []))
        }
    
    async def _categorize_answers(self, answers):
        categories = {"technical": [], "team": [], "experience": [], "timeline": [], "pricing": [], "financial": [], "insurance": [], "other": []}
        if not answers:
            return categories
        questions_list = "\n".join([f"{i+1}. {a.get('question_text', '')}" for i, a in enumerate(answers)])
        prompt = f"""Categorize questions: technical, team, experience, timeline, pricing, financial, insurance, other.
Questions:
{questions_list}
Return JSON: {{"1": "technical", ...}}"""
        try:
            response = await self.async_client.chat.completions.create(model=self.model, messages=[{"role": "user", "content": prompt}], response_format={"type": "json_object"}, temperature=0.1, max_tokens=2000)
            categorization = json.loads(response.choices[0].message.content)
            for i, answer in enumerate(answers):
                cat = categorization.get(str(i+1), "other")
                categories.get(cat, categories["other"]).append(answer)
        except Exception as e:
            logger.error(f"Categorization error: {e}")
            categories["other"] = answers
        return categories
    
    async def _generate_cover_note(self, rfp_summary, answers, eligibility_output):
        key_highlights = [a.get("answer", "").split(".")[0] + "." for a in answers[:5] if a.get("confidence_score", 0) > 0.7 and len(a.get("answer", "").split(".")[0]) < 200]
        if eligibility_output:
            key_highlights.extend((eligibility_output.gap_analysis or {}).get("strengths", [])[:3])
        prompt = COVER_NOTE_PROMPT.format(company_name=COMPANY_NAME, agency=rfp_summary.get("issuing_agency", "Agency"), rfp_title=rfp_summary.get("title", "RFP"), date=datetime.now().strftime("%B %d, %Y"), key_highlights="\n".join(f"- {h}" for h in key_highlights), eligibility_status=eligibility_output.status if eligibility_output else "N/A")
        try:
            response = await self.async_client.chat.completions.create(model=self.model, messages=[{"role": "user", "content": prompt}], temperature=0.4, max_tokens=1500)
            content = response.choices[0].message.content.strip()
            if not content.endswith(('.', '!', '?')) and len(content) > 100:
                content += "\n\nThank you for considering our proposal."
            return {"content": content, "key_highlights": key_highlights}
        except Exception as e:
            return {"content": "Cover note pending.", "key_highlights": key_highlights}
    
    async def _generate_approach_methodology(self, technical_answers):
        if not technical_answers:
            return {"overview": "Technical approach to be detailed.", "methodology": "", "key_phases": [], "tools_technologies": [], "risk_mitigation": None}
        compiled = "\n\n".join([f"Q: {a.get('question_text', '')}\nA: {a.get('answer', '')}" for a in technical_answers])
        prompt = APPROACH_METHODOLOGY_PROMPT.format(technical_requirements="[From RFP]", technical_answers=compiled)
        try:
            response = await self.async_client.chat.completions.create(model=self.model, messages=[{"role": "user", "content": prompt}], temperature=0.3, max_tokens=1500)
            content = response.choices[0].message.content.strip()
            return {"overview": content, "methodology": content, "key_phases": [], "tools_technologies": [], "risk_mitigation": None}
        except Exception:
            return {"overview": "Technical approach pending.", "methodology": "", "key_phases": [], "tools_technologies": [], "risk_mitigation": None}
    
    async def _generate_team_section(self, team_answers):
        if not team_answers:
            return {"overview": "Team information to be provided based on RFP requirements.", "key_personnel": [], "team_structure": None}
        compiled = "\n\n".join([f"**Q: {a.get('question_text', '')}**\n\n{a.get('answer', '')}" for a in team_answers])
        prompt = TEAM_SECTION_PROMPT.format(team_answers=compiled, staffing_requirements="As specified")
        try:
            response = await self.async_client.chat.completions.create(model=self.model, messages=[{"role": "user", "content": prompt}], temperature=0.3, max_tokens=1500)
            return {"overview": response.choices[0].message.content.strip(), "key_personnel": [], "team_structure": None}
        except Exception:
            return {"overview": compiled, "key_personnel": [], "team_structure": None}
    
    async def _generate_past_experience(self, experience_answers):
        if not experience_answers:
            return {"overview": "Past performance information to be provided.", "projects": []}
        compiled = "\n\n".join([f"**Q: {a.get('question_text', '')}**\n\n{a.get('answer', '')}" for a in experience_answers])
        prompt = PAST_EXPERIENCE_PROMPT.format(experience_answers=compiled, experience_requirements="As specified")
        try:
            response = await self.async_client.chat.completions.create(model=self.model, messages=[{"role": "user", "content": prompt}], temperature=0.3, max_tokens=2000)
            return {"overview": response.choices[0].message.content.strip(), "projects": []}
        except Exception:
            return {"overview": compiled, "projects": []}
    
    async def _generate_timeline(self, timeline_answers, requirements):
        compiled = "\n\n".join([f"**Q: {a.get('question_text', '')}**\n\n{a.get('answer', '')}" for a in timeline_answers]) if timeline_answers else "No timeline questions."
        prompt = TIMELINE_PROMPT.format(timeline_requirements="As specified", approach_summary=compiled)
        try:
            response = await self.async_client.chat.completions.create(model=self.model, messages=[{"role": "user", "content": prompt}], temperature=0.3, max_tokens=1500)
            return {"overview": response.choices[0].message.content.strip(), "phases": [], "total_duration": "As specified"}
        except Exception:
            return {"overview": compiled or "Timeline TBD.", "phases": [], "total_duration": "TBD"}
    
    async def _generate_cost_section(self, pricing_answers):
        if not pricing_answers:
            return {"total_cost": "TBD", "pricing_model": "As specified", "line_items": [], "assumptions": []}
        compiled = "\n\n".join([f"**Q: {a.get('question_text', '')}**\n\n{a.get('answer', '')}" for a in pricing_answers])
        prompt = COST_SECTION_PROMPT.format(pricing_requirements="As specified", pricing_answers=compiled)
        try:
            response = await self.async_client.chat.completions.create(model=self.model, messages=[{"role": "user", "content": prompt}], temperature=0.3, max_tokens=1500)
            return {"total_cost": "See breakdown", "pricing_model": "As detailed", "line_items": [], "assumptions": [], "content": response.choices[0].message.content.strip()}
        except Exception:
            return {"total_cost": "TBD", "pricing_model": "TBD", "line_items": [], "assumptions": [], "content": compiled}
    
    async def _generate_criteria_response(self, requirements, answers, eligibility_output=None):
        if not requirements or not answers:
            return []
        eligibility_map = {}
        if eligibility_output:
            for check in (eligibility_output.gap_analysis or {}).get("requirement_checks", []):
                req_id = check.get("requirement_id", "")
                if req_id:
                    eligibility_map[req_id] = {"status": check.get("status", ""), "evidence": check.get("evidence", "")}
        req_list = "\n".join([f"{req.get('id', '')}: {req.get('requirement_text', '')}" for req in requirements])
        answer_list = "\n".join([f"Q{i+1}: {a.get('question_text', '')}\nA{i+1}: {a.get('answer', '')[:300]}..." for i, a in enumerate(answers)])
        eligibility_context = "\n\nELIGIBILITY:\n" + "\n".join([f"{k}: {v['status']}" for k, v in eligibility_map.items()]) if eligibility_map else ""
        prompt = f"""Create criteria response. Be accurate about compliance.
REQUIREMENTS:
{req_list}
ANSWERS:
{answer_list}{eligibility_context}
Return JSON: {{"criteria": [{{"requirement_id": "...", "requirement_text": "...", "response": "...", "status": "MET|PARTIAL|NOT_MET"}}]}}"""
        try:
            response = await self.async_client.chat.completions.create(model=self.model, messages=[{"role": "user", "content": prompt}], response_format={"type": "json_object"}, temperature=0.2, max_tokens=4000)
            criteria = json.loads(response.choices[0].message.content).get("criteria", [])
            for item in criteria:
                req_id = item.get("requirement_id", "")
                if req_id in eligibility_map and eligibility_map[req_id]["status"] in ["NOT_MET", "PARTIAL", "MET"]:
                    item["status"] = eligibility_map[req_id]["status"]
            return criteria
        except Exception as e:
            logger.error(f"Criteria error: {e}")
            return [{"requirement_id": req.get("id", ""), "requirement_text": req.get("requirement_text", ""), "response": "See sections.", "status": "MET"} for req in requirements]
    
    async def _generate_financial_section(self, financial_answers):
        if not financial_answers:
            return "Financial information to be provided as required by RFP."
        return "\n\n".join([f"**{a.get('question_text', '')}**\n\n{a.get('answer', '')}" for a in financial_answers])
    
    async def _generate_insurance_section(self, insurance_answers):
        if not insurance_answers:
            return "Insurance information to be provided as required by RFP."
        return "\n\n".join([f"**{a.get('question_text', '')}**\n\n{a.get('answer', '')}" for a in insurance_answers])
    
    async def _generate_additional_section(self, other_answers):
        if not other_answers:
            return None
        compiled = "\n\n".join([f"**Q: {a.get('question_text', '')}**\n\nA: {a.get('answer', '')}" for a in other_answers])
        prompt = f"""Create "Additional Requirements" section in Markdown:
{compiled}
Use proper formatting. Write complete responses."""
        try:
            response = await self.async_client.chat.completions.create(model=self.model, messages=[{"role": "user", "content": prompt}], temperature=0.3, max_tokens=2500)
            content = response.choices[0].message.content.strip()
            if not content.endswith(('.', '!', '?', ':')):
                content += "\n\n## Conclusion\n\nBased on our extensive experience."
            return content
        except Exception:
            return compiled

# """
# Proposal Creator Service - Agent 3.
# Generates comprehensive proposals using RAG with parallel answer generation.
# """

# import asyncio
# import json
# import logging
# import time
# from datetime import datetime
# from typing import Dict, Any, List, Optional
# from uuid import UUID
# from sqlalchemy.ext.asyncio import AsyncSession
# from sqlalchemy import select
# from sqlalchemy.orm import selectinload
# from openai import AsyncOpenAI
# from dotenv import load_dotenv
# import os
# from pathlib import Path

# from app.models.rfp import RFPJob, ProposalOutput, RFPStatus
# from pipeline.faiss_db_manager import FaissVectorDB
# from pipeline.vectorizer import VectorizationModule
# from app.prompts.proposal_answer import PROPOSAL_ANSWER_PROMPT
# from app.prompts.proposal_sections import (
#     COVER_NOTE_PROMPT,
#     APPROACH_METHODOLOGY_PROMPT,
#     TEAM_SECTION_PROMPT,
#     PAST_EXPERIENCE_PROMPT,
#     TIMELINE_PROMPT,
#     COST_SECTION_PROMPT,
#     CRITERIA_RESPONSE_PROMPT
# )
# from app.constants import (
#     PROPOSAL_MAX_CONCURRENT_CALLS,
#     PROPOSAL_RAG_TOP_K,
#     PROPOSAL_INDEX_PATH
# )

# load_dotenv()
# logger = logging.getLogger(__name__)

# # Cache directory for answers
# ANSWERS_CACHE_DIR = Path("cache/proposal_answers")
# ANSWERS_CACHE_DIR.mkdir(parents=True, exist_ok=True)


# class ProposalCreatorService:
#     """Agent 3: Proposal Creator - generates comprehensive proposals using RAG."""
    
#     def __init__(self):
#         self.api_key = os.getenv("OPENAI_API_KEY")
#         if not self.api_key:
#             raise ValueError("OPENAI_API_KEY environment variable is not set")
#         self.async_client = AsyncOpenAI(api_key=self.api_key)
#         self.model = "gpt-4-turbo"
#         self.vectorizer = VectorizationModule()
#         self.faiss_db = FaissVectorDB()
    
#     async def generate_proposal(
#         self,
#         job_id: UUID,
#         db: AsyncSession,
#         include_eligibility: bool = True
#     ) -> ProposalOutput:
#         """
#         Main method for Agent 3: Generate complete proposal.
        
#         Process:
#         1. Load questions from Agent 1
#         2. Load historical proposal FAISS index
#         3. Generate answers using parallel RAG
#         4. Generate all 13 proposal sections
#         5. Save to database
#         6. Generate PDF document
        
#         Args:
#             job_id: RFP job ID
#             db: Database session
#             include_eligibility: Include insights from Agent 2
            
#         Returns:
#             ProposalOutput with complete proposal
#         """
#         start_time = time.time()
        
#         try:
#             # Small helper to update coarse progress and text
#             async def _set_progress(percent: int, text: str):
#                 try:
#                     po_res = await db.execute(select(ProposalOutput).where(ProposalOutput.rfp_job_id == job_id))
#                     po = po_res.scalar_one_or_none()
#                     if po:
#                         # Rebuild metadata dict to ensure SQLAlchemy detects JSONB change
#                         existing = po.processing_metadata or {}
#                         seq = 0
#                         try:
#                             seq = int(existing.get("progress_seq", 0))
#                         except Exception:
#                             seq = 0
#                         new_meta = {
#                             **existing,
#                             "progress_percent": percent,
#                             "progress_text": text,
#                             # bump a sequence number to force change detection
#                             "progress_seq": seq + 1,
#                         }
#                         po.processing_metadata = new_meta
#                         # Keep generation status in sync during progress updates
#                         po.generation_status = "IN_PROGRESS"
#                         await db.commit()
#                 except Exception:
#                     await db.rollback()
#             # 1. Load RFP job with all outputs
#             result = await db.execute(
#                 select(RFPJob)
#                 .options(selectinload(RFPJob.interpreter_output))
#                 .options(selectinload(RFPJob.eligibility_output))
#                 .where(RFPJob.id == job_id)
#             )
#             rfp_job = result.scalar_one_or_none()
            
#             if not rfp_job:
#                 raise ValueError(f"RFP job not found: {job_id}")
            
#             if not rfp_job.interpreter_output:
#                 raise ValueError(f"No interpreter output found. Run Agent 1 first.")
            
#             logger.info(f"Generating proposal for job {job_id}")
            
#             # Update status
#             rfp_job.status = RFPStatus.CREATING_PROPOSAL
#             await db.commit()

#             # Ensure a ProposalOutput exists and mark as IN_PROGRESS immediately
#             existing_po_result = await db.execute(
#                 select(ProposalOutput).where(ProposalOutput.rfp_job_id == job_id)
#             )
#             existing_po = existing_po_result.scalar_one_or_none()
#             started_at = datetime.utcnow().isoformat() + "Z"
#             if existing_po:
#                 # Update to IN_PROGRESS if not already completed
#                 try:
#                     existing_po.generation_status = "IN_PROGRESS"
#                     existing_meta = existing_po.processing_metadata or {}
#                     existing_meta["started_at"] = started_at
#                     existing_po.processing_metadata = existing_meta
#                 except Exception:
#                     # be resilient to any metadata shape issues
#                     existing_po.processing_metadata = {"started_at": started_at}
#             else:
#                 # Create a placeholder row to expose status via API immediately
#                 placeholder = ProposalOutput(
#                     rfp_job_id=job_id,
#                     sections={},
#                     generation_status="IN_PROGRESS",
#                     processing_metadata={
#                         "started_at": started_at
#                     }
#                 )
#                 db.add(placeholder)
#             await db.commit()
#             await _set_progress(10, "Loading knowledge index")
            
#             # 2. Load historical proposals FAISS index
#             logger.info(f"Loading FAISS index from: {PROPOSAL_INDEX_PATH}")
#             if not self.faiss_db.load(PROPOSAL_INDEX_PATH):
#                 raise ValueError(f"Failed to load FAISS index from {PROPOSAL_INDEX_PATH}")
#             await _set_progress(15, "Preparing questions and context")
            
#             # 3. Extract questions and requirements
#             interpreter_output = rfp_job.interpreter_output
#             questions = interpreter_output.questions
#             requirements = interpreter_output.requirements_map
#             rfp_summary = interpreter_output.rfp_summary
            
#             logger.info(f"Generating answers for {len(questions)} questions using parallel RAG")
#             await _set_progress(25, "Generating answers")
            
#             # 4. Generate answers using parallel RAG (with caching)
#             cache_file = ANSWERS_CACHE_DIR / f"{job_id}_answers.json"
            
#             # Check cache first
#             if cache_file.exists():
#                 logger.info(f"Loading cached answers from: {cache_file}")
#                 with open(cache_file, 'r', encoding='utf-8') as f:
#                     answers = json.load(f)
#                 logger.info(f"✅ Loaded {len(answers)} cached answers")
#             else:
#                 logger.info(f"Generating answers for {len(questions)} questions using parallel RAG")
#                 answers = await self._generate_answers_parallel(questions)
                
#                 # Save to cache
#                 with open(cache_file, 'w', encoding='utf-8') as f:
#                     json.dump(answers, f, indent=2, ensure_ascii=False)
#                 logger.info(f"💾 Cached {len(answers)} answers to: {cache_file}")
#             await _set_progress(70, "Building proposal sections")
            
#             # 5. Generate all proposal sections
#             logger.info("Generating proposal sections...")
#             sections = await self._generate_all_sections(
#                 answers=answers,
#                 requirements=requirements,
#                 rfp_summary=rfp_summary,
#                 eligibility_output=rfp_job.eligibility_output if include_eligibility else None
#             )
#             await _set_progress(85, "Saving output")
            
#             # 6. Save to database - check if already exists
#             processing_time = time.time() - start_time
            
#             # Check if proposal_output already exists
#             existing_result = await db.execute(
#                 select(ProposalOutput).where(ProposalOutput.rfp_job_id == job_id)
#             )
#             existing_proposal = existing_result.scalar_one_or_none()
            
#             if existing_proposal:
#                 # Update existing proposal
#                 logger.info(f"Updating existing proposal for job {job_id}")
#                 existing_proposal.sections = sections
#                 existing_proposal.generation_status = "COMPLETED"
#                 existing_proposal.processing_metadata = {
#                     "total_questions": len(questions),
#                     "total_answers": len(answers),
#                     "processing_time_seconds": round(processing_time, 2),
#                     "created_at": datetime.utcnow().isoformat() + "Z",
#                     "progress_percent": 90,
#                     "progress_text": "Generating PDF"
#                 }
#                 proposal_output = existing_proposal
#             else:
#                 # Create new proposal
#                 proposal_output = ProposalOutput(
#                     rfp_job_id=job_id,
#                     sections=sections,
#                     generation_status="COMPLETED",
#                     processing_metadata={
#                         "total_questions": len(questions),
#                         "total_answers": len(answers),
#                         "processing_time_seconds": round(processing_time, 2),
#                         "created_at": datetime.utcnow().isoformat() + "Z",
#                         "progress_percent": 90,
#                         "progress_text": "Generating PDF"
#                     }
#                 )
#                 db.add(proposal_output)
            
#             rfp_job.status = RFPStatus.PROPOSAL_CREATED
#             await db.commit()
#             await db.refresh(proposal_output)
            
#             logger.info(
#                 f"✅ Proposal generation complete for job {job_id}: "
#                 f"{len(answers)} answers generated in {processing_time:.2f}s"
#             )
            
#             return proposal_output
            
#         except Exception as e:
#             logger.error(f"Error generating proposal for job {job_id}: {e}", exc_info=True)
#             # Rollback the session before attempting any new operations
#             await db.rollback()
            
#             # Update status to FAILED in a new transaction
#             try:
#                 result = await db.execute(select(RFPJob).where(RFPJob.id == job_id))
#                 rfp_job = result.scalar_one_or_none()
#                 if rfp_job:
#                     rfp_job.status = RFPStatus.FAILED
#                     await db.commit()
#                 # Also reflect FAILED on ProposalOutput if present
#                 po_result = await db.execute(select(ProposalOutput).where(ProposalOutput.rfp_job_id == job_id))
#                 po = po_result.scalar_one_or_none()
#                 if po:
#                     po.generation_status = "FAILED"
#                     meta = po.processing_metadata or {}
#                     meta["error"] = str(e)
#                     meta["failed_at"] = datetime.utcnow().isoformat() + "Z"
#                     po.processing_metadata = meta
#                     await db.commit()
#             except Exception as status_error:
#                 logger.error(f"Error updating job status to FAILED: {status_error}", exc_info=True)
#                 await db.rollback()
            
#             raise
    
#     async def _generate_answers_parallel(
#         self,
#         questions: List[Dict[str, Any]]
#     ) -> List[Dict[str, Any]]:
#         """
#         Generate answers for all questions using parallel RAG.
        
#         Each question gets its own LLM call, but they run in parallel
#         with a semaphore to limit concurrency.
        
#         Args:
#             questions: List of question dictionaries
            
#         Returns:
#             List of answers with citations
#         """
#         semaphore = asyncio.Semaphore(PROPOSAL_MAX_CONCURRENT_CALLS)
        
#         async def generate_single_answer(question: Dict[str, Any]) -> Dict[str, Any]:
#             async with semaphore:
#                 try:
#                     question_text = question.get("question_text", "")
#                     question_id = question.get("question_id", "")
                    
#                     # RAG: Retrieve relevant context
#                     q_embedding = self.vectorizer.embed_query(question_text)
#                     results, scores = self.faiss_db.similarity_search(
#                         q_embedding,
#                         k=PROPOSAL_RAG_TOP_K
#                     )
                    
#                     # Get LangChain documents
#                     contexts = self.faiss_db.get_langchain_documents(results)
                    
#                     # Format context for LLM
#                     formatted_context = self._format_contexts(contexts)
                    
#                     # LLM: Generate answer
#                     answer_text = await self._call_llm_for_answer(
#                         question_text,
#                         formatted_context
#                     )
                    
#                     # Build citations
#                     citations = [
#                         {
#                             "id": f"[{i+1}]",
#                             "source": doc.metadata.get("source", "unknown"),
#                             "page": doc.metadata.get("page_number")
#                         }
#                         for i, doc in enumerate(contexts)
#                     ]
                    
#                     logger.info(f"✓ Generated answer for: {question_text[:60]}...")
                    
#                     return {
#                         "question_id": question_id,
#                         "question_text": question_text,
#                         "answer": answer_text,
#                         "citations": citations,
#                         "confidence_score": float(sum(scores) / len(scores)) if scores else 0.0
#                     }
                    
#                 except Exception as e:
#                     logger.error(f"Error generating answer for question {question.get('question_id')}: {e}")
#                     return {
#                         "question_id": question.get("question_id", ""),
#                         "question_text": question.get("question_text", ""),
#                         "answer": f"[Error generating answer: {str(e)}]",
#                         "citations": [],
#                         "confidence_score": 0.0
#                     }
        
#         # Generate all answers in parallel
#         tasks = [generate_single_answer(q) for q in questions]
#         answers = await asyncio.gather(*tasks)
        
#         logger.info(f"Generated {len(answers)} answers in parallel")
#         return answers
    
#     def _format_contexts(self, contexts) -> str:
#         """Format retrieved contexts for LLM prompt."""
#         formatted = []
#         for i, doc in enumerate(contexts, 1):
#             source = doc.metadata.get("source", "unknown")
#             page = doc.metadata.get("page_number")
#             header = f"[{i}] ({source}{f', page {page}' if page else ''})"
#             formatted.append(f"{header}\n{doc.page_content.strip()}\n")
#         return "\n\n".join(formatted)
    
#     async def _call_llm_for_answer(
#         self,
#         question: str,
#         context: str
#     ) -> str:
#         """
#         Call LLM to generate answer for a single question.
        
#         Args:
#             question: The question text
#             context: Retrieved context from RAG
            
#         Returns:
#             Generated answer text
#         """
#         prompt = PROPOSAL_ANSWER_PROMPT.format(
#             question=question,
#             context=context
#         )
        
#         try:
#             response = await self.async_client.chat.completions.create(
#                 model=self.model,
#                 messages=[
#                     {"role": "user", "content": prompt}
#                 ],
#                 temperature=0.3,
#                 max_tokens=1000
#             )
            
#             return response.choices[0].message.content.strip()
            
#         except Exception as e:
#             logger.error(f"LLM call failed: {e}")
#             return f"[Error generating answer: {str(e)}]"
    
#     async def _generate_all_sections(
#         self,
#         answers: List[Dict[str, Any]],
#         requirements: List[Dict[str, Any]],
#         rfp_summary: Dict[str, Any],
#         eligibility_output
#     ) -> Dict[str, Any]:
#         """
#         Generate all 13 proposal sections.
        
#         Args:
#             answers: Generated answers to questions
#             requirements: Requirements from Agent 1
#             rfp_summary: RFP summary from Agent 1
#             eligibility_output: Eligibility results from Agent 2 (optional)
            
#         Returns:
#             Dictionary with all proposal sections
#         """
#         # Categorize answers by topic using LLM
#         categorized = await self._categorize_answers(answers)
        
#         # Generate each section
#         sections = {
#             "cover_note": await self._generate_cover_note(rfp_summary, answers, eligibility_output),
#             "table_of_contents": None,  # Will be auto-generated in PDF
#             "approach_methodology": await self._generate_approach_methodology(categorized.get("technical", [])),
#             "team": await self._generate_team_section(categorized.get("team", [])),
#             "past_experience": await self._generate_past_experience(categorized.get("experience", [])),
#             "timeline": await self._generate_timeline(categorized.get("timeline", []), requirements),
#             "criteria_response": await self._generate_criteria_response(requirements, answers, eligibility_output),
#             "cost": await self._generate_cost_section(categorized.get("pricing", [])),
#             "testimonials": self._extract_testimonials(categorized.get("experience", [])),
#             "references": self._extract_references(categorized.get("experience", [])),
#             "financial_sustainability": await self._generate_financial_section(categorized.get("financial", [])),
#             "insurance": await self._generate_insurance_section(categorized.get("insurance", [])),
#             "additional_requirements": await self._generate_additional_section(categorized.get("other", []))
#         }
        
#         return sections
    
#     async def _categorize_answers(self, answers: List[Dict[str, Any]]) -> Dict[str, List]:
#         """
#         Categorize answers by topic using LLM for intelligent classification.
        
#         Uses a single LLM call to categorize all questions at once.
#         """
#         categories = {
#             "technical": [],
#             "team": [],
#             "experience": [],
#             "timeline": [],
#             "pricing": [],
#             "financial": [],
#             "insurance": [],
#             "other": []
#         }
        
#         if not answers:
#             return categories
        
#         # Build categorization prompt
#         questions_list = "\n".join([
#             f"{i+1}. {a.get('question_text', '')}"
#             for i, a in enumerate(answers)
#         ])
        
#         prompt = f"""Categorize these RFP questions into the following categories:
# - technical: Technical approach, methodology, architecture, technology
# - team: Team composition, staffing, personnel, qualifications
# - experience: Past performance, similar projects, client references
# - timeline: Project schedule, milestones, delivery dates
# - pricing: Cost, pricing model, budget, fees
# - financial: Financial sustainability, revenue, company financials
# - insurance: Insurance coverage, liability
# - other: Anything that doesn't fit above

# Questions:
# {questions_list}

# Return ONLY a JSON object mapping question numbers to categories in the following format:
# ```json
# {{
#     "<question_number>": "<timeline|team|experience|pricing|financial|insurance|other>"
# }}
# ```
# """
        
#         try:
#             response = await self.async_client.chat.completions.create(
#                 model=self.model,
#                 messages=[{"role": "user", "content": prompt}],
#                 response_format={"type": "json_object"},
#                 temperature=0.1,
#                 max_tokens=2000  # Increased for many questions
#             )
            
#             response_text = response.choices[0].message.content
#             logger.info(f"LLM categorization response: {response_text[:200]}...")
            
#             categorization = json.loads(response_text)
            
#             # Apply categorization
#             categorized_count = 0
#             for i, answer in enumerate(answers):
#                 category = categorization.get(str(i+1), "other")
#                 logger.debug(f"Question {i+1}: '{answer.get('question_text', '')[:50]}...' → {category}")
                
#                 if category in categories:
#                     categories[category].append(answer)
#                     if category != "other":
#                         categorized_count += 1
#                 else:
#                     logger.warning(f"Unknown category '{category}' for question {i+1}, using 'other'")
#                     categories["other"].append(answer)
            
#             logger.info(f"Categorized {categorized_count}/{len(answers)} answers (non-other)")
            
#         except Exception as e:
#             logger.error(f"Error categorizing answers with LLM: {e}", exc_info=True)
#             # Fallback: put all in 'other'
#             categories["other"] = answers
        
#         # Debug output
#         category_counts = {k: len(v) for k, v in categories.items() if v}
#         logger.info(f"Category distribution: {category_counts}")
        
#         # Save for debugging
#         with open("categories.json", "w") as f:
#             json.dump(categories, f, indent=2)
        
#         return categories
    
#     async def _generate_cover_note(
#         self,
#         rfp_summary: Dict[str, Any],
#         answers: List[Dict[str, Any]],
#         eligibility_output
#     ) -> Dict[str, Any]:
#         """Generate cover note / executive summary."""
#         # Extract key highlights from answers
#         key_highlights = []
#         for answer in answers[:5]:  # Top 5 answers
#             if answer.get("confidence_score", 0) > 0.7:
#                 # Extract first sentence as highlight
#                 first_sentence = answer.get("answer", "").split(".")[0] + "."
#                 if len(first_sentence) < 200:
#                     key_highlights.append(first_sentence)
        
#         # Add eligibility insights if available
#         if eligibility_output:
#             gap_data = eligibility_output.gap_analysis or {}
#             strengths = gap_data.get("strengths", [])
#             key_highlights.extend(strengths[:3])
        
#         # Generate cover note with LLM
#         from app.constants import COMPANY_NAME
#         from datetime import datetime
        
#         prompt = COVER_NOTE_PROMPT.format(
#             company_name=COMPANY_NAME,
#             agency=rfp_summary.get("issuing_agency", "Government Agency"),
#             rfp_title=rfp_summary.get("title", "Request for Proposal"),
#             date=datetime.now().strftime("%B %d, %Y"),
#             key_highlights="\n".join(f"- {h}" for h in key_highlights),
#             eligibility_status=eligibility_output.status if eligibility_output else "Not assessed"
#         )
        
#         try:
#             response = await self.async_client.chat.completions.create(
#                 model=self.model,
#                 messages=[{"role": "user", "content": prompt}],
#                 temperature=0.4,
#                 max_tokens=1500  # Increased to ensure complete cover note
#             )
#             content = response.choices[0].message.content.strip()
            
#             # Ensure content is complete - check if it ends properly
#             if not content.endswith(('.', '!', '?')) and len(content) > 100:
#                 # If content seems truncated, try to complete it
#                 if not any(phrase in content.lower() for phrase in ['sincerely', 'thank you', 'respectfully', 'best regards']):
#                     content += "\n\nThank you for considering our proposal. We look forward to the possibility of collaborating with you."
#         except Exception as e:
#             logger.error(f"Error generating cover note: {e}")
#             content = "Executive summary generation pending."
        
#         return {
#             "content": content,
#             "key_highlights": key_highlights
#         }
    
#     async def _generate_approach_methodology(
#         self,
#         technical_answers: List[Dict[str, Any]]
#     ) -> Dict[str, Any]:
#         """Generate approach & methodology section."""
#         if not technical_answers:
#             return {
#                 "overview": "Technical approach to be detailed based on RFP requirements.",
#                 "methodology": "",
#                 "key_phases": [],
#                 "tools_technologies": [],
#                 "risk_mitigation": None
#             }
        
#         # Compile technical answers
#         compiled_answers = "\n\n".join([
#             f"Q: {a.get('question_text', '')}\nA: {a.get('answer', '')}"
#             for a in technical_answers
#         ])
        
#         prompt = APPROACH_METHODOLOGY_PROMPT.format(
#             technical_requirements="[From RFP]",
#             technical_answers=compiled_answers
#         )
        
#         try:
#             response = await self.async_client.chat.completions.create(
#                 model=self.model,
#                 messages=[{"role": "user", "content": prompt}],
#                 temperature=0.3,
#                 max_tokens=1500
#             )
#             content = response.choices[0].message.content.strip()
            
#             return {
#                 "overview": content,
#                 "methodology": content,
#                 "key_phases": ["Phase 1: Planning", "Phase 2: Implementation", "Phase 3: Delivery"],
#                 "tools_technologies": ["AWS", "Kubernetes", "CI/CD"],
#                 "risk_mitigation": "Risk mitigation strategies included in approach."
#             }
#         except Exception as e:
#             logger.error(f"Error generating approach section: {e}")
#             return {
#                 "overview": "Technical approach pending.",
#                 "methodology": "",
#                 "key_phases": [],
#                 "tools_technologies": [],
#                 "risk_mitigation": None
#             }
    
#     async def _generate_team_section(
#         self,
#         team_answers: List[Dict[str, Any]]
#     ) -> Dict[str, Any]:
#         """Generate team section from actual answers."""
#         if not team_answers:
#             return {
#                 "overview": "Team information to be provided based on RFP requirements.",
#                 "key_personnel": [],
#                 "team_structure": None
#             }
        
#         # Compile team-related answers into overview
#         compiled_text = "\n\n".join([
#             f"**Q: {a.get('question_text', '')}**\n\n{a.get('answer', '')}"
#             for a in team_answers
#         ])
        
#         prompt = TEAM_SECTION_PROMPT.format(
#             team_answers=compiled_text,
#             staffing_requirements="As specified in RFP"
#         )
        
#         try:
#             response = await self.async_client.chat.completions.create(
#                 model=self.model,
#                 messages=[{"role": "user", "content": prompt}],
#                 temperature=0.3,
#                 max_tokens=1500
#             )
#             content = response.choices[0].message.content.strip()
            
#             return {
#                 "overview": content,
#                 "key_personnel": [],
#                 "team_structure": None
#             }
#         except Exception as e:
#             logger.error(f"Error generating team section: {e}")
#             return {
#                 "overview": compiled_text,
#                 "key_personnel": [],
#                 "team_structure": None
#             }
    
#     async def _generate_past_experience(
#         self,
#         experience_answers: List[Dict[str, Any]]
#     ) -> Dict[str, Any]:
#         """Generate past experience section from actual answers."""
#         if not experience_answers:
#             return {
#                 "overview": "Past performance information to be provided.",
#                 "projects": []
#             }
        
#         # Compile experience-related answers
#         compiled_text = "\n\n".join([
#             f"**Q: {a.get('question_text', '')}**\n\n{a.get('answer', '')}"
#             for a in experience_answers
#         ])
        
#         prompt = PAST_EXPERIENCE_PROMPT.format(
#             experience_answers=compiled_text,
#             experience_requirements="As specified in RFP"
#         )
        
#         try:
#             response = await self.async_client.chat.completions.create(
#                 model=self.model,
#                 messages=[{"role": "user", "content": prompt}],
#                 temperature=0.3,
#                 max_tokens=2000
#             )
#             content = response.choices[0].message.content.strip()
            
#             return {
#                 "overview": content,
#                 "projects": []
#             }
#         except Exception as e:
#             logger.error(f"Error generating past experience section: {e}")
#             return {
#                 "overview": compiled_text,
#                 "projects": []
#             }
    
#     async def _generate_timeline(
#         self,
#         timeline_answers: List[Dict[str, Any]],
#         requirements: List[Dict[str, Any]]
#     ) -> Dict[str, Any]:
#         """Generate timeline section from actual answers."""
#         # Compile timeline-related answers
#         compiled_text = "\n\n".join([
#             f"**Q: {a.get('question_text', '')}**\n\n{a.get('answer', '')}"
#             for a in timeline_answers
#         ]) if timeline_answers else "No timeline-specific questions answered."
        
#         prompt = TIMELINE_PROMPT.format(
#             timeline_requirements="As specified in RFP",
#             approach_summary=compiled_text
#         )
        
#         try:
#             response = await self.async_client.chat.completions.create(
#                 model=self.model,
#                 messages=[{"role": "user", "content": prompt}],
#                 temperature=0.3,
#                 max_tokens=1500
#             )
#             content = response.choices[0].message.content.strip()
            
#             return {
#                 "overview": content,
#                 "phases": [],
#                 "total_duration": "As specified in proposal"
#             }
#         except Exception as e:
#             logger.error(f"Error generating timeline section: {e}")
#             return {
#                 "overview": compiled_text if compiled_text else "Timeline to be determined based on RFP requirements.",
#                 "phases": [],
#                 "total_duration": "TBD"
#             }
    
#     async def _generate_cost_section(
#         self,
#         pricing_answers: List[Dict[str, Any]]
#     ) -> Dict[str, Any]:
#         """Generate cost breakdown section from actual answers."""
#         if not pricing_answers:
#             return {
#                 "total_cost": "To be determined based on final scope",
#                 "pricing_model": "As specified in RFP",
#                 "line_items": [],
#                 "assumptions": []
#             }
        
#         # Compile pricing-related answers
#         compiled_text = "\n\n".join([
#             f"**Q: {a.get('question_text', '')}**\n\n{a.get('answer', '')}"
#             for a in pricing_answers
#         ])
        
#         prompt = COST_SECTION_PROMPT.format(
#             pricing_requirements="As specified in RFP",
#             pricing_answers=compiled_text
#         )
        
#         try:
#             response = await self.async_client.chat.completions.create(
#                 model=self.model,
#                 messages=[{"role": "user", "content": prompt}],
#                 temperature=0.3,
#                 max_tokens=1500
#             )
#             content = response.choices[0].message.content.strip()
            
#             # Try to parse if LLM returns structured data, otherwise use as overview
#             return {
#                 "total_cost": "See detailed breakdown below",
#                 "pricing_model": "As detailed in cost section",
#                 "line_items": [],
#                 "assumptions": [],
#                 "content": content  # Store the full markdown content
#             }
#         except Exception as e:
#             logger.error(f"Error generating cost section: {e}")
#             return {
#                 "total_cost": "TBD",
#                 "pricing_model": "TBD",
#                 "line_items": [],
#                 "assumptions": [],
#                 "content": compiled_text
#             }
    
#     async def _generate_criteria_response(
#         self,
#         requirements: List[Dict[str, Any]],
#         answers: List[Dict[str, Any]],
#         eligibility_output=None
#     ) -> List[Dict[str, Any]]:
#         """
#         Generate criteria response section using LLM to match requirements to answers.
#         Uses eligibility data if available to get accurate compliance statuses.
#         Returns narrative format (not matrix/table format).
#         """
#         if not requirements or not answers:
#             return []
        
#         # Build eligibility status mapping if available
#         eligibility_status_map = {}
#         if eligibility_output:
#             gap_analysis = eligibility_output.gap_analysis or {}
#             requirement_checks = gap_analysis.get("requirement_checks", [])
#             for check in requirement_checks:
#                 req_id = check.get("requirement_id", "")
#                 status = check.get("status", "")  # MET, PARTIAL, NOT_MET
#                 evidence = check.get("evidence", "")
#                 reasoning = check.get("reasoning", "")
#                 if req_id:  # Only add if requirement_id exists
#                     eligibility_status_map[req_id] = {
#                         "status": status,
#                         "evidence": evidence,
#                         "reasoning": reasoning
#                     }
        
#         # Build mapping prompt
#         req_list = "\n".join([
#             f"{req.get('id', '')}: {req.get('requirement_text', '')}"
#             for req in requirements
#         ])
        
#         answer_list = "\n".join([
#             f"Q{i+1}: {a.get('question_text', '')}\nA{i+1}: {a.get('answer', '')[:300]}..."
#             for i, a in enumerate(answers)
#         ])
        
#         # Add eligibility context if available
#         eligibility_context = ""
#         if eligibility_status_map:
#             eligibility_context = "\n\nELIGIBILITY ANALYSIS (use this to determine accurate status):\n"
#             for req_id, data in eligibility_status_map.items():
#                 eligibility_context += f"{req_id}: Status={data['status']}, Evidence={data['evidence'][:200]}\n"
        
#         prompt = f"""You are creating a criteria response section for an RFP proposal. Be ACCURATE in determining compliance status - do not assume everything is MET.

# REQUIREMENTS:
# {req_list}

# AVAILABLE ANSWERS:
# {answer_list}
# {eligibility_context}

# TASK:
# Create a narrative-style criteria response section (NOT a table or matrix). For EACH requirement, write a paragraph that includes:
# 1. The requirement ID and a brief description of the requirement
# 2. A detailed narrative response (3-5 sentences) explaining how we address it, be specific and reference our capabilities
# 3. The ACCURATE compliance status based on evidence:
#    - MET: We fully meet this requirement with clear evidence
#    - PARTIAL: We partially meet this requirement or need minor adjustments
#    - NOT_MET: We do not currently meet this requirement (be honest)
#    - NOT_APPLICABLE: This requirement does not apply to our solution

# CRITICAL INSTRUCTIONS:
# - Use the eligibility analysis data if provided to determine accurate status
# - Do NOT default to MET - be honest and evidence-based
# - If eligibility shows NOT_MET or PARTIAL, reflect that accurately
# - Base status on actual evidence, not assumptions
# - Write in flowing narrative paragraphs, not bullet points or tables
# - Each requirement should be a well-written paragraph that reads naturally
# - Use transition phrases to connect ideas smoothly

# Return JSON object with "criteria" key containing array:
# {{
#   "criteria": [
#     {{
#       "requirement_id": <requirement_id>,
#       "requirement_text": <requirement_text>,
#       "response": <detailed_narrative_response_3-5_sentences_as_flowing_paragraph>,
#       "status": <MET|PARTIAL|NOT_MET|NOT_APPLICABLE>
#     }}
#   ]
# }}

# Be accurate and honest in status determination. Write in professional proposal language.
# """
        
#         try:
#             response = await self.async_client.chat.completions.create(
#                 model=self.model,
#                 messages=[{"role": "user", "content": prompt}],
#                 response_format={"type": "json_object"},
#                 temperature=0.2,
#                 max_tokens=4000
#             )
            
#             criteria_data = json.loads(response.choices[0].message.content)
            
#             # Extract criteria array from response
#             criteria_response = criteria_data.get("criteria", [])
            
#             # Override status with eligibility data if available and more accurate
#             for item in criteria_response:
#                 req_id = item.get("requirement_id", "")
#                 if req_id in eligibility_status_map:
#                     eligibility_status = eligibility_status_map[req_id]["status"]
#                     # Map eligibility status to compliance status
#                     if eligibility_status == "NOT_MET":
#                         item["status"] = "NOT_MET"
#                     elif eligibility_status == "PARTIAL":
#                         item["status"] = "PARTIAL"
#                     elif eligibility_status == "MET":
#                         item["status"] = "MET"
#                     # Add evidence if available
#                     if eligibility_status_map[req_id].get("evidence"):
#                         item["response"] += f" Evidence: {eligibility_status_map[req_id]['evidence']}"
            
#             logger.info(f"Generated criteria response for {len(criteria_response)} requirements using LLM")
#             return criteria_response
            
#         except Exception as e:
#             logger.error(f"Error mapping requirements to answers: {e}")
#             # Fallback to category-based responses
#             return [
#                 {
#                     "requirement_id": req.get("id", ""),
#                     "requirement_text": req.get("requirement_text", ""),
#                     "response": self._generate_category_response(req.get("category", ""), req.get("requirement_text", "")),
#                     "status": "MET"  # Default fallback, but should be improved
#                 }
#                 for req in requirements
#             ]
    
#     def _generate_category_response(self, category: str, req_text: str) -> str:
#         """Generate appropriate response based on requirement category."""
#         category_responses = {
#             "technical": "Our technical approach addresses this through our proven methodology and architecture as detailed in Section 2.",
#             "experience": "Demonstrated through our past performance with similar federal projects as detailed in Section 4.",
#             "certifications": "Company maintains required certifications as documented in our capability statements.",
#             "staffing": "Our team composition and qualifications meet these requirements as detailed in Section 3.",
#             "compliance": "Full compliance maintained through our established processes and controls.",
#             "pricing": "Addressed in our cost breakdown and pricing model in Section 7.",
#             "delivery": "Our project timeline and delivery approach in Section 5 addresses these requirements."
#         }
        
#         return category_responses.get(category, "Requirement addressed in proposal - see relevant sections for details.")
    
#     def _extract_testimonials(self, experience_answers: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
#         """Extract testimonials from experience answers."""
#         # Look for testimonial-related content in answers
#         testimonials = []
#         for answer in experience_answers:
#             q_text = answer.get('question_text', '').lower()
#             if 'testimonial' in q_text or 'reference' in q_text or 'feedback' in q_text:
#                 testimonials.append({
#                     "client_name": "Client Name (from answer)",
#                     "project": "Project Name",
#                     "testimonial_text": answer.get('answer', ''),
#                     "date": "Recent"
#                 })
        
#         # If no specific testimonials, return empty (will show in references section)
#         return testimonials if testimonials else []
    
#     def _extract_references(self, experience_answers: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
#         """Extract references from experience answers."""
#         # Look for reference-related content in answers
#         references = []
#         for answer in experience_answers:
#             q_text = answer.get('question_text', '').lower()
#             if 'reference' in q_text or 'contact' in q_text or 'client' in q_text:
#                 references.append({
#                     "client_name": "Client (see details in answer)",
#                     "contact_person": "Contact information in answer",
#                     "contact_email": None,
#                     "contact_phone": None,
#                     "project_description": answer.get('answer', ''),
#                     "contract_value": None
#                 })
        
#         return references if references else []
    
#     async def _generate_financial_section(self, financial_answers: List[Dict[str, Any]]) -> str:
#         """Generate financial sustainability section from actual answers."""
#         if not financial_answers:
#             return "Financial information to be provided as required by RFP."
        
#         # Compile financial answers
#         return "\n\n".join([
#             f"**{a.get('question_text', '')}**\n\n{a.get('answer', '')}"
#             for a in financial_answers
#         ])
    
#     async def _generate_insurance_section(self, insurance_answers: List[Dict[str, Any]]) -> str:
#         """Generate insurance section from actual answers."""
#         if not insurance_answers:
#             return "Insurance information to be provided as required by RFP."
        
#         # Compile insurance answers
#         return "\n\n".join([
#             f"**{a.get('question_text', '')}**\n\n{a.get('answer', '')}"
#             for a in insurance_answers
#         ])
    
#     async def _generate_additional_section(self, other_answers: List[Dict[str, Any]]) -> Optional[str]:
#         """Generate additional requirements section from actual answers."""
#         if not other_answers:
#             return None
        
#         # Compile other answers
#         compiled_answers = "\n\n".join([
#             f"**Q: {a.get('question_text', '')}**\n\nA: {a.get('answer', '')}"
#             for a in other_answers
#         ])
        
#         prompt = f"""You are a proposal writer creating the "Additional Requirements" section for a government RFP proposal.

# QUESTIONS AND ANSWERS TO SYNTHESIZE:
# {compiled_answers}

# YOUR TASK:
# Create a comprehensive "Additional Requirements" section in **Markdown format** that:
# 1. Addresses each question with a complete, well-structured response
# 2. Uses proper Markdown formatting (headers, bullet points, bold text)
# 3. Ensures all responses are COMPLETE - no truncated sentences or incomplete thoughts
# 4. Maintains professional government proposal tone
# 5. Organizes content logically with clear section headers

# CRITICAL REQUIREMENTS:
# - Write COMPLETE responses - ensure every sentence is finished
# - Do not truncate mid-sentence or mid-thought
# - Use proper Markdown formatting:
#   - ## for main section headers
#   - ### for subsections
#   - **bold** for emphasis
#   - Bullet lists with - for key points
#   - Numbered lists with 1., 2., 3. for sequences
# - Ensure the section has a proper conclusion if needed
# - Minimum 500 words total, ensure completeness

# Generate the COMPLETE section in Markdown format. Make sure all content is finished and properly formatted.
# """
        
#         try:
#             response = await self.async_client.chat.completions.create(
#                 model=self.model,
#                 messages=[{"role": "user", "content": prompt}],
#                 temperature=0.3,
#                 max_tokens=2500  # Increased to ensure complete generation
#             )
#             content = response.choices[0].message.content.strip()
            
#             # Ensure content is complete - check if it ends properly
#             if not content.endswith(('.', '!', '?', ':')) and len(content) > 100:
#                 # If content seems truncated, try to complete it
#                 if not any(phrase in content.lower() for phrase in ['conclusion', 'summary', 'recommendation']):
#                     content += "\n\n## Conclusion\n\nThese recommendations are based on our extensive experience and proven methodologies in government IT projects."
            
#             return content
            
#         except Exception as e:
#             logger.error(f"Error generating additional requirements section: {e}")
#             # Fallback to compiled answers
#             return compiled_answers

