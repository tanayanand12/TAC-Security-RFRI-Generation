# """
# main.py
# ---------------------------------
# Entry point for running the local Proposal RAG pipeline end-to-end.
# Just run:  python main.py
# """

# import os
# from pipeline.pdf_generator import PDFGenerator
# from pipeline.proposal_pipeline import ProposalPipeline

# import asyncio

# def main():
#     # --- CONFIGURABLE PATHS ---
#     INPUT_DOCS_DIR = "input_docs/prepared_docs"             # past proposals
#     RFI_PATH = "input_docs/rfi/Government_RFI_questions.pdf"     # your RFI file
#     INDEX_PATH = "indexes/proposal_index"                   # FAISS index
#     OUTPUT_PATH = "output/rfi_responses/Government_RFI_answers.json"
#     TOP_K = 5                                               # retrieved context count

#     pipeline = ProposalPipeline()

#     # --- STEP 1: Build or load index ---
#     if not os.path.exists(f"{INDEX_PATH}.index"):
#         print("🧱 Building new FAISS index from prepared documents...")
#         ok = pipeline.process_docs(INPUT_DOCS_DIR, INDEX_PATH)
#         if not ok:
#             print("❌ Failed to build index. Check your input_docs folder.")
#             return
#         print("✅ Index built successfully.\n")
#     else:
#         print("📦 Existing index found — skipping rebuild.\n")

#     # --- STEP 2: Generate answers for the RFI ---
#     print("🧠 Generating answers for RFI:", RFI_PATH)
#     # pipeline.query_rfi(RFI_PATH, INDEX_PATH, OUTPUT_PATH, top_k=TOP_K)
#     asyncio.run(pipeline.query_rfi(RFI_PATH, INDEX_PATH, OUTPUT_PATH, top_k=TOP_K))
#     print("\n✅ Done! Answers saved to:", OUTPUT_PATH)
#     # After your pipeline has finished
#     pdf = PDFGenerator("output/rfi_responses/Government_RFI_answers.pdf")
#     pdf.generate_from_json("output/rfi_responses/Government_RFI_answers.json")

# if __name__ == "__main__":
#     main()



from fastapi import FastAPI, HTTPException, UploadFile, File, Form, Depends
from fastapi.responses import JSONResponse
import time, json
import datetime
import logging
from pathlib import Path
from contextlib import asynccontextmanager
from fastapi.middleware.cors import CORSMiddleware
from app.schemas import RFIRequest, RFIResponse
from utils.file_utils import save_base64_pdf, read_pdf_as_base64, cleanup_temp_files, TMP_OUTPUT_DIR
from app.services.markdown_pdf_converter import MarkdownPDFConverter
from fastapi.responses import StreamingResponse

from pipeline.proposal_pipeline import ProposalPipeline
from pipeline.pdf_generator import PDFGenerator

# New imports for Agents
from app.config.database import init_db, close_db, engine, get_db
from app.agents.rfp_interpreter import router as interpreter_router
from app.agents.company_management import router as company_router
from app.agents.eligibility_checker import router as eligibility_router
from app.agents.proposal_creator import router as proposal_router
from app.agents.bidprime_integration import router as bidprime_router
from app.agents.relevance_api import router as relevance_router
from fastapi.staticfiles import StaticFiles
from app.agents.proposal_creator import router as pdf_router
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.models.rfp import ProposalOutput

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# Initialize pipeline before lifespan function
pipeline = ProposalPipeline()

# Lifespan context manager for startup/shutdown
@asynccontextmanager
async def lifespan(app: FastAPI):
    """Manage application lifespan - startup and shutdown events."""
    # Startup
    logger.info("🚀 Starting TAC application...")
    
    # Initialize database
    try:
        await init_db()
        logger.info("✅ Database initialized")
    except Exception as e:
        logger.error(f"❌ Failed to initialize database: {e}")
        # Continue anyway - database might already be initialized
    
    # Load FAISS index for legacy pipeline
    try:
        INDEX_PATH = "indexes/proposal_index"
        pipeline.vector_db.load(INDEX_PATH)
        logger.info("📦 FAISS index loaded")
    except Exception as e:
        logger.warning(f"⚠️ Failed to load FAISS index: {e}")
    
    logger.info("✨ Application started successfully")
    
    yield
    
    # Shutdown
    logger.info("🛑 Shutting down TAC application...")
    await close_db()
    logger.info("👋 Application shutdown complete")

