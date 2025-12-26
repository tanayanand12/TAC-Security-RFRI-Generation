"""
File upload and storage service.
"""

import os
import shutil
from pathlib import Path
from typing import Tuple
from uuid import UUID
from fastapi import UploadFile, HTTPException
import logging

logger = logging.getLogger(__name__)


class FileService:
    """Service for handling file uploads and storage."""
    
    # File upload configuration
    UPLOAD_BASE_DIR = Path("uploads/rfps")
    MAX_FILE_SIZE_MB = 50
    ALLOWED_EXTENSIONS = {".pdf", ".docx", ".doc"}
    
    @classmethod
    def validate_file(cls, file: UploadFile) -> None:
        """
        Validate uploaded file.
        
        Args:
            file: Uploaded file
            
        Raises:
            HTTPException: If file is invalid
        """
        # Check file extension
        file_ext = Path(file.filename or "").suffix.lower()
        if file_ext not in cls.ALLOWED_EXTENSIONS:
            raise HTTPException(
                status_code=400,
                detail=f"Invalid file type. Allowed types: {', '.join(cls.ALLOWED_EXTENSIONS)}"
            )
        
        # Check file size (if content_length is available)
        if hasattr(file, 'size') and file.size:
            max_size_bytes = cls.MAX_FILE_SIZE_MB * 1024 * 1024
            if file.size > max_size_bytes:
                raise HTTPException(
                    status_code=400,
                    detail=f"File too large. Maximum size: {cls.MAX_FILE_SIZE_MB}MB"
                )
    
    @classmethod
    async def save_file(cls, file: UploadFile, job_id: UUID) -> Tuple[str, int]:
        """
        Save uploaded file to disk.
        
        Args:
            file: Uploaded file
            job_id: RFP job ID for organizing files
            
        Returns:
            Tuple of (file_path, file_size)
            
        Raises:
            HTTPException: If file save fails
        """
        try:
            # Validate file first
            cls.validate_file(file)
            
            # Create directory for this job
            job_dir = cls.UPLOAD_BASE_DIR / str(job_id)
            job_dir.mkdir(parents=True, exist_ok=True)
            
            # Construct file path
            file_path = job_dir / (file.filename or "document.pdf")
            
            # Save file
            file_size = 0
            with open(file_path, "wb") as buffer:
                # Read file in chunks to handle large files
                chunk_size = 1024 * 1024  # 1MB chunks
                while chunk := await file.read(chunk_size):
                    file_size += len(chunk)
                    buffer.write(chunk)
            
            # Final size check
            max_size_bytes = cls.MAX_FILE_SIZE_MB * 1024 * 1024
            if file_size > max_size_bytes:
                # Delete the file if it's too large
                file_path.unlink()
                raise HTTPException(
                    status_code=400,
                    detail=f"File too large. Maximum size: {cls.MAX_FILE_SIZE_MB}MB"
                )
            
            logger.info(f"File saved: {file_path} ({file_size} bytes)")
            return str(file_path), file_size
            
        except HTTPException:
            raise
        except Exception as e:
            logger.error(f"Error saving file: {e}")
            raise HTTPException(
                status_code=500,
                detail=f"Failed to save file: {str(e)}"
            )
    
    @classmethod
    def delete_file(cls, file_path: str) -> None:
        """
        Delete a file from disk.
        
        Args:
            file_path: Path to file to delete
        """
        try:
            path = Path(file_path)
            if path.exists():
                path.unlink()
                logger.info(f"File deleted: {file_path}")
                
                # Try to remove parent directory if empty
                try:
                    path.parent.rmdir()
                    logger.info(f"Empty directory removed: {path.parent}")
                except OSError:
                    pass  # Directory not empty
        except Exception as e:
            logger.warning(f"Error deleting file {file_path}: {e}")
    
    @classmethod
    def delete_job_directory(cls, job_id: UUID) -> None:
        """
        Delete entire job directory.
        
        Args:
            job_id: RFP job ID
        """
        try:
            job_dir = cls.UPLOAD_BASE_DIR / str(job_id)
            if job_dir.exists():
                shutil.rmtree(job_dir)
                logger.info(f"Job directory deleted: {job_dir}")
        except Exception as e:
            logger.warning(f"Error deleting job directory {job_id}: {e}")
    
    @classmethod
    def get_file_path(cls, job_id: UUID, filename: str) -> Path:
        """
        Get path to a file for a given job.
        
        Args:
            job_id: RFP job ID
            filename: Original filename
            
        Returns:
            Path to file
        """
        return cls.UPLOAD_BASE_DIR / str(job_id) / filename
    
    @classmethod
    def file_exists(cls, file_path: str) -> bool:
        """
        Check if file exists.
        
        Args:
            file_path: Path to check
            
        Returns:
            True if file exists
        """
        return Path(file_path).exists()

