"""
Browser automation for downloading files from BidPrime.
Uses Playwright to handle authenticated downloads.
"""

import logging
import asyncio
from pathlib import Path
from typing import List, Dict, Any
from playwright.async_api import async_playwright, Page, Browser

logger = logging.getLogger(__name__)


class BidPrimeBrowserDownloader:
    """
    Download files from BidPrime using browser automation.
    
    This handles authentication by logging into BidPrime,
    then downloading files with an authenticated session.
    """
    
    def __init__(
        self,
        bidprime_email: str,
        bidprime_password: str,
        download_dir: str = "uploads/bidprime_rfis"
    ):
        self.bidprime_email = bidprime_email
        self.bidprime_password = bidprime_password
        self.download_dir = Path(download_dir)
        self.download_dir.mkdir(parents=True, exist_ok=True)
    
    async def download_files(self, download_links: List[str]) -> List[Dict[str, Any]]:
        """
        Download files from BidPrime using browser automation.
        
        Args:
            download_links: List of BidPrime download URLs
            
        Returns:
            List of downloaded file info
        """
        results = []
        
        async with async_playwright() as p:
            # Launch browser (headless=False to see what's happening during setup)
            browser = await p.chromium.launch(
                headless=False,  # Set to True once working
                downloads_path=str(self.download_dir)
            )
            
            try:
                # Create context with download settings
                context = await browser.new_context(
                    accept_downloads=True,
                    viewport={"width": 1280, "height": 720}
                )
                
                page = await context.new_page()
                
                # Login to BidPrime
                logger.info("Logging into BidPrime...")
                await self._login_to_bidprime(page)
                
                # Download each file
                for link in download_links:
                    try:
                        file_info = await self._download_single_file(page, link)
                        if file_info:
                            results.append(file_info)
                    except Exception as e:
                        logger.error(f"Error downloading {link}: {e}")
                        continue
                
                await context.close()
                
            finally:
                await browser.close()
        
        logger.info(f"Downloaded {len(results)} files successfully")
        return results
    
    async def _login_to_bidprime(self, page: Page):
        """
        Login to BidPrime.
        
        TODO: Update selectors after inspecting BidPrime login page.
        """
        try:
            # Navigate to login page
            await page.goto("https://www.bidprime.com/login", wait_until="networkidle")
            
            # Wait for page to load
            await page.wait_for_timeout(2000)
            
            # BidPrime login form selectors (from inspection)
            # Email input is inside div with class "type-email"
            await page.fill('.type-email input', self.bidprime_email)
            logger.info("✓ Filled email")
            
            # Password input is inside div with class "type-password"  
            await page.fill('.type-password input', self.bidprime_password)
            logger.info("✓ Filled password")
            
            # Submit button
            await page.click('button[type="submit"]')
            logger.info("✓ Clicked submit")
            
            # Wait for login to complete
            await page.wait_for_timeout(3000)
            
            # Check if login successful (look for dashboard or profile element)
            # TODO: Update this check based on actual BidPrime UI
            current_url = page.url
            if "login" not in current_url.lower():
                logger.info("✅ Successfully logged into BidPrime")
            else:
                raise Exception("Login may have failed - still on login page")
            
        except Exception as e:
            logger.error(f"Error logging into BidPrime: {e}")
            # Take screenshot for debugging
            await page.screenshot(path="bidprime_login_error.png")
            raise
    
    async def _download_single_file(self, page: Page, download_url: str) -> Dict[str, Any]:
        """
        Download a single file from BidPrime.
        
        Args:
            page: Playwright page with authenticated session
            download_url: BidPrime download URL
            
        Returns:
            File info dict
        """
        try:
            logger.info(f"Downloading from: {download_url}")
            
            # Start waiting for download before clicking
            async with page.expect_download() as download_info:
                # Navigate to download URL (triggers download)
                await page.goto(download_url, wait_until="networkidle")
            
            download = await download_info.value
            
            # Save file
            filename = download.suggested_filename
            file_path = self.download_dir / filename
            await download.save_as(file_path)
            
            file_size = file_path.stat().st_size
            
            logger.info(f"✅ Downloaded: {filename} ({file_size} bytes)")
            
            return {
                "file_name": filename,
                "file_path": str(file_path),
                "file_size": file_size,
                "source_url": download_url
            }
            
        except Exception as e:
            logger.error(f"Error downloading file: {e}")
            return None


# Utility function to inspect BidPrime login page
async def inspect_bidprime_login():
    """
    Helper function to inspect BidPrime login page and find selectors.
    Run this once to get the correct element selectors.
    """
    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=False)
        page = await browser.new_page()
        
        await page.goto("https://www.bidprime.com/login")
        
        print("\n🔍 Inspecting BidPrime login page...")
        print("=" * 60)
        
        # Try to find email input
        email_selectors = [
            'input[type="email"]',
            'input[name="email"]',
            'input[id*="email"]',
            'input[placeholder*="email" i]'
        ]
        
        for selector in email_selectors:
            try:
                element = await page.query_selector(selector)
                if element:
                    print(f"✅ Email input found: {selector}")
                    # Get more details
                    attrs = await element.evaluate("el => ({ id: el.id, name: el.name, placeholder: el.placeholder })")
                    print(f"   Attributes: {attrs}")
            except:
                pass
        
        # Try to find password input
        password_selectors = [
            'input[type="password"]',
            'input[name="password"]',
            'input[id*="password"]'
        ]
        
        for selector in password_selectors:
            try:
                element = await page.query_selector(selector)
                if element:
                    print(f"✅ Password input found: {selector}")
                    attrs = await element.evaluate("el => ({ id: el.id, name: el.name })")
                    print(f"   Attributes: {attrs}")
            except:
                pass
        
        # Try to find submit button
        button_selectors = [
            'button[type="submit"]',
            'button:has-text("Log in")',
            'button:has-text("Sign in")',
            'input[type="submit"]'
        ]
        
        for selector in button_selectors:
            try:
                element = await page.query_selector(selector)
                if element:
                    print(f"✅ Submit button found: {selector}")
                    text = await element.text_content()
                    print(f"   Button text: {text}")
            except:
                pass
        
        print("=" * 60)
        print("\n⏸️  Browser will stay open for 30 seconds for manual inspection...")
        print("   Use browser DevTools (F12) to inspect elements")
        print("   Right-click elements → Inspect to see IDs and classes")
        
        await page.wait_for_timeout(30000)
        await browser.close()


if __name__ == "__main__":
    # Run this to inspect BidPrime login page
    asyncio.run(inspect_bidprime_login())