app = FastAPI(
    title="TAC - RFP Processing API",
    description="Multi-agent system for automated RFP interpretation and proposal generation",
    version="1.0.0",
    lifespan=lifespan
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["*"]
)

# Include Agent routers
app.include_router(interpreter_router, prefix="/api/v1")
app.include_router(company_router, prefix="/api/v1")
app.include_router(eligibility_router, prefix="/api/v1")
app.include_router(proposal_router, prefix="/api/v1")
app.include_router(bidprime_router, prefix="/api/v1")
app.include_router(relevance_router, prefix="/api/v1")
app.include_router(pdf_router, prefix="/api/v1")

# Serve generated outputs (e.g., proposals) under /output
# This maps filesystem directory "output" to URL path "/output" (http://localhost:8000/output/...)
app.mount("/output", StaticFiles(directory="output"), name="output")


@app.get("/health")
async def health_check():
    """
    Health check endpoint.
    Returns application status and database connectivity.
    """
    db_status = "ok"
    try:
        # Try to connect to database
        async with engine.connect() as conn:
            await conn.execute("SELECT 1")
    except Exception as e:
        db_status = f"error: {str(e)}"
        logger.error(f"Database health check failed: {e}")
    
    return {
        "status": "ok",
        "database": db_status,
        "version": "1.0.0"
    }


@app.get("/")
async def root():
    """Root endpoint with API information."""
    return {
        "message": "TAC - RFP Processing API",
        "version": "3.0.0",
        "endpoints": {
            "health": "/health",
            "docs": "/docs",
            "agent_1_interpreter": "/api/v1/agents/interpreter",
            "agent_2_eligibility": "/api/v1/agents/eligibility",
            "agent_3_proposal": "/api/v1/agents/proposal",
            "company_management": "/api/v1/company",
            "legacy_rfi": "/process-rfi (deprecated)"
        },
        "workflow": {
            "bidprime_flow": {
                "step_1": "POST /api/v1/bidprime/scrape-emails (Import RFIs from BidPrime)",
                "step_2": "POST /api/v1/agents/interpreter/process/{job_id} (Process RFI)",
                "step_3": "POST /api/v1/agents/eligibility/check/{job_id} (Check eligibility)",
                "step_4": "POST /api/v1/agents/proposal/generate/{job_id} (Generate proposal)",
                "step_5": "GET /api/v1/agents/proposal/download/{job_id} (Download PDF)"
            },
            "manual_upload_flow": {
                "step_1": "POST /api/v1/agents/interpreter/upload (Upload RFP manually)",
                "step_2": "POST /api/v1/agents/interpreter/process/{job_id} (Process RFP)",
                "step_3": "POST /api/v1/agents/eligibility/check/{job_id} (Check eligibility)",
                "step_4": "POST /api/v1/agents/proposal/generate/{job_id} (Generate proposal)",
                "step_5": "GET /api/v1/agents/proposal/download/{job_id} (Download PDF)"
            },
            "company_setup": "POST /api/v1/company/upload-and-index (One-time: upload company docs)"
        }
    }



