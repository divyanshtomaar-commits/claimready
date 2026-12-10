# ClaimReady — AI-Assisted Medical Billing Claims Preparation Platform

[![Live Demo](https://img.shields.io/badge/Live%20Demo-Firebase%20Hosting-9BFF70?style=flat-square)](https://claimready-ai-ops-2026.web.app)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg?style=flat-square)](./LICENSE)

**Live Demo (Firebase Hosting):** https://claimready-ai-ops-2026.web.app

**ClaimReady** is a responsive SaaS prototype designed for medical billing specialists, claims preparation teams, insurance documentation reviewers, and operations managers.

- **Workflow Baseline & Goal:** Manual medical billing claim preparation and cross-document verification currently takes an estimated **5–6 hours per complex claim**. ClaimReady is designed to investigate reducing preparation time toward **1–2 hours** through measured testing—without claiming unmeasured results or replacing human judgment.
- **Human-in-the-Loop Guarantee:** ClaimReady automates document ingestion, classification, OCR extraction, schema mapping, and deterministic validation while requiring explicit human verification before marking any claim ready. It never autonomously approves, denies, or determines insurance coverage, and uses **100% synthetic sample data** clearly labeled as simulated/demo output.

---

## Key Features

- **Document Ingestion & Simulated OCR** (`src/modules/ocrModule.js`): Validates file types (`.PDF`, `.JPG`, `.PNG`) and size limits (15 MB), classifies documents (`UB-04`, `CMS-1500`, Discharge Summaries, Operative Reports, Payer Cards), and generates structured OCR output.
- **Schema Mapping with Provenance** (`src/modules/extractionModule.js`): Maps OCR lines and tables into the ClaimReady schema with per-field confidence scores and source-document provenance.
- **Deterministic Validation Engine** (`src/modules/validationEngine.js` & `backend/services/validation_service.py`): Checks for missing required fields, conflicting dates/IDs, billing total arithmetic mismatches, and duplicate documents.
- **Two-Column Human Review Workspace** (`src/app.js` & `src/modules/reviewManager.js`): 6 collapsible field groups paired with a sticky source document viewer, supporting inline edits (`Save`, `Verify`, `Mark Claim Reviewed`), an immutable audit trail, and JSON/Markdown report export.
- **Provider-Agnostic AI Model Router** (`src/modules/modelRouter.js` & `backend/services/model_router.py`): Supports Local Ollama (default where practical), Gemini, Anthropic Claude, and OpenAI, with explicit unavailable statuses and clearly labeled demo fallbacks.
- **Dark & Light Theme Support**: Persistent theme toggle backed by `<meta name="color-scheme">`, CSS `light-dark()`, and `localStorage`.

---

## Workflow Architecture

```mermaid
flowchart LR
    A[Upload Documents<br/>PDF / JPG / PNG] --> B[Classify & OCR<br/>ocrModule]
    B --> C[Schema Extraction<br/>extractionModule]
    C --> D[Deterministic Validation<br/>validationEngine]
    D --> E[Human Review Queue<br/>Save / Verify / Audit]
    E --> F[Export Report<br/>JSON / Markdown]
```

---

## Visual Design System

- **Primary:** Obsidian Black (`#090B0A`)
- **Secondary:** Deep Charcoal (`#171A18`) & restrained Supporting Violet (`#29233D`)
- **Interaction Accent:** Glass Neon Green (`#9BFF70`) — reserved for interactive states (such as primary button edge-fill hover animations) rather than permanent background fills
- **Dark & Light Mode:** Persistent theme toggle in the top bar with FOUC-free initialization in [`index.html`](./index.html)

---

## Project Structure

```text
.
├── index.html                          # Semantic app shell, sidebar navigation, mobile <dialog> drawer
├── firebase.json                       # Firebase Hosting configuration (clean URLs, SPA rewrites)
├── .firebaserc                         # Firebase project alias (claimready-ai-ops-2026)
├── LICENSE                             # MIT License
├── README.md
├── src/
│   ├── app.js                          # Application controller & two-column Claim Review workspace
│   ├── data/
│   │   └── syntheticClaims.js          # 100% synthetic medical billing claims dataset
│   ├── modules/
│   │   ├── apiClient.js                # Frontend API client for backend integration
│   │   ├── extractionModule.js         # OCR-to-schema mapping with confidence & provenance
│   │   ├── modelRouter.js              # Provider-agnostic AI model router (client-side status/fallback)
│   │   ├── ocrModule.js                # File validation, classification, and simulated OCR
│   │   ├── reviewManager.js            # Human review actions, audit trail, JSON/Markdown export
│   │   └── validationEngine.js         # Client-side deterministic validation rules
│   └── styles/
│       ├── tokens.css                  # Design tokens (colors, typography, spacing)
│       └── main.css                    # Component styles, edge-fill buttons, responsive layout
└── backend/
    ├── .env.example                    # Environment variable template (keep secrets backend-side)
    ├── requirements.txt                # Python dependencies (FastAPI, Uvicorn, Pydantic)
    ├── main.py                         # FastAPI app (/api/v1/health, /api/v1/claims/validate)
    └── services/
        ├── model_router.py             # Backend ModelRouter (local_first, cost_balanced, strict_local_only)
        ├── pipeline_services.py        # OCR, classification, extraction, and summarization services
        └── validation_service.py       # Deterministic claim validation service
```

---

## Getting Started

### 1. Run the Frontend Locally

No build step is required. Start any static HTTP server from the repository root:

```bash
python3 -m http.server 4173
```

Then open `http://localhost:4173` in your browser.

### 2. Run the FastAPI Backend (Optional)

The backend scaffold provides API endpoints for server-side validation and model routing.

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
uvicorn main:app --reload --port 8000
```

Available endpoints:
- `GET /api/v1/health` — Returns service health, human-in-the-loop mode flags, and configured provider status.
- `POST /api/v1/claims/validate` — Runs deterministic validation on submitted claim fields, line items, and documents.

### 3. Environment Variables

Copy [`backend/.env.example`](./backend/.env.example) to `backend/.env` and configure as needed. All API keys and credentials are kept strictly backend-side and are never committed or exposed to frontend JavaScript.

| Variable | Purpose | Default |
| --- | --- | --- |
| `APP_ENV` | Runtime environment | `development` |
| `MODEL_ROUTER_POLICY` | Routing policy (`local_first`, `cost_balanced`, `strict_local_only`) | `local_first` |
| `OLLAMA_BASE_URL` | Local Ollama endpoint | `http://localhost:11434` |
| `OCR_PROVIDER` | OCR backend identifier | `local_paddleocr` |
| `GEMINI_API_KEY` | Optional Gemini API key | *(empty)* |
| `ANTHROPIC_API_KEY` | Optional Anthropic API key | *(empty)* |
| `OPENAI_API_KEY` | Optional OpenAI API key | *(empty)* |

---

## Deployment (Firebase Hosting)

The repository includes [`firebase.json`](./firebase.json) and [`.firebaserc`](./.firebaserc) configured for static SPA hosting:

```bash
npx firebase-tools deploy --only hosting
```

---

## Disclaimer

All claims, patient identifiers, provider records, and payer details included in [`src/data/syntheticClaims.js`](./src/data/syntheticClaims.js) are **100% synthetic** and intended solely for prototype demonstration. ClaimReady does not provide medical, legal, or insurance coverage determinations.

## License

This project is licensed under the [MIT License](./LICENSE).
