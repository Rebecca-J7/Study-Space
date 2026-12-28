# 📚 Study Space

> An AI-powered study style quiz app that helps you discover how you learn best — and gives you personalized study strategies to match.

---

## Description

Study Space is a conversational web application powered by Google Gemini on Vertex AI. Users are guided through a structured 5-question VARK-based learning style quiz (Visual, Auditory, Reading/Writing, Kinesthetic). If the combined answers are too vague, the app requests one clarification before scoring.

Based on all quiz responses together, the app generates a personalized learning profile with a visual score breakdown, blended VARK styles, strategies, tools, and Gemini-generated tips tailored to the full score profile. After results are shown, users can ask up to three follow-up questions. The page also includes an interactive focus/break timer.

Built as part of a university lab series (CS180) practicing agent-driven TDD (Test-Driven Development) with a professional 3-tier architecture: interface → engine → storage.

---

## Features

- **Structured 5-question quiz** — guided questions covering all four VARK dimensions
- **One-step confidence check** — vague responses can receive one clarification prompt before scoring
- **Confidence scoring** — responses below 60% confidence are not saved as a profile
- **VARK score breakdown** — visual progress bars for all four learning dimensions
- **Blended style identification** — styles within 10 points of the top score are included
- **Whole-profile strategies** — curated ideas and Gemini tips combine the strongest styles and all four scores
- **Bounded post-results Q&A** — up to three questions per quiz session
- **Focus timer** — interactive 25-minute focus and 5-minute break sessions
- **Responsive quiz workspace** — larger answer area, progress indicator, and clear session states
- **Google Sheets storage** — quiz results saved with session ID and timestamp
- **Duplicate detection** — prevents the same session from being saved twice

---

## Key Paths

| Resource | Path |
|---|---|
| Backend source code | `study-space/src/` |
| Frontend source code | `src/` |
| Tests | `study-space/tests/` |
| Requirement specification | `study-space/FUNCTIONALITY.md` |
| Design document | `study-space/CONTRACT.md` |

---

## Demo Video

