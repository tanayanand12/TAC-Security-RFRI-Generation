"""
Google Cloud Storage client for uploading RFI documents.
"""

from google.cloud import storage
from pathlib import Path


class GCSClient:
    """
    Simple Google Cloud Storage helper for uploading files.
    """

    def __init__(
        self,
        bucket_name: str,
        service_account_path: str | None = None,
    ):
        if service_account_path is None:
            # Default path relative to this file
            service_account_path = (
                Path(__file__).parent / "service_account_credentials.json"
            )

        self.client = storage.Client.from_service_account_json(
            str(service_account_path)
        )
        self.bucket = self.client.bucket(bucket_name)

    def upload_bytes(self, data: bytes, destination_path: str) -> dict:
        """
        Upload raw bytes to a GCS path like: rfi_scraped/<filename>
        Returns a dict with gs:// URI and a public-style HTTPS URL.
        """
        blob = self.bucket.blob(destination_path)
        blob.upload_from_string(data)

        gcs_uri = f"gs://{self.bucket.name}/{destination_path}"
        public_url = f"https://storage.googleapis.com/{self.bucket.name}/{destination_path}"

        print(f"☁️ Uploaded → {gcs_uri}")
        return {
            "gcs_uri": gcs_uri,
            "public_url": public_url,
        }

    def upload_text(self, text: str, destination_path: str) -> dict:
        """
        Upload UTF-8 text to GCS.
        Returns same metadata dict as upload_bytes.
        """
        return self.upload_bytes(text.encode("utf-8"), destination_path)

