# TAC Security RFRI Generation

This repository contains a full-stack application for generating security-related RFRI (Request for Funding / Request for Information) proposals.

## Structure

- `backend/` - Python FastAPI backend, database models, prompts, and processing pipeline.
- `frontend/` - JavaScript/React frontend app.

## Prepare for GitHub

This repo is configured for upload with generated artifacts excluded from version control.

## Setup

### Backend

1. Create a Python environment:
   - `python -m venv .venv`
   - `.\.venv\Scripts\Activate`
2. Install dependencies:
   - `pip install -r backend/requirements.txt`
3. Run the backend service:
   - `python backend/main.py`

### Frontend

1. Install dependencies:
   - `cd frontend`
   - `npm install`
2. Start the frontend:
   - `npm run dev`

## Notes

- `backend/cache/`, `backend/indexes/`, `backend/output/`, `backend/tmp/`, and `backend/uploads/` are generated runtime data and should not be committed.
- The repository already has a `origin` remote configured for GitHub.
