# TAC Security RFRI Backend

The backend powers the security proposal automation engine. It is implemented in Python with FastAPI and hosts the core AI orchestration, data processing, and semantic search capabilities.

## Backend responsibilities

- ingest and process uploaded RFI/RFP documents
- extract questions and requirements from unstructured documents
- evaluate eligibility and compliance against company data
- build and query semantic indexes for contextual retrieval
- generate proposal sections and assemble final PDF proposals

## Key components

- `backend/app/agents/` — AI workflows for eligibility, relevance, proposal generation, and PDF creation
- `backend/app/prompts/` — prompt templates and structured instructions for each agent task
- `backend/app/services/` — services for indexing, extraction, file handling, and email delivery
- `backend/pipeline/` — document processing, vectorization, and retrieval architecture

## Running the backend

1. Create a Python virtual environment
   - `python -m venv .venv`
   - `.\.venv\Scripts\Activate`
2. Install dependencies
   - `pip install -r requirements.txt`
3. Start the service
   - `python main.py`

## Notes

- Runtime data is stored in `backend/cache/`, `backend/indexes/`, `backend/output/`, and `backend/tmp/`.
- These directories are intended for local runtime artifacts and should not be committed to Git.

## Ideal use cases

- security proposal generation
- RFP/RFI response automation
- semantic retrieval and compliance support
- intelligent bid management and document workflows
