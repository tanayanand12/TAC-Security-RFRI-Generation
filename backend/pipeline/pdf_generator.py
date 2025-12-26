import logging
from pathlib import Path
import json
from typing import List, Dict, Any, Iterable, Union

from dotenv import load_dotenv
from openai import OpenAI  # kept for signature parity; not used here

from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import inch
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, PageBreak
from reportlab.lib import colors

logger = logging.getLogger(__name__)


class PDFGenerator:
    """Generate a professional PDF from JSON RFI responses (no LLM calls)."""

    def __init__(
        self,
        output_pdf_path="output/rfi_responses/rfi_answers.pdf",
        cache_path="cache/beautified_answers.jsonl",
        model="gpt-4-turbo",
        temperature=0.3,
        max_tokens=500,
    ):
        load_dotenv()
        self.output_pdf_path = output_pdf_path
        self.cache_path = Path(cache_path)
        self.model = model
        self.temperature = temperature
        self.max_tokens = max_tokens

        # Kept for compatibility with your existing code; we do NOT call the client.
       
        try:
            self.client = OpenAI()  # no calls will be made
        except Exception:
            self.client = None

        self._cache = {}
        self._load_cache()  # harmless; does nothing functionally here
        logger.debug(
            "Initialized PDFGenerator output=%s cache=%s model=%s",
            self.output_pdf_path,
            self.cache_path,
            self.model,
        )

        # --- PDF Styles ---
        self.styles = getSampleStyleSheet()
        self.styles.add(
            ParagraphStyle(
                name="Header",
                fontSize=16,
                leading=20,
                alignment=1,  # center
                spaceAfter=20,
                textColor=colors.HexColor("#1A5276"),
                fontName="Helvetica-Bold",
            )
        )
        self.styles.add(
            ParagraphStyle(
                name="Question",
                fontSize=12,
                leading=14,
                spaceAfter=6,
                textColor=colors.HexColor("#003366"),
                fontName="Helvetica-Bold",
            )
        )
        self.styles.add(
            ParagraphStyle(
                name="Answer",
                fontSize=10.5,
                leading=14,
                spaceAfter=10,
                textColor=colors.black,
                fontName="Helvetica",
            )
        )
        self.styles.add(
            ParagraphStyle(
                name="Citation",
                fontSize=9,
                leading=12,
                textColor=colors.HexColor("#555555"),
                spaceBefore=2,
                leftIndent=15,
            )
        )

    # ------------------------------------------------------------------ #
    def _load_cache(self) -> None:
        """No-op placeholder kept for API parity with your older code."""
        try:
            self.cache_path.parent.mkdir(parents=True, exist_ok=True)
            if self.cache_path.exists():
                # We won't actually use cached content (no LLM), but we load safely.
                with self.cache_path.open("r", encoding="utf-8") as f:
                    sum(1 for _ in f)  # Force a read to validate file shape
                logger.debug("Cache file validated at %s", self.cache_path)
        except Exception as exc:
            logger.warning("Failed to validate cache %s: %s", self.cache_path, exc)

    # ------------------------------------------------------------------ #
    def _on_page_footer(self, canvas, doc):
        """Draw a small page number footer."""
        page = canvas.getPageNumber()
        canvas.setFont("Helvetica", 9)
        canvas.setFillColor(colors.grey)
        canvas.drawRightString(A4[0] - 40, 20, f"Page {page}")

    # ------------------------------------------------------------------ #
    def _iter_entries(self, path: Union[str, Path]) -> List[Dict[str, Any]]:
        """Load entries from .json (list) or .jsonl (one object per line)."""
        p = Path(path)
        if not p.exists():
            logger.error("JSON source missing at %s", p)
            raise FileNotFoundError(f"JSON file not found: {p}")

        logger.debug("Loading RFI entries from %s", p)
        if p.suffix.lower() == ".jsonl":
            rows = []
            with p.open("r", encoding="utf-8") as f:
                for line in f:
                    if line.strip():
                        rows.append(json.loads(line))
            logger.debug("Loaded %s entries from %s", len(rows), p)
            return rows

        # .json
        data = json.loads(p.read_text(encoding="utf-8"))
        entries: List[Dict[str, Any]]
        if isinstance(data, dict):
            # if a dict is provided, try common keys
            if "items" in data and isinstance(data["items"], list):
                entries = data["items"]
            else:
                entries = [data]
        else:
            entries = list(data)
        logger.debug("Loaded %s entries from %s", len(entries), p)
        return entries

    # ------------------------------------------------------------------ #
    @staticmethod
    def _format_citations(cites: Any) -> str:
        """
        Turn citations field into a single human-friendly line.
        Supports list[str] or list[dict] with keys like 'source', 'page', 'url'.
        """
        if not cites:
            return ""

        parts: List[str] = []
        if isinstance(cites, (list, tuple)):
            for c in cites:
                if isinstance(c, str):
                    parts.append(c.strip())
                elif isinstance(c, dict):
                    src = str(c.get("source", "")).strip()
                    page = c.get("page")
                    url = str(c.get("url", "")).strip()
                    piece = src
                    if page not in (None, "", "?"):
                        piece += f" (p{page})"
                    if url:
                        piece += f" – {url}"
                    if piece:
                        parts.append(piece)
        else:
            # Fallback: dump whatever it is
            parts.append(str(cites))

        return "; ".join([p for p in parts if p])

    # ------------------------------------------------------------------ #
    def generate_from_json(
        self,
        json_path: str,
        title: str = "RFI Response Report",
        break_every: int = 6,
    ):
        """
        Render a simple, clean PDF in the order:
        Question
        Citations
        Answer
        """
        logger.info("Generating PDF from %s", json_path)
        entries = self._iter_entries(json_path)
        Path(self.output_pdf_path).parent.mkdir(parents=True, exist_ok=True)
        if not entries:
            logger.warning("No entries found in %s; PDF will contain header only", json_path)

        doc = SimpleDocTemplate(
            self.output_pdf_path,
            pagesize=A4,
            rightMargin=50,
            leftMargin=50,
            topMargin=50,
            bottomMargin=50,
        )

        story: List[Any] = []
        story.append(Paragraph(title, self.styles["Header"]))
        story.append(Paragraph(f"Total Questions: {len(entries)}", self.styles["Citation"]))
        story.append(Spacer(1, 0.3 * inch))

        for i, entry in enumerate(entries, start=1):
            q = (entry.get("question") or "").strip()
            a = (entry.get("answer") or "").strip()
            cites = entry.get("citations")

            # Question
            story.append(Paragraph(f"Q{i}. {q}", self.styles["Question"]))

            # Citations (if present), BEFORE Answer
            cites_text = self._format_citations(cites)
            if cites_text:
                story.append(Paragraph(f"Citations: {cites_text}", self.styles["Citation"]))

            # Answer
            formatted_a = (a or "[No answer provided]").replace("\n", "<br/>")
            story.append(Paragraph(formatted_a, self.styles["Answer"]))

            story.append(Spacer(1, 0.18 * inch))
            if break_every and (i % break_every == 0):
                story.append(PageBreak())

        doc.build(story, onFirstPage=self._on_page_footer, onLaterPages=self._on_page_footer)
        logger.info(
            "PDF written to %s with %s entries",
            self.output_pdf_path,
            len(entries),
        )
