import base64
import os
from pathlib import Path

TMP_INPUT_DIR = Path("/tmp/rfi_inputs")
TMP_OUTPUT_DIR = Path("/tmp/rfi_outputs")

# Ensure directories exist (Cloud Run allows this)
TMP_INPUT_DIR.mkdir(parents=True, exist_ok=True)
TMP_OUTPUT_DIR.mkdir(parents=True, exist_ok=True)


def save_base64_pdf(request_id: str, base64_str: str) -> str:
    """
    Decodes the base64 string and saves it as a PDF in /tmp.
    Returns the path to the saved PDF.
    """
    pdf_bytes = base64.b64decode(base64_str)

    pdf_path = TMP_INPUT_DIR / f"{request_id}.pdf"
    with open(pdf_path, "wb") as f:
        f.write(pdf_bytes)

    return str(pdf_path)


def read_pdf_as_base64(path: str) -> str:
    """
    Reads a PDF file and returns base64-encoded string.
    """
    with open(path, "rb") as f:
        return base64.b64encode(f.read()).decode("utf-8")


def cleanup_temp_files(request_id: str):
    """
    Removes any temp files created for this request.
    Can be called at the end of the FastAPI endpoint.
    """
    for directory in [TMP_INPUT_DIR, TMP_OUTPUT_DIR]:
        file_pdf = directory / f"{request_id}.pdf"
        file_json = directory / f"{request_id}.json"

        if file_pdf.exists():
            file_pdf.unlink()
        if file_json.exists():
            file_json.unlink()
