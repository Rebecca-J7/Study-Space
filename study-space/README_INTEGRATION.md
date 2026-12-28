Study Space — Frontend ↔ Backend integration

Overview

This document explains how to run the local FastAPI backend (study-space) and connect it to the Next.js frontend in this repo. The frontend calls the backend through the Next.js proxy at `/api/study-space`; set `STUDYSPACE_BACKEND` when the backend is not running on the default local address.

Prerequisites

- Python 3.10+ and `pip`
- Node.js 18+ and `npm`/`pnpm`/`yarn`
- Google credentials if you want recommendations and Google Sheets saving:
  - `GEMINI_API_KEY` (for the `/v1/agent` endpoint; the quiz uses Vertex AI)
  - `GOOGLE_CLOUD_PROJECT`
  - `service_account.json` file with access to the Google Sheet named `StudySpaceResults`, or Application Default Credentials

Environment

Create a `.env` file in the `study-space/` folder with the following keys (example):

GEMINI_API_KEY=... 
GOOGLE_CLOUD_PROJECT=your-gcp-project
GOOGLE_CLOUD_LOCATION=us
SERVICE_ACCOUNT_FILE=service_account.json

Running the backend API

From the repo root:

```bash
# install Python deps
pip install -r study-space/requirements.txt

# run the FastAPI server (from PowerShell)
$env:PYTHONPATH = 'study-space'; uvicorn study-space.api.main:app --reload --port 8001

# or (bash)
PYTHONPATH=study-space uvicorn study-space.api.main:app --reload --port 8001
```

Running the frontend

From the repo root:

```bash
npm install
npm run dev
```

Using the Next.js API proxy (optional)

You can use the Next.js proxy route to avoid CORS during development. Send POST requests to `/api/study-space/v1/process_quiz` and the route will forward them to the Python server running on `http://localhost:8001`. Set `STUDYSPACE_BACKEND` env var if the Python backend runs elsewhere.

Testing

- Open the web UI, start the quiz, and answer the five prompts. The app asks for one clarification only when the combined answers fall below the 60% confidence threshold. A completed profile allows up to three follow-up questions.
- The page also includes a local focus/break timer; it does not require the backend.

Troubleshooting

- If the backend errors about Google credentials, confirm `SERVICE_ACCOUNT_FILE` path is correct and the `StudySpaceResults` sheet exists.
- If the error says the spreadsheet was not found or returns the old `<Response [200]>` message, make sure `GOOGLE_SHEET_NAME` exactly matches the spreadsheet file title (not its worksheet tab name) and share that spreadsheet with the active Cloud Run service account as an Editor.
- If CORS issues persist using direct fetch, use the Next.js proxy route.

Cloud Run deployment

The backend Dockerfile is in this directory. Deploy from this directory with `gcloud run deploy`; configure `GOOGLE_CLOUD_PROJECT`, `GOOGLE_CLOUD_LOCATION=us`, and `GOOGLE_SHEET_NAME` as Cloud Run environment variables. The quiz uses the `gemini-3.5-flash` model through the Google Gen AI SDK on Vertex AI. Grant the Cloud Run service account the Vertex AI User role and share the `StudySpaceResults` sheet with that account. The storage layer uses Application Default Credentials when no key file or JSON credential secret is configured.

Recommendations combine the learner's strongest styles with the complete score profile. The quiz session allows up to three post-result questions.
