from fastapi import APIRouter, HTTPException
from fastapi.responses import FileResponse
from pydantic import BaseModel, Field
from typing import Optional, Dict, Any
from uuid import uuid4

from utils.file_utils import TMP_OUTPUT_DIR
from app.services.markdown_pdf_converter import MarkdownPDFConverter


class PDFGenerateRequest(BaseModel):
    """Flexible request to generate PDF server-side.

    Provide exactly one of: markdown, html, or sections+rfp_summary.
    """
    markdown: Optional[str] = Field(None, description="Raw Markdown content")
    html: Optional[str] = Field(None, description="Raw HTML content")
    sections: Optional[Dict[str, Any]] = Field(None, description="Structured proposal sections")
    rfp_summary: Optional[Dict[str, Any]] = Field(None, description="RFP summary metadata")
    title: Optional[str] = Field("Document", description="Title for markdown→HTML conversion")
    filename: Optional[str] = Field("document.pdf", description="Suggested output filename")


router = APIRouter(prefix="/pdf", tags=["pdf"])


@router.post("/generate")
async def generate_pdf(req: PDFGenerateRequest):
    """Generate a PDF on the backend from Markdown/HTML/Sections and return the file."""
    try:
        converter = MarkdownPDFConverter()
        request_id = str(uuid4())
        output_pdf_path = TMP_OUTPUT_DIR / f"{request_id}.pdf"

        if req.markdown:
            converter.generate_from_markdown(req.markdown, str(output_pdf_path), title=req.title or "Document")
        elif req.html:
            converter.generate_from_html(req.html, str(output_pdf_path))
        elif req.sections and req.rfp_summary:
            converter.generate_proposal_pdf(req.sections, req.rfp_summary, str(output_pdf_path))
        else:
            raise HTTPException(status_code=400, detail="Provide one of: markdown, html, or sections+rfp_summary")

        filename = req.filename or "document.pdf"
        headers = {"Content-Disposition": f"attachment; filename=\"{filename}\""}
        return FileResponse(path=str(output_pdf_path), media_type="application/pdf", filename=filename, headers=headers)
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))