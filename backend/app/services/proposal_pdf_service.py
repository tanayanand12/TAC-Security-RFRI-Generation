"""
Comprehensive PDF generator for proposal documents.
Generates professional government proposals with all 13 sections.
"""

import logging
from pathlib import Path
from typing import Dict, Any, List
from datetime import datetime

from reportlab.lib.pagesizes import letter
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import inch
from reportlab.lib import colors
from reportlab.platypus import (
    SimpleDocTemplate,
    Paragraph,
    Spacer,
    PageBreak,
    Table,
    TableStyle,
    KeepTogether
)
from reportlab.lib.enums import TA_CENTER, TA_LEFT, TA_RIGHT

logger = logging.getLogger(__name__)


class ProposalPDFGenerator:
    """Generate professional PDF proposals with all required sections."""
    
    def __init__(self, output_path: str):
        self.output_path = output_path
        self.styles = self._create_styles()
    
    def _create_styles(self):
        """Create custom styles for proposal."""
        styles = getSampleStyleSheet()
        
        # Cover page title
        styles.add(ParagraphStyle(
            name='CoverTitle',
            fontSize=24,
            leading=30,
            alignment=TA_CENTER,
            spaceAfter=20,
            textColor=colors.HexColor("#1A5276"),
            fontName="Helvetica-Bold"
        ))
        
        # Section headers
        styles.add(ParagraphStyle(
            name='SectionHeader',
            fontSize=16,
            leading=20,
            spaceBefore=20,
            spaceAfter=12,
            textColor=colors.HexColor("#003366"),
            fontName="Helvetica-Bold"
        ))
        
        # Subsection headers
        styles.add(ParagraphStyle(
            name='SubsectionHeader',
            fontSize=13,
            leading=16,
            spaceBefore=12,
            spaceAfter=8,
            textColor=colors.HexColor("#004080"),
            fontName="Helvetica-Bold"
        ))
        
        # Body text
        styles.add(ParagraphStyle(
            name='ProposalBody',
            fontSize=11,
            leading=15,
            spaceAfter=10,
            alignment=TA_LEFT,
            fontName="Helvetica"
        ))
        
        # Question text
        styles.add(ParagraphStyle(
            name='Question',
            fontSize=11,
            leading=14,
            spaceBefore=8,
            spaceAfter=4,
            textColor=colors.HexColor("#003366"),
            fontName="Helvetica-Bold"
        ))
        
        # Citation
        styles.add(ParagraphStyle(
            name='Citation',
            fontSize=9,
            leading=12,
            textColor=colors.HexColor("#666666"),
            leftIndent=15,
            spaceBefore=2
        ))
        
        return styles
    
    def generate_proposal(
        self,
        sections: Dict[str, Any],
        rfp_summary: Dict[str, Any],
        metadata: Dict[str, Any]
    ):
        """
        Generate complete proposal PDF with all 13 sections.
        
        Args:
            sections: All proposal sections data
            rfp_summary: RFP summary from Agent 1
            metadata: Processing metadata
        """
        Path(self.output_path).parent.mkdir(parents=True, exist_ok=True)
        
        doc = SimpleDocTemplate(
            self.output_path,
            pagesize=letter,
            rightMargin=0.75*inch,
            leftMargin=0.75*inch,
            topMargin=0.75*inch,
            bottomMargin=0.75*inch
        )
        
        story = []
        
        # Cover Page
        story.extend(self._create_cover_page(rfp_summary))
        story.append(PageBreak())
        
        # Table of Contents
        story.extend(self._create_table_of_contents())
        story.append(PageBreak())
        
        # Section 1: Cover Note
        story.extend(self._create_cover_note_section(sections.get("cover_note", {})))
        story.append(PageBreak())
        
        # Section 2: Approach & Methodology
        story.extend(self._create_approach_section(sections.get("approach_methodology", {})))
        story.append(PageBreak())
        
        # Section 3: Team
        story.extend(self._create_team_section(sections.get("team", {})))
        story.append(PageBreak())
        
        # Section 4: Past Experience
        story.extend(self._create_past_experience_section(sections.get("past_experience", {})))
        story.append(PageBreak())
        
        # Section 5: Timeline
        story.extend(self._create_timeline_section(sections.get("timeline", {})))
        story.append(PageBreak())
        
        # Section 6: Criteria Response
        story.extend(self._create_criteria_response_section(sections.get("criteria_response", [])))
        story.append(PageBreak())
        
        # Section 7: Cost
        story.extend(self._create_cost_section(sections.get("cost", {})))
        story.append(PageBreak())
        
        # Section 8: Testimonials
        story.extend(self._create_testimonials_section(sections.get("testimonials", [])))
        
        # Section 9: References
        story.extend(self._create_references_section(sections.get("references", [])))
        story.append(PageBreak())
        
        # Section 10: Financial Sustainability
        story.extend(self._create_financial_section(sections.get("financial_sustainability", "")))
        
        # Section 11: Insurance
        story.extend(self._create_insurance_section(sections.get("insurance", "")))
        
        # Section 12: Additional Requirements
        if sections.get("additional_requirements"):
            story.extend(self._create_additional_section(sections.get("additional_requirements", "")))
        
        # Build PDF
        doc.build(story, onFirstPage=self._add_page_number, onLaterPages=self._add_page_number)
        logger.info(f"Proposal PDF generated: {self.output_path}")
    
    def _create_cover_page(self, rfp_summary: Dict[str, Any]) -> List:
        """Create cover page."""
        elements = []
        
        elements.append(Spacer(1, 2*inch))
        elements.append(Paragraph("PROPOSAL RESPONSE", self.styles['CoverTitle']))
        elements.append(Spacer(1, 0.3*inch))
        elements.append(Paragraph(
            rfp_summary.get("title", "Request for Proposal"),
            self.styles['Heading1']
        ))
        elements.append(Spacer(1, 0.5*inch))
        elements.append(Paragraph(
            f"Submitted to: {rfp_summary.get('issuing_agency', 'Government Agency')}",
            self.styles['Normal']
        ))
        elements.append(Spacer(1, 0.2*inch))
        elements.append(Paragraph(
            f"Date: {datetime.now().strftime('%B %d, %Y')}",
            self.styles['Normal']
        ))
        
        return elements
    
    def _create_table_of_contents(self) -> List:
        """Create table of contents."""
        elements = []
        elements.append(Paragraph("TABLE OF CONTENTS", self.styles['SectionHeader']))
        elements.append(Spacer(1, 0.2*inch))
        
        toc_items = [
            "1. Cover Note",
            "2. Approach & Methodology",
            "3. Relevant Team",
            "4. Relevant Past Experience",
            "5. Timeline",
            "6. Criteria Response",
            "7. Cost Breakdown",
            "8. Past Testimonials",
            "9. References",
            "10. Financial Sustainability",
            "11. Insurance",
            "12. Additional Requirements"
        ]
        
        for item in toc_items:
            elements.append(Paragraph(item, self.styles['Normal']))
            elements.append(Spacer(1, 0.1*inch))
        
        return elements
    
    def _create_cover_note_section(self, cover_note: Dict[str, Any]) -> List:
        """Create cover note section."""
        elements = []
        elements.append(Paragraph("1. COVER NOTE", self.styles['SectionHeader']))
        elements.append(Spacer(1, 0.2*inch))
        
        content = cover_note.get("content", "Executive summary pending.")
        elements.append(Paragraph(content, self.styles['ProposalBody']))
        
        return elements
    
    def _create_approach_section(self, approach: Dict[str, Any]) -> List:
        """Create approach & methodology section."""
        elements = []
        elements.append(Paragraph("2. APPROACH & METHODOLOGY", self.styles['SectionHeader']))
        elements.append(Spacer(1, 0.2*inch))
        
        overview = approach.get("overview", "")
        if overview:
            elements.append(Paragraph(overview, self.styles['ProposalBody']))
        
        return elements
    
    def _create_team_section(self, team: Dict[str, Any]) -> List:
        """Create team section."""
        elements = []
        elements.append(Paragraph("3. RELEVANT TEAM", self.styles['SectionHeader']))
        elements.append(Spacer(1, 0.2*inch))
        
        overview = team.get("overview", "")
        elements.append(Paragraph(overview, self.styles['ProposalBody']))
        
        return elements
    
    def _create_past_experience_section(self, experience: Dict[str, Any]) -> List:
        """Create past experience section."""
        elements = []
        elements.append(Paragraph("4. RELEVANT PAST EXPERIENCE", self.styles['SectionHeader']))
        elements.append(Spacer(1, 0.2*inch))
        
        overview = experience.get("overview", "")
        elements.append(Paragraph(overview, self.styles['ProposalBody']))
        
        return elements
    
    def _create_timeline_section(self, timeline: Dict[str, Any]) -> List:
        """Create timeline section."""
        elements = []
        elements.append(Paragraph("5. TIMELINE", self.styles['SectionHeader']))
        elements.append(Spacer(1, 0.2*inch))
        
        overview = timeline.get("overview", "")
        elements.append(Paragraph(overview, self.styles['ProposalBody']))
        
        return elements
    
    def _create_criteria_response_section(self, criteria: List[Dict[str, Any]]) -> List:
        """Create criteria response section in narrative format."""
        elements = []
        elements.append(Paragraph("6. CRITERIA RESPONSE", self.styles['SectionHeader']))
        elements.append(Spacer(1, 0.2*inch))
        
        if criteria:
            for item in criteria:
                req_id = item.get("requirement_id", "")
                req_text = item.get("requirement_text", "")
                response = item.get("response", "")
                status = item.get("status", item.get("compliance_status", "MET"))
                
                # Requirement header
                header_text = f"{req_id}: {req_text}"
                elements.append(Paragraph(header_text, self.styles['SubsectionHeader']))
                elements.append(Spacer(1, 0.1*inch))
                
                # Narrative response
                elements.append(Paragraph(response, self.styles['ProposalBody']))
                elements.append(Spacer(1, 0.1*inch))
                
                # Status
                status_text = f"Compliance Status: {status}"
                elements.append(Paragraph(status_text, self.styles['ProposalBody']))
                elements.append(Spacer(1, 0.15*inch))
        
        return elements
    
    def _create_cost_section(self, cost: Dict[str, Any]) -> List:
        """Create cost breakdown section."""
        elements = []
        elements.append(Paragraph("7. COST BREAKDOWN", self.styles['SectionHeader']))
        elements.append(Spacer(1, 0.2*inch))
        
        total = cost.get("total_cost", "TBD")
        elements.append(Paragraph(f"Total Cost: {total}", self.styles['ProposalBody']))
        
        return elements
    
    def _create_testimonials_section(self, testimonials: List[Dict[str, Any]]) -> List:
        """Create testimonials section."""
        elements = []
        elements.append(Paragraph("8. PAST TESTIMONIALS", self.styles['SectionHeader']))
        elements.append(Spacer(1, 0.2*inch))
        
        for t in testimonials:
            elements.append(Paragraph(
                f"\"{t.get('testimonial_text', '')}\" - {t.get('client_name', '')}",
                self.styles['ProposalBody']
            ))
            elements.append(Spacer(1, 0.1*inch))
        
        return elements
    
    def _create_references_section(self, references: List[Dict[str, Any]]) -> List:
        """Create references section."""
        elements = []
        elements.append(Paragraph("9. REFERENCES", self.styles['SectionHeader']))
        elements.append(Spacer(1, 0.2*inch))
        
        for ref in references:
            elements.append(Paragraph(
                f"<b>{ref.get('client_name', '')}</b>",
                self.styles['ProposalBody']
            ))
            elements.append(Paragraph(
                f"Contact: {ref.get('contact_person', '')} - {ref.get('contact_email', '')}",
                self.styles['Normal']
            ))
            elements.append(Spacer(1, 0.15*inch))
        
        return elements
    
    def _create_financial_section(self, content: str) -> List:
        """Create financial sustainability section."""
        elements = []
        elements.append(Paragraph("10. FINANCIAL SUSTAINABILITY", self.styles['SectionHeader']))
        elements.append(Spacer(1, 0.2*inch))
        elements.append(Paragraph(content, self.styles['ProposalBody']))
        return elements
    
    def _create_insurance_section(self, content: str) -> List:
        """Create insurance section."""
        elements = []
        elements.append(Paragraph("11. INSURANCE", self.styles['SectionHeader']))
        elements.append(Spacer(1, 0.2*inch))
        elements.append(Paragraph(content, self.styles['ProposalBody']))
        return elements
    
    def _create_additional_section(self, content: str) -> List:
        """Create additional requirements section."""
        elements = []
        elements.append(Paragraph("12. ADDITIONAL REQUIREMENTS", self.styles['SectionHeader']))
        elements.append(Spacer(1, 0.2*inch))
        elements.append(Paragraph(content, self.styles['ProposalBody']))
        return elements
    
    def _add_page_number(self, canvas, doc):
        """Add page number to footer."""
        page = canvas.getPageNumber()
        canvas.saveState()
        canvas.setFont("Helvetica", 9)
        canvas.setFillColor(colors.grey)
        canvas.drawRightString(
            letter[0] - 0.75*inch,
            0.5*inch,
            f"Page {page}"
        )
        canvas.restoreState()

