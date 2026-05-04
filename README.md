# TAC Security RFRI Generation

A premium, enterprise-grade automation platform for producing high-impact security proposal responses.

This repository delivers a complete full-stack workflow for security-focused RFIs, RFPs, and procurement proposals. It combines AI orchestration, semantic data indexing, and professional PDF generation to transform raw security documents into polished, submission-ready deliverables.

## What this project delivers

- **Next-level proposal automation** for security RFIs and compliance bids
- **Agentic AI workflows** that extract intent, evaluate eligibility, retrieve context, and generate tailored responses
- **Complete data pipeline** covering upload, analysis, indexing, generation, and output delivery
- **High-value sales positioning** for security teams, system integrators, and bid managers

## Why this matters

Security procurement is complex, time-sensitive, and detail-driven. This project is designed to win those opportunities by turning technical intelligence into persuasive, structured proposals faster than traditional manual workflows.

It is built to demonstrate enterprise-grade automation, with a polished frontend experience and a backend architecture engineered for scalability, reliability, and intelligent decision support.

## Features

- AI-driven question extraction from RFI/RFP documents
- Eligibility and compliance assessment using company and security data
- Semantic retrieval with local index-based knowledge grounding
- Structured proposal section generation and assembly
- Production-ready PDF proposal export

## Architecture overview

- `backend/`
  - Python FastAPI service
  - AI agent modules, prompt orchestration, and business logic
  - semantic search, extraction pipeline, and PDF generation
- `frontend/`
  - React + Vite user interface
  - upload, review, and proposal preview workflow
- `README.md`
  - product narrative, setup guidance, and deployment notes

## Installation

### Backend

1. Create and activate the Python virtual environment
   - `python -m venv .venv`
   - `.\.venv\Scripts\Activate`
2. Install backend dependencies
   - `pip install -r backend/requirements.txt`
3. Run the backend service
   - `python backend/main.py`

### Frontend

1. Install frontend dependencies
   - `cd frontend`
   - `npm install`
2. Start the frontend
   - `npm run dev`

## Runtime data guidance

This repository is configured to exclude runtime artifacts from source control.

- `backend/cache/`
- `backend/indexes/`
- `backend/output/`
- `backend/tmp/`
- `backend/uploads/`
- `frontend/node_modules/`
- `frontend/dist/`
- `frontend/build/`

## Use cases

- Accelerate security proposal creation for government and commercial bids
- Demonstrate AI-enabled RFP response automation in security programs
- Build investor-grade presentations for procurement and compliance tooling
- Prototype a secure, high-value AI workflow for enterprise sourcing teams

## Business value

This repository is a strategic showcase for security proposal automation. It is ideal for teams that want to demonstrate how modern AI and data workflows can reduce bid turnaround time while improving response quality and consistency.
