# ClaimReady — AI-Assisted Medical Billing Claims Preparation Platform

**Live Demo (Firebase Hosting):** https://claimready-ai-ops-2026.web.app

**ClaimReady** is a responsive SaaS prototype designed for medical billing specialists, claims preparation teams, insurance documentation reviewers, and operations managers.

- **Workflow Baseline & Goal:** Manual medical billing claim preparation and cross-document verification currently takes an estimated **5–6 hours per complex claim**. ClaimReady is designed to investigate reducing preparation time toward **1–2 hours** through measured testing—without ever claiming unmeasured results or replacing human judgment.
- **Human-in-the-Loop Guarantee:** ClaimReady automates document ingestion, classification, OCR extraction, schema mapping, and deterministic validation while requiring explicit human verification before marking any claim ready. It never autonomously approves, denies, or determines insurance coverage, and uses **100% synthetic sample data** clearly labeled as simulated/demo output.

## Visual Design System
- **Primary:** Obsidian Black (`#090B0A`)
- **Secondary:** Deep Charcoal (`#171A18`) & restrained Supporting Violet (`#29233D`)
- **Interaction Accent:** Glass Neon Green (`#9BFF70`) — reserved for interactive states (such as the primary button edge-fill hover animation) rather than permanent background fills
- **Dark & Light Mode:** Persistent theme toggle in the top bar backed by `<meta name="color-scheme">`, CSS `light-dark()`, and `localStorage`

## Modular Architecture
- [`index.html`](./index.html) — Semantic application shell, FOUC-free theme initialization, minimalist 6-item sidebar (`Overview`, `All Claims`, `New Claim`, `Review Queue`, `Reports`, `Settings`), and mobile `<dialog>` drawer.
- [`src/styles/tokens.css`](./src/styles/tokens.css) & [`src/styles/main.css`](./src/styles/main.css) — Design tokens, signature edge-fill primary buttons, natural vertical page scrolling, subtle 3D pointer tilt on dashboard KPI cards, and responsive layouts.
- [`src/app.js`](./src/app.js) — Application controller including the two-column Claim Review workspace with 6 collapsible field groups and sticky source document viewer.
- [`src/data/syntheticClaims.js`](./src/data/syntheticClaims.js) — 100% synthetic medical billing claims dataset (`UB-04`, `CMS-1500`, Discharge Summaries, Operative Reports, Payer Cards).
- [`src/modules/ocrModule.js`](./src/modules/ocrModule.js) — File type (`.PDF`, `.JPG`, `.PNG`) and size (15 MB) validation, document classification, and simulated OCR generation.
- [`src/modules/extractionModule.js`](./src/modules/extractionModule.js) — Maps OCR lines and tables into the predefined ClaimReady schema with confidence scores and source-document provenance.
- [`src/modules/validationEngine.js`](./src/modules/validationEngine.js) — Deterministic rules engine checking missing fields, conflicting dates/IDs, billing total arithmetic sums, and duplicate documents.
- [`src/modules/reviewManager.js`](./src/modules/reviewManager.js) — Human review edits (`Save`, `Verify`, `Mark Claim Reviewed`), immutable audit trail, and JSON/Markdown report export.
- [`src/modules/modelRouter.js`](./src/modules/modelRouter.js) — Provider-agnostic AI model router supporting Local Ollama (default where practical), Gemini, Anthropic Claude, and OpenAI, with explicit unavailable statuses and labelled demo fallbacks.
- [`backend/`](./backend/) — FastAPI scaffold ([`main.py`](./backend/main.py)), [`model_router.py`](./backend/services/model_router.py), [`validation_service.py`](./backend/services/validation_service.py), [`pipeline_services.py`](./backend/services/pipeline_services.py), and [`.env.example`](./backend/.env.example) (all API keys kept strictly backend-side).

## Running Locally
Start any static HTTP server from the project root:
```bash
python3 -m http.server 4173
```
Then open `http://localhost:4173` in your browser.
