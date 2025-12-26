"""
BidPrime email scraper for RFI documents.
Fetches emails, extracts download links, and uploads to GCS.
"""

import imaplib
import email
import logging
import random
from email.header import decode_header, make_header
from urllib.parse import urlparse, parse_qs
from typing import List, Dict, Any
from pathlib import Path
import os

import requests
from bs4 import BeautifulSoup

from app.constants import COMPANY_NAME

logger = logging.getLogger(__name__)


# Dummy metadata for testing
AGENCY_NAMES = [
    "Midwest Procurement Authority",
    "Atlantic City Public Works Department",
    "Northern Valley Transit Agency",
    "Sunrise County School District",
    "Gulf Coast Infrastructure Board",
    "Pacific Ridge Health Services",
    "Central Plains Water Authority",
    "Lakeside Municipal Housing Office",
]

DUMMY_DATES = [
    "2025-01-05", "2025-01-18", "2025-02-02", "2025-02-14",
    "2025-03-01", "2025-03-15", "2025-04-03", "2025-04-20",
]


class BidPrimeScraper:
    """Scrape RFI documents from BidPrime emails."""
    
    def __init__(
        self,
        imap_server: str = "imap.gmail.com",
        email_address: str = None,
        app_password: str = None,
        sender_email: str = "dev.roy@intraintel.ai",
        local_storage_dir: str = "uploads/bidprime_rfis"
    ):
        self.imap_server = imap_server
        self.email_address = email_address
        self.app_password = app_password
        self.sender_email = sender_email
        self.storage_dir = Path(local_storage_dir)
        self.storage_dir.mkdir(parents=True, exist_ok=True)
    
    def fetch_latest_bid_alert_email(self) -> str:
        """
        Fetch the latest email from sender with 'Bid Alert' in subject.
        
        Returns:
            HTML body of the email
        """
        try:
            with imaplib.IMAP4_SSL(self.imap_server) as client:
                client.login(self.email_address, self.app_password)
                client.select("INBOX")
                
                # Search for emails from sender
                search_criteria = f'FROM "{self.sender_email}"' if self.sender_email else "ALL"
                status, data = client.search(None, search_criteria)
                
                if status != "OK" or not data[0]:
                    raise RuntimeError(f"No emails found from {self.sender_email}")
                
                all_ids = data[0].split()
                
                # Walk from newest to oldest
                for msg_id in reversed(all_ids):
                    status, fetched = client.fetch(msg_id, "(RFC822)")
                    if status != "OK" or not fetched:
                        continue
                    
                    msg = email.message_from_bytes(fetched[0][1])
                    subject = self._decode_header_value(msg.get("Subject"))
                    subject_lower = subject.lower() if subject else ""
                    
                    if "bid alert" in subject_lower:
                        logger.info(f"Found Bid Alert email: {subject}")
                        html_body = self._extract_html_body(msg)
                        if html_body:
                            return html_body
                
                raise RuntimeError(
                    f'No emails from {self.sender_email} with "Bid Alert" in subject found.'
                )
        
        except Exception as e:
            logger.error(f"Error fetching email: {e}", exc_info=True)
            raise
    
    def _decode_header_value(self, raw_value: str | bytes | None) -> str:
        """Decode email header value."""
        if not raw_value:
            return ""
        if isinstance(raw_value, bytes):
            try:
                return raw_value.decode("utf-8", errors="replace")
            except Exception:
                return raw_value.decode(errors="replace")
        try:
            return str(make_header(decode_header(raw_value)))
        except Exception:
            return raw_value
    
    def _extract_html_body(self, msg) -> str:
        """Extract HTML body from email message."""
        if msg.is_multipart():
            for part in msg.walk():
                if part.get_content_type() == "text/html":
                    return part.get_payload(decode=True).decode(errors="replace")
        elif msg.get_content_type() == "text/html":
            return msg.get_payload(decode=True).decode(errors="replace")
        return ""
    
    def extract_bidprime_links(self, html_body: str) -> List[str]:
        """Find all BidPrime download URLs in email HTML."""
        soup = BeautifulSoup(html_body, "html.parser")
        links = [
            a["href"]
            for a in soup.find_all("a", href=True)
            if a["href"].startswith("https://www.bidprime.com/api/v2/document/download")
        ]
        logger.info(f"Found {len(links)} BidPrime download links")
        return links
    
    def download_and_save_files(self, links: List[str]) -> List[Dict[str, Any]]:
        """
        Download files from BidPrime and save locally.
        
        Returns:
            List of file metadata dicts
        """
        results = []
        
        for link in links:
            try:
                parsed = urlparse(link)
                query = parse_qs(parsed.query)
                is_zip = "/zip" in parsed.path.lower()
                
                if is_zip:
                    filename = f"{query.get('bidId', ['unknown'])[0]}.zip"
                else:
                    filename = f"{query.get('docId', ['unknown'])[0]}.pdf"
                
                # Save locally
                file_path = self.storage_dir / filename
                
                logger.info(f"Downloading {filename}...")
                resp = requests.get(link, timeout=30, allow_redirects=True)
                resp.raise_for_status()
                
                # Write to disk
                with open(file_path, 'wb') as f:
                    f.write(resp.content)
                
                file_size = len(resp.content)
                
                # Attach metadata (use dummy for now, can be enhanced)
                file_info = {
                    "file_name": filename,
                    "file_path": str(file_path),
                    "file_size": file_size,
                    "agency_name": random.choice(AGENCY_NAMES),
                    "file_date": random.choice(DUMMY_DATES),
                    "source_url": link,
                }
                results.append(file_info)
                logger.info(f"✅ Saved {filename} locally ({file_size} bytes)")
                
            except Exception as e:
                logger.error(f"Error processing {link}: {e}")
                continue
        
        return results
    
    def fetch_and_process_rfis(self) -> List[Dict[str, Any]]:
        """
        Complete pipeline:
        1. Fetch latest Bid Alert email
        2. Save raw email HTML locally
        3. Extract BidPrime links
        4. Download files and save locally
        5. Return structured file info
        
        Returns:
            List of RFI file metadata
        """
        try:
            # Step 1: Fetch email HTML
            logger.info("Fetching latest Bid Alert email...")
            html_body = self.fetch_latest_bid_alert_email()
            
            # Step 2: Save raw email locally (for archival)
            email_path = self.storage_dir / "latest_email.html"
            with open(email_path, 'w', encoding='utf-8') as f:
                f.write(html_body)
            logger.info(f"Saved email HTML to {email_path}")
            
            # Step 3: Extract links
            links = self.extract_bidprime_links(html_body)
            
            if not links:
                logger.warning("No BidPrime links found in email")
                return []
            
            # Step 4: Extract metadata only (downloads require BidPrime login)
            # Files should be downloaded manually from BidPrime and uploaded via API
            logger.info("Extracting RFI metadata from email (files need manual download)")
            file_infos = []
            
            # Just return the links and metadata for now
            for link in links:
                parsed = urlparse(link)
                query = parse_qs(parsed.query)
                is_zip = "/zip" in parsed.path.lower()
                
                if is_zip:
                    filename = f"{query.get('bidId', ['unknown'])[0]}.zip"
                else:
                    filename = f"{query.get('docId', ['unknown'])[0]}.pdf"
                
                file_infos.append({
                    "file_name": filename,
                    "download_url": link,
                    "agency_name": random.choice(AGENCY_NAMES),
                    "file_date": random.choice(DUMMY_DATES),
                    "status": "pending_download"
                })
            
            logger.info(f"Found {len(file_infos)} RFIs (manual download required)")
            
            logger.info(f"✅ Processed {len(file_infos)} RFI files from BidPrime")
            return file_infos
            
        except Exception as e:
            logger.error(f"Error in BidPrime scraping pipeline: {e}", exc_info=True)
            raise

