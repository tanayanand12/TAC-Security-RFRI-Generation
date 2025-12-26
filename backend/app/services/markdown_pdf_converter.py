"""
Markdown to PDF converter with professional styling.
Uses markdown2 for parsing and weasyprint for PDF generation.
"""

import logging
from pathlib import Path
from typing import Dict, Any
from datetime import datetime
import markdown2
from weasyprint import HTML, CSS

logger = logging.getLogger(__name__)


class MarkdownPDFConverter:
    """Convert Markdown proposal to professional PDF."""
    
    def __init__(self, css_path: str = "app/templates/proposal_style.css"):
        self.css_path = css_path
    
    def generate_proposal_pdf(
        self,
        sections: Dict[str, Any],
        rfp_summary: Dict[str, Any],
        output_path: str
    ):
        """
        Generate PDF from Markdown sections.
        
        Args:
            sections: Dictionary of all proposal sections (in Markdown)
            rfp_summary: RFP summary data
            output_path: Where to save the PDF
        """
        try:
            logger.info("Generating proposal PDF from Markdown...")
            
            # 1. Build complete Markdown document
            markdown_content = self._build_markdown_document(sections, rfp_summary)
            
            # 2. Convert Markdown to HTML
            html_content = self._markdown_to_html(markdown_content, rfp_summary)
            
            # 3. Generate PDF with styling
            self._html_to_pdf(html_content, output_path)
            
            logger.info(f"✅ PDF generated successfully: {output_path}")
            
        except Exception as e:
            logger.error(f"Error generating PDF: {e}", exc_info=True)
            raise
    
    def _build_markdown_document(
        self,
        sections: Dict[str, Any],
        rfp_summary: Dict[str, Any]
    ) -> str:
        """Build complete Markdown document from sections."""
        md_parts = []
        
        # Cover page
        md_parts.append(self._create_cover_page_markdown(rfp_summary))
        md_parts.append("\n\n<div class='page-break'></div>\n\n")
        
        # Table of Contents
        md_parts.append("# Table of Contents\n\n")
        md_parts.append("1. Cover Note\n")
        md_parts.append("2. Approach & Methodology\n")
        md_parts.append("3. Relevant Team\n")
        md_parts.append("4. Relevant Past Experience\n")
        md_parts.append("5. Timeline\n")
        md_parts.append("6. Criteria Response\n")
        md_parts.append("7. Cost Breakdown\n")
        md_parts.append("8. Past Testimonials\n")
        md_parts.append("9. References\n")
        md_parts.append("10. Financial Sustainability\n")
        md_parts.append("11. Insurance\n")
        if sections.get("additional_requirements"):
            md_parts.append("12. Additional Requirements\n")
        md_parts.append("\n\n<div class='page-break'></div>\n\n")
        
        # Section 1: Cover Note (content already has headers from LLM)
        cover_note = sections.get("cover_note", {})
        md_parts.append("<h1 class='cover-letter'>1. Cover Note</h1>\n\n")
        content = cover_note.get("content", "Executive summary pending.")
        # Remove any extra # that LLM might have added
        content = content.replace("# ", "").replace("## ", "").replace("### ", "")
        md_parts.append(content)
        md_parts.append("\n\n<div class='page-break'></div>\n\n")
        
        # Section 2: Approach & Methodology (content already formatted by LLM)
        approach = sections.get("approach_methodology", {})
        md_parts.append("# 2. Approach & Methodology\n\n")
        md_parts.append(approach.get("overview", "Technical approach pending."))
        md_parts.append("\n\n<div class='page-break'></div>\n\n")
        
        # Section 3: Team
        team = sections.get("team", {})
        md_parts.append("# 3. Relevant Team\n\n")
        md_parts.append(team.get("overview", "Team information pending."))
        md_parts.append("\n\n<div class='page-break'></div>\n\n")
        
        # Section 4: Past Experience
        experience = sections.get("past_experience", {})
        md_parts.append("# 4. Relevant Past Experience\n\n")
        md_parts.append(experience.get("overview", "Past experience pending."))
        md_parts.append("\n\n<div class='page-break'></div>\n\n")
        
        # Section 5: Timeline
        timeline = sections.get("timeline", {})
        md_parts.append("# 5. Timeline\n\n")
        md_parts.append(timeline.get("overview", "Timeline pending."))
        md_parts.append("\n\n<div class='page-break'></div>\n\n")
        
        # Section 6: Criteria Response (Narrative Format)
        md_parts.append("# 6. Criteria Response\n\n")
        criteria = sections.get("criteria_response", [])
        if criteria:
            for item in criteria:
                req_id = item.get("requirement_id", "")
                req_text = item.get("requirement_text", "")
                response = item.get("response", "")
                status = item.get("status", item.get("compliance_status", "MET"))
                
                # Format as narrative paragraph
                md_parts.append(f"## {req_id}: {req_text}\n\n")
                md_parts.append(f"{response}\n\n")
                md_parts.append(f"**Compliance Status**: {status}\n\n")
                md_parts.append("---\n\n")
        md_parts.append("\n\n<div class='page-break'></div>\n\n")
        
        # Section 7: Cost
        cost = sections.get("cost", {})
        md_parts.append("# 7. Cost Breakdown\n\n")
        md_parts.append(f"**Total Cost**: {cost.get('total_cost', 'TBD')}\n\n")
        md_parts.append(f"**Pricing Model**: {cost.get('pricing_model', 'TBD')}\n\n")
        
        line_items = cost.get("line_items", [])
        if line_items:
            md_parts.append("| Category | Description | Amount |\n")
            md_parts.append("|----------|-------------|--------|\n")
            for item in line_items:
                md_parts.append(f"| {item.get('category', '')} | {item.get('description', '')} | {item.get('amount', '')} |\n")
        md_parts.append("\n\n<div class='page-break'></div>\n\n")
        
        # Section 8: Testimonials
        md_parts.append("# 8. Past Testimonials\n\n")
        testimonials = sections.get("testimonials", [])
        for t in testimonials:
            md_parts.append(f"> \"{t.get('testimonial_text', '')}\"\n>\n")
            md_parts.append(f"> — **{t.get('client_name', '')}**, {t.get('project', '')}\n\n")
        md_parts.append("\n")
        
        # Section 9: References
        md_parts.append("# 9. References\n\n")
        references = sections.get("references", [])
        for ref in references:
            md_parts.append(f"### {ref.get('client_name', '')}\n\n")
            md_parts.append(f"**Contact**: {ref.get('contact_person', '')}\n\n")
            md_parts.append(f"**Email**: {ref.get('contact_email', '')}\n\n")
            md_parts.append(f"**Phone**: {ref.get('contact_phone', '')}\n\n")
            md_parts.append(f"**Project**: {ref.get('project_description', '')}\n\n")
        md_parts.append("\n<div class='page-break'></div>\n\n")
        
        # Section 10: Financial Sustainability
        md_parts.append("# 10. Financial Sustainability\n\n")
        md_parts.append(sections.get("financial_sustainability", "Financial information pending."))
        md_parts.append("\n\n")
        
        # Section 11: Insurance
        md_parts.append("# 11. Insurance\n\n")
        md_parts.append(sections.get("insurance", "Insurance information pending."))
        md_parts.append("\n\n")
        
        # Section 12: Additional Requirements (if any)
        if sections.get("additional_requirements"):
            md_parts.append("# 12. Additional Requirements\n\n")
            md_parts.append(sections.get("additional_requirements", ""))
        
        return "".join(md_parts)
    
    def _create_cover_page_markdown(self, rfp_summary: Dict[str, Any]) -> str:
        """Create cover page in Markdown."""
        title = rfp_summary.get("title", "Proposal Response")
        agency = rfp_summary.get("issuing_agency", "Government Agency")
        date = datetime.now().strftime("%B %d, %Y")
        company = rfp_summary.get("prepared_by", "[Company Name]")

        # Semantic headings + HTML labels (no markdown), CSS centers and removes underline
        return (
            "<div class='cover-page'>\n\n"
            "<h1 class='cover-title'>PROPOSAL RESPONSE</h1>\n\n"
            f"<h3 class='cover-subtitle'>{title}</h3>\n\n"
            "<div class='cover-info'>\n\n"
            f"<p><strong>Submitted to</strong>: {agency}</p>\n\n"
            f"<p><strong>Date</strong>: {date}</p>\n\n"
            f"<p><strong>Prepared by</strong>: {company}</p>\n\n"
            "</div>\n\n"
            "</div>"
        )
    
    def _markdown_to_html(self, markdown_content: str, rfp_summary: Dict[str, Any]) -> str:
        """Convert Markdown to HTML with metadata."""
        # Convert Markdown to HTML
        html_body = markdown2.markdown(
            markdown_content,
            extras=[
                "tables",
                "fenced-code-blocks",
                "header-ids",
                "strike",
                "task_list",
                "code-friendly"
            ]
        )
        
        # Wrap in full HTML document
        title = rfp_summary.get("title", "Proposal Response")
        
        html_document = f"""<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>{title}</title>
</head>
<body>
{html_body}
</body>
</html>"""
        
        return html_document
    
    def _html_to_pdf(self, html_content: str, output_path: str):
        """Convert HTML to PDF using weasyprint with CSS styling."""
        # Ensure output directory exists
        Path(output_path).parent.mkdir(parents=True, exist_ok=True)
        
        # Load CSS
        css_file = Path(self.css_path)
        if not css_file.exists():
            logger.warning(f"CSS file not found: {self.css_path}, using default styling")
            css = None
        else:
            css = CSS(filename=str(css_file))
        
        # Generate PDF
        # Provide base_url so relative assets resolve
        base_url = str(css_file.parent.resolve()) if css_file.exists() else None
        html = HTML(string=html_content, base_url=base_url)
        if css:
            html.write_pdf(output_path, stylesheets=[css])
        else:
            html.write_pdf(output_path)
        
        logger.info(f"PDF written to: {output_path}")
    
    def generate_proposal_html(
        self,
        sections: Dict[str, Any],
        rfp_summary: Dict[str, Any]
    ) -> str:
        """
        Generate markdown from proposal sections (without PDF conversion).

        Args:
            sections: Dictionary of all proposal sections generated by the LLM
                      as structured HTML (not Markdown). Content is formatted with
                      proper tags, line breaks, highlighted key terms, and readable
                      paragraph separation.
            rfp_summary: RFP summary data used to contextualize and structure
                         the proposal content.

        Returns:
            Complete HTML document as a string with embedded, print-safe CSS.
            The output preserves formatting, improves readability of long
            requirement paragraphs, and is directly compatible with TipTap
            editing and HTML-to-PDF conversion.
        """
        try:
            logger.info("Generating proposal HTML from Markdown...")
            
            # 1. Build complete Markdown document
            markdown_content = self._build_markdown_document(sections, rfp_summary)
            
            # 2. Convert Markdown to HTML
            html_content = self._markdown_to_html(markdown_content, rfp_summary)
            
            logger.info("✅ HTML generated successfully")
            return html_content
        except Exception as e:
            logger.error(f"Error generating HTML: {e}", exc_info=True)
            raise

    def generate_from_markdown(self, markdown_text: str, output_path: str, title: str = "Document"):
        """Public helper to generate a PDF from raw Markdown text."""
        try:
            html_content = self._markdown_to_html(markdown_text, {"title": title})
            self._html_to_pdf(html_content, output_path)
        except Exception as e:
            logger.error(f"Error generating PDF from Markdown: {e}", exc_info=True)
            raise

    def generate_from_html(self, html_text: str, output_path: str):
        """Public helper to generate a PDF directly from an HTML string."""
        try:
            self._html_to_pdf(html_text, output_path)
        except Exception as e:
            logger.error(f"Error generating PDF from HTML: {e}", exc_info=True)
            raise
