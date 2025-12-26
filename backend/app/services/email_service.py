"""
Email service for sending proposals.
"""

import logging
import os
import smtplib
from pathlib import Path
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText
from email.mime.application import MIMEApplication
from typing import Optional
from dotenv import load_dotenv

from app.constants import COMPANY_NAME

load_dotenv()
logger = logging.getLogger(__name__)


class EmailService:
    """Service for sending proposal emails."""
    
    def __init__(self):
        self.smtp_host = os.getenv("SMTP_HOST", "smtp.gmail.com")
        self.smtp_port = int(os.getenv("SMTP_PORT", "587"))
        self.smtp_user = os.getenv("SMTP_USER")
        self.smtp_password = os.getenv("SMTP_PASSWORD")
        self.from_email = os.getenv("SMTP_FROM_EMAIL", self.smtp_user)
        self.from_name = os.getenv("SMTP_FROM_NAME", COMPANY_NAME)
        
        if not self.smtp_user or not self.smtp_password:
            raise ValueError("SMTP credentials not configured. Set SMTP_USER and SMTP_PASSWORD in .env")
    
    async def send_proposal(
        self,
        to_email: str | list[str],
        rfp_title: str,
        proposal_pdf_path: str,
        agency_name: Optional[str] = None,
        additional_message: Optional[str] = None
    ) -> bool:
        """
        Send proposal via email with PDF attachment.
        
        Args:
            to_email: Recipient email address
            rfp_title: RFP title for subject line
            proposal_pdf_path: Path to proposal PDF file
            agency_name: Agency name for personalization
            additional_message: Optional custom message
            
        Returns:
            True if sent successfully
        """
        try:
            # Handle multiple recipients
            if isinstance(to_email, list):
                recipients = to_email
                to_header = ", ".join(to_email)
            else:
                recipients = [to_email]
                to_header = to_email
            
            # Create message
            message = MIMEMultipart()
            message["From"] = f"{self.from_name} <{self.from_email}>"
            message["To"] = to_header
            message["Subject"] = f"Proposal Response: {rfp_title}"
            
            # Email body
            body = self._create_email_body(rfp_title, agency_name, additional_message)
            message.attach(MIMEText(body, "html"))
            
            # Attach PDF
            pdf_path = Path(proposal_pdf_path)
            if not pdf_path.exists():
                raise FileNotFoundError(f"Proposal PDF not found: {proposal_pdf_path}")
            
            # Check file size (Gmail limit is 25MB)
            file_size = pdf_path.stat().st_size
            file_size_mb = file_size / (1024 * 1024)
            
            if file_size_mb > 25:
                raise ValueError(f"PDF file too large ({file_size_mb:.1f}MB). Gmail limit is 25MB.")
            
            logger.info(f"Attaching PDF ({file_size_mb:.2f}MB)...")
            
            with open(pdf_path, "rb") as f:
                pdf_attachment = MIMEApplication(f.read(), _subtype="pdf")
                pdf_attachment.add_header(
                    "Content-Disposition",
                    "attachment",
                    filename=f"Proposal_{COMPANY_NAME.replace(' ', '_')}.pdf"
                )
                message.attach(pdf_attachment)
            
            # Send email using standard smtplib (more reliable)
            logger.info(f"Sending proposal to {recipients} via {self.smtp_host}:{self.smtp_port}...")
            
            # Use synchronous smtplib with longer timeout
            server = smtplib.SMTP(self.smtp_host, self.smtp_port, timeout=120)
            
            try:
                logger.info("✓ Connected to SMTP server")
                
                server.starttls()
                logger.info("✓ TLS started")
                
                server.login(self.smtp_user, self.smtp_password)
                logger.info("✓ Logged in")
                
                logger.info("Sending message (this may take a moment for large files)...")
                server.send_message(message)
                logger.info(f"✅ Proposal sent successfully to {recipients}")
                
                return True
                
            finally:
                try:
                    server.quit()
                except:
                    pass
            
        except Exception as e:
            logger.error(f"Error sending proposal email: {e}", exc_info=True)
            return False
    
    def _create_email_body(
        self,
        rfp_title: str,
        agency_name: Optional[str],
        additional_message: Optional[str]
    ) -> str:
        """Create HTML email body."""
        agency_text = f"{agency_name}" if agency_name else "your agency"
        
        html = f"""
        <html>
        <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
            <div style="max-width: 600px; margin: 0 auto; padding: 20px;">
                <h2 style="color: #1A5276;">Proposal Submission</h2>
                
                <p>Dear {agency_text} Procurement Team,</p>
                
                <p>
                    {COMPANY_NAME} is pleased to submit our proposal in response to:
                    <strong>{rfp_title}</strong>
                </p>
                
                {f'<p>{additional_message}</p>' if additional_message else ''}
                
                <p>
                    Please find our complete proposal attached as a PDF document. 
                    The proposal includes:
                </p>
                
                <ul>
                    <li>Executive Summary and Cover Letter</li>
                    <li>Technical Approach and Methodology</li>
                    <li>Team Composition and Qualifications</li>
                    <li>Relevant Past Experience</li>
                    <li>Project Timeline</li>
                    <li>Criteria Response</li>
                    <li>Cost Breakdown</li>
                    <li>References and Testimonials</li>
                    <li>Financial and Insurance Documentation</li>
                </ul>
                
                <p>
                    We are confident in our ability to deliver exceptional results and look forward 
                    to the opportunity to serve {agency_text}.
                </p>
                
                <p>
                    Should you have any questions or require additional information, please do not 
                    hesitate to contact us.
                </p>
                
                <p>
                    Thank you for your consideration.
                </p>
                
                <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #ddd;">
                    <p style="margin: 5px 0;"><strong>{COMPANY_NAME}</strong></p>
                    <p style="margin: 5px 0; color: #666;">
                        Email: {self.from_email}<br>
                        Website: www.tacsecurities.com
                    </p>
                </div>
            </div>
        </body>
        </html>
        """
        
        return html

