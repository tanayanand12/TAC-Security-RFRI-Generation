# TAC Security RFRI Frontend

The frontend is a React + Vite application that provides a polished interface for uploading security RFIs, reviewing extracted requirements, and viewing generated proposal outputs.

## Frontend responsibilities

- upload and preview RFI/RFP source documents
- display extracted questions and summarized requirements
- manage proposal generation requests
- preview generated content before export

## Running the frontend

1. Install dependencies
   - `cd frontend`
   - `npm install`
2. Start the development server
   - `npm run dev`

## User experience

The frontend is designed to support a fast, intuitive workflow for bid teams and security operators. It focuses on:

- efficient file upload and document management
- clear visibility into extracted proposal requirements
- seamless connection to the backend AI pipeline

## Notes

- `frontend/node_modules/` is excluded from source control.
- Build artifacts live in `frontend/dist/` or `frontend/build/` and are not committed.