@app.post("/process-rfi", response_model=RFIResponse, deprecated=True)
async def process_rfi(
    requestId: str = Form(...),
    file: UploadFile = File(...),
    fileName: str = Form(...),
    recievedAt: str = Form(...),
    uploadedAt: str = Form(...),
):
    """
    Legacy RFI processing endpoint.
    
    DEPRECATED: This endpoint is maintained for backward compatibility.
    New integrations should use /api/v1/agents/interpreter/upload-and-process instead.
    """
    start_time = time.time()

    try:
        # 1) Read uploaded file bytes
        pdf_bytes = await file.read()

        # 2) Save to /tmp as real PDF (no base64 needed)
        from utils.file_utils import TMP_INPUT_DIR
        input_pdf_path = TMP_INPUT_DIR / f"{requestId}.pdf"
        input_pdf_path.parent.mkdir(parents=True, exist_ok=True)
        with open(input_pdf_path, "wb") as f_out:
            f_out.write(pdf_bytes)

        # 3) Run pipeline
        INDEX_PATH = "indexes/proposal_index"
        json_output_path = TMP_OUTPUT_DIR / f"{requestId}.json"
        pdf_output_path = TMP_OUTPUT_DIR / f"{requestId}.pdf"

        await pipeline.query_rfi(
            rfi_path=str(input_pdf_path),
            index_dir=INDEX_PATH,
            output_path=str(json_output_path),
            top_k=5,
        )

        pdf = PDFGenerator(str(pdf_output_path))
        pdf.generate_from_json(str(json_output_path))

        # 4) Count questions
        with open(json_output_path, "r", encoding="utf-8") as f:
            answer_list = json.load(f)
        total_questions = len(answer_list)

        # 5) PDF → base64 for response
        output_pdf_base64 = read_pdf_as_base64(str(pdf_output_path))

        processing_time = round(time.time() - start_time, 2)

        resp = RFIResponse(
            requestId=requestId,
            timestampCompleted=datetime.datetime.utcnow().isoformat() + "Z",
            processingTimeSeconds=processing_time,
            status="success",
            totalQuestions=total_questions,
            outputPdfBase64=output_pdf_base64,
            outputFileName=f"{requestId}.pdf",
        )

        cleanup_temp_files(requestId)
        return resp

    except Exception as e:
        cleanup_temp_files(requestId)
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/v1/pdf/generate")
async def generate_pdf_from_content(payload: dict, db: AsyncSession = Depends(get_db)):
    """Generate a PDF from raw HTML or Markdown and return it as a binary stream.

    Expected JSON body:
    { "html": "..." } OR { "markdown": "..." }, optional "title", "filename".
    """
    html = payload.get("html")
    markdown = payload.get("markdown")
    title = payload.get("title") or "Document"
    filename = payload.get("filename") or "document.pdf"
    job_id = payload.get("job_id")

    if not html and not markdown:
        raise HTTPException(status_code=400, detail="Either 'html' or 'markdown' must be provided")

    # Ensure .pdf extension
    if not filename.lower().endswith(".pdf"):
        filename = f"{filename}.pdf"

    output_dir = Path("tmp/generated_pdfs")
    output_dir.mkdir(parents=True, exist_ok=True)
    output_path = output_dir / filename

    converter = MarkdownPDFConverter()

    try:
        if html:
            converter.generate_from_html(html, str(output_path))
        else:
            converter.generate_from_markdown(markdown, str(output_path), title=title)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to generate PDF: {e}")

    try:
        pdf_bytes = output_path.read_bytes()
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to read generated PDF: {e}")

    # If a job_id is provided, overwrite the existing stored PDF path (do not change it)
    if job_id:
        try:
            result = await db.execute(select(ProposalOutput).where(ProposalOutput.rfp_job_id == job_id))
            proposal = result.scalar_one_or_none()
            if proposal and proposal.document_path:
                target = Path(proposal.document_path)
                target.parent.mkdir(parents=True, exist_ok=True)
                with open(target, "wb") as f:
                    f.write(pdf_bytes)
                # Persist edited HTML so the HTML endpoint reflects latest edits
                try:
                    meta = proposal.processing_metadata or {}
                    if html:
                        meta["edited_html"] = html
                        proposal.processing_metadata = meta
                        await db.commit()
                except Exception as e:
                    logger.error(f"Failed to persist edited HTML for job {job_id}: {e}")
        except Exception as e:
            logger.error(f"Failed to overwrite edited PDF for job {job_id}: {e}")

    return StreamingResponse(
        iter([pdf_bytes]),
        media_type="application/pdf",
        headers={"Content-Disposition": f"attachment; filename=\"{filename}\""},
    )