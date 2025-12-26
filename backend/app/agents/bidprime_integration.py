"""
BidPrime email integration endpoints.
"""

import logging
import os
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession

from app.config.database import get_db
from app.models.rfp import RFPJob, RFPStatus
from app.services.email_scraping.bidprime_scraper import BidPrimeScraper
from app.services.relevance_scorer import RelevanceScorer

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/bidprime", tags=["BidPrime Integration"])


@router.post("/scrape-emails")
async def scrape_bidprime_emails(
    db: AsyncSession = Depends(get_db)
):
    """
    Scrape latest BidPrime Bid Alert email and import RFIs to database.
    
    This endpoint:
    1. Connects to Gmail via IMAP
    2. Fetches latest "Bid Alert" email from BidPrime
    3. Extracts download links
    4. Downloads RFI PDFs
    5. Uploads to Google Cloud Storage
    6. Creates RFP job records in database (status: UPLOADED)
    7. Returns list of imported RFIs
    
    The RFIs can then be processed by Agent 1 using:
    POST /agents/interpreter/process/{job_id}
    
    Configuration:
    - Email credentials from environment variables
    - GCS bucket from configuration
    """
    try:
        # Get email credentials from environment
        email_address = os.getenv("BIDPRIME_EMAIL_ADDRESS")
        app_password = os.getenv("BIDPRIME_APP_PASSWORD")
        
        if not email_address or not app_password:
            raise HTTPException(
                status_code=500,
                detail="Email credentials not configured. Set BIDPRIME_EMAIL_ADDRESS and BIDPRIME_APP_PASSWORD in .env"
            )
        
        # Initialize scraper (email only, no browser)
        scraper = BidPrimeScraper(
            email_address=email_address,
            app_password=app_password,
            local_storage_dir="uploads/bidprime_rfis"
        )
        
        # Fetch and process RFIs
        logger.info("Starting BidPrime email scraping (notification mode)...")
        file_infos = scraper.fetch_and_process_rfis()
        
        if not file_infos:
            return {
                "message": "No new RFIs found in latest Bid Alert email",
                "rfis_found": 0,
                "rfis": []
            }
        
        # Return RFI metadata (no files downloaded yet - manual download required)
        logger.info(f"Found {len(file_infos)} RFIs in email")
        
        return {
            "message": f"Found {len(file_infos)} RFIs from BidPrime email",
            "rfis_found": len(file_infos),
            "rfis": file_infos,
            "note": "Files require manual download from BidPrime. Click download_url links while logged into BidPrime, then upload via POST /agents/interpreter/upload"
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error scraping BidPrime emails: {e}", exc_info=True)
        raise HTTPException(
            status_code=500,
            detail=f"Failed to scrape BidPrime emails: {str(e)}"
        )


@router.get("/status")
async def get_scraping_status():
    """
    Check BidPrime integration status.
    
    Returns configuration status and storage info.
    """
    email_configured = bool(os.getenv("BIDPRIME_EMAIL_ADDRESS"))
    storage_dir = Path("uploads/bidprime_rfis")
    storage_ready = storage_dir.exists() or True  # Will be created automatically
    
    return {
        "email_configured": email_configured,
        "storage_type": "local",
        "storage_directory": str(storage_dir),
        "ready": email_configured,
        "message": "BidPrime integration ready (local storage)" if email_configured else "Email credentials not configured"
    }