> 🎥 [Demo Video](https://drive.google.com/file/d/1Hxd2JQqpCWtOsKix-iMiNQ6nxnH-UJtq/view?usp=sharing)

---

## Project Structure

```
study-space/                        # Root repository
├── study-space/                    # Backend (FastAPI)
│   ├── src/                        # Source code directory
│   │   ├── interface/              # Presentation layer
│   │   │   └── cli.py              # Structured quiz, multi-turn loop, format_response, Q&A
│   │   ├── engine/                 # Logic layer
│   │   │   ├── engine.py           # Tool Use + Reflection + confidence scoring + followup Q&A
│   │   │   └── recommender.py      # Hardcoded + Gemini personalized recommendations
│   │   └── storage/                # Storage layer
│   │       └── storage_handler.py  # Google Sheets integration + duplicate detection
│   ├── api/
│   │   └── main.py                 # FastAPI app entrypoint with quiz endpoints
│   ├── tests/                      # Test directory
│   │   ├── interface/              # 23 interface tests
│   │   ├── engine/                 # 11 engine tests
│   │   └── storage/                # 3 storage tests
│   ├── FUNCTIONALITY.md            # Requirement specification (core functionalities A–D)
│   ├── CONTRACT.md                 # Design document (API contracts and data shapes)
│   ├── AGENT_PROMPTS.md            # Gemini coding agent prompts and guardrails
│   ├── requirements.txt
│   ├── conftest.py
│   ├── pytest.ini
│   ├── Procfile                    # Railway deployment entrypoint
│   ├── agent.py
│   └── .env                        # API keys — never commit this file
└── (frontend — Next.js)            # Frontend source code directory
    ├── src/
    │   ├── app/                    # Next.js App Router pages and API routes
    │   │   └── api/study-space/    # Catch-all proxy route to backend
    │   └── components/             # React components including ChatPopup
    ├── next.config.mjs
    ├── eslint.config.mjs
    ├── package.json
    └── .env.local                  # Frontend env vars — never commit this file
```

---

## Architecture Overview

Study Space follows a strict 3-tier architecture:

```
┌─────────────────────────────────────────────┐
│              Interface Layer                 │
│  src/interface/cli.py · api/main.py          │
│  ChatPopup.tsx (Next.js frontend)            │
│  Collects user input, formats output         │
└─────────────────┬───────────────────────────┘
                  │
┌─────────────────▼───────────────────────────┐
│               Engine Layer                   │
│  src/engine/engine.py                        │
│  Tool Use: Gemini extracts VARK scores       │
│  Reflection: validates scores before saving  │
│  Confidence: flags vague input < 60%         │
│  src/engine/recommender.py                   │
│  Generates hardcoded + Gemini tips           │
└─────────────────┬───────────────────────────┘
                  │
┌─────────────────▼───────────────────────────┐
│               Storage Layer                  │
│  src/storage/storage_handler.py              │
│  Google Sheets via gspread                   │
│  Duplicate session detection                 │
│  Credentials via service account or ADC      │
└─────────────────────────────────────────────┘
```

### API Endpoints

| Endpoint | Method | Description |
|---|---|---|
| `/v1/quiz/start` | POST | Start a new quiz session, returns Q1 |
| `/v1/quiz/answer` | POST | Submit answer, returns next question or result |
| `/v1/quiz/elaborate` | POST | Submit elaboration when confidence is low |
| `/v1/quiz/followup` | POST | Ask up to three follow-up questions after results |
| `/v1/recommendations` | POST | Get VARK-based recommendations |
| `/v1/process_quiz` | POST | Legacy single-turn quiz endpoint |
| `/v1/debug` | GET | Health check for Gemini connection |

---

## Setup Instructions

### Prerequisites

- Python 3.10+
- Node.js 20+
- A Google Cloud project with Gemini Enterprise Agent Platform access
- Application Default Credentials (ADC) configured via `gcloud`
- Anaconda or a Python virtual environment (recommended)

### 1. Clone the Repository

```bash
git clone https://github.com/rebecca-j7/study-space.git
cd study-space
```

---

### Backend Setup

#### 2. Install Python Dependencies

```bash
cd study-space
pip install -r requirements.txt
```

#### 3. Configure Application Default Credentials (ADC)

```bash
gcloud auth application-default login
```

On Windows, run `gcloud.cmd auth application-default login` from PowerShell if the `gcloud` command is blocked by script execution policy.

#### 4. Set Up Backend Environment Variables

Create a `.env` file inside the `study-space/` folder:

```
GOOGLE_CLOUD_PROJECT=your_project_id_here
GOOGLE_CLOUD_LOCATION=us
GOOGLE_SHEET_NAME=StudySpaceResults
```

> ⚠️ Never commit your `.env` file. It is already listed in `.gitignore`.

#### 5. Google Sheets Storage

Place your `service_account.json` credentials file in the `study-space/` folder. This file is excluded from version control via `.gitignore`.

Create a Google Sheet named `StudySpaceResults` and share it with the service account email as an Editor. Add these headers in row 1:

```
session_id | visual | auditory | reading | kinesthetic | timestamp
```

#### 6. Run the CLI

```bash
python -m src.interface.cli
```

#### 7. Run the Backend API

```bash
uvicorn api.main:app --host 0.0.0.0 --port 8001 --reload
```

The backend will be available at `http://localhost:8001`.

---

### Frontend Setup

#### 8. Install Node Dependencies

From the repo root:

```bash
npm install
```

#### 9. Set Up Frontend Environment Variables

Create a `.env.local` file in the repo root:

```
STUDYSPACE_BACKEND=http://localhost:8001
```

For production, set `STUDYSPACE_BACKEND` to your deployed Cloud Run backend URL.

#### 10. Run the Frontend

```bash
npm run dev
```

The app will be available at `http://localhost:3000`.

---

## Running the Tests

```bash
cd study-space
pytest -q
```

Expected output when all tests pass:

```
50 passed in X.XX s
```

**Test coverage by layer:**

| Layer | File | Tests |
|---|---|---|
| API | `tests/test_api.py` | 4 tests |
| Storage | `tests/storage/test_storage.py` | 4 tests |
| Recommender | `tests/engine/test_recommender.py` | 3 tests |
| Engine | `tests/engine/test_engine.py` | 16 tests |
| Interface | `tests/interface/test_interface.py` | 23 tests |
| **Total** | | **50 tests** |

**What is tested:**

- Storage: mocked save and duplicate detection, missing fields, ADC credential fallback
- Engine: VARK extraction, reflection validation, confidence threshold, extraction error reporting, low confidence blocking storage, post-results Q&A
- Interface: all format_response statuses, run_session flow, structured quiz flow, vague answer elaboration loop, post-results Q&A, quit/done handling

The automated tests mock Google Sheets and do not write test rows to your real spreadsheet. To verify the live connection, run a quiz with valid Vertex AI credentials and confirm its result appears in the shared `StudySpaceResults` sheet.

---

## How It Works

```
User clicks "Start Quiz"
    → POST /v1/quiz/start → returns Q1
        → User answers Q1–Q5
            → POST /v1/quiz/answer (×5)
                → After Q5: Gemini extracts VARK scores
                    → Confidence check (threshold: 60%)
                        → If low: POST /v1/quiz/elaborate
                        → If confident: Reflection validates scores
                            → POST to Google Sheets storage
    ← VARK score breakdown with progress bars
    ← Blended learning styles identified (within 10 points of the top score)
    ← Strategies and tools combined across the strongest styles
    ← Gemini personalized tips
        → Post-results Q&A (up to 3 questions)
            → POST /v1/quiz/followup
            ← Gemini answers with style-specific advice
        → User types 'done' → session ends
```

---

## Deployment

Study Space uses two separate services:

| Service | Platform | URL |
|---|---|---|
| Frontend (Next.js) | [Vercel](https://vercel.com) | Auto-deploys on push to `main` |
| Backend (FastAPI) | [Google Cloud Run](https://cloud.google.com/run) | Deploy from `study-space/` |

### Vercel Environment Variables

| Key | Value |
|---|---|
| `STUDYSPACE_BACKEND` | Your Cloud Run service URL |

### Deploy the Backend to Cloud Run

The backend includes a `Dockerfile` and uses the Cloud Run service identity for Google API access; do not upload a service-account JSON key.

1. Install and initialize the [Google Cloud CLI](https://cloud.google.com/sdk/docs/install), authenticate with `gcloud auth login`, and run these commands from the repository's `study-space/` directory. The selected Google Cloud project must have billing enabled.

   ```bash
   gcloud config set project YOUR_PROJECT_ID
   gcloud services enable run.googleapis.com cloudbuild.googleapis.com artifactregistry.googleapis.com aiplatform.googleapis.com sheets.googleapis.com drive.googleapis.com
   gcloud iam service-accounts create study-space-runtime --display-name="Study Space Cloud Run"
   gcloud projects add-iam-policy-binding YOUR_PROJECT_ID --member="serviceAccount:study-space-runtime@YOUR_PROJECT_ID.iam.gserviceaccount.com" --role="roles/aiplatform.user"
   gcloud run deploy study-space-api --source . --region us-central1 --allow-unauthenticated --service-account=study-space-runtime@YOUR_PROJECT_ID.iam.gserviceaccount.com --set-env-vars=GOOGLE_CLOUD_PROJECT=YOUR_PROJECT_ID,GOOGLE_CLOUD_LOCATION=us,GOOGLE_SHEET_NAME=StudySpaceResults
   ```

   Replace every occurrence of `YOUR_PROJECT_ID` with your Google Cloud project ID. The account running `gcloud` needs permission to deploy Cloud Run services and use the runtime service account. In PowerShell on Windows, use `gcloud.cmd` if the `gcloud` command is blocked by script execution policy.

2. Share the `StudySpaceResults` Google Sheet with `study-space-runtime@YOUR_PROJECT_ID.iam.gserviceaccount.com` and grant Editor access. The service identity obtains Sheets credentials through Application Default Credentials.

3. Copy the service URL printed after deployment into Vercel's `STUDYSPACE_BACKEND` environment variable, then redeploy the frontend.

The quiz uses Vertex AI under `GOOGLE_CLOUD_PROJECT`. Calls to Vertex AI may incur separate charges. The `/v1/agent` endpoint also uses `GEMINI_API_KEY`; configure it as a Cloud Run secret if that endpoint is needed.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | Next.js 15, React, Tailwind CSS |
| Backend | FastAPI, Uvicorn |
| AI Engine | Google Gemini (`gemini-3.5-flash` via Vertex AI using the Google Gen AI SDK) |
| Auth | Application Default Credentials (ADC), `google-auth`, service account JSON |
| Storage | Google Sheets (`gspread`) with in-memory session state |
| Testing | `pytest` with mocking via `unittest.mock` |
| Language | Python 3.10+, TypeScript |
| Deployment | Vercel (frontend), Google Cloud Run (backend) |

---

## Author

**[Rebecca Jennings]**
[UCR] — [CS180 Section 001]
[GitHub Profile](https://github.com/Rebecca-J7)
