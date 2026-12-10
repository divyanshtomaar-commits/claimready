# ClaimReady — AI-Assisted Medical Billing Claims Preparation Platform

**ClaimReady** is a responsive SaaS prototype designed to assist medical billing specialists, claims preparation teams, insurance documentation reviewers, and operations managers.

- **Target Workflow Problem:** Manual medical billing claim preparation and cross-document verification currently takes an estimated **5–6 hours per complex claim**.
- **Human-in-the-Loop Guarantee:** ClaimReady automates document ingestion, classification, OCR extraction, schema mapping, and deterministic validation while requiring explicit human verification before marking any claim ready. It never autonomously approves, denies, or determines insurance coverage, and uses **100% synthetic sample data** clearly labeled as simulated/demo output.

## Visual Design System
- **Major Colour 1 — Obsidian Black:** `#090B0A` (primary), `#111512` (secondary), `#171C19` (card), `rgba(255,255,255,0.08)` (borders)
- **Major Colour 2 — Deep Violet:** `#29233D` (primary violet), `#39304F` (secondary violet), `#6C5A91` (violet border)
- **Minor Accent — Glass Neon Green:** `#9BFF70` (main), `#B6FF98` (hover), `rgba(155,255,112,0.12)` (translucent), `rgba(155,255,112,0.30)` (glow)
- **Dark & Light Mode:** Persistent top-navigation theme toggle backed by `<meta name="color-scheme">`, CSS `color-scheme: light dark`, `light-dark()` tokens, and `localStorage`.

## Modular Architecture
- [`index.html`](./index.html) — Semantic application shell, FOUC-free theme initialization, mobile `<dialog>` drawer, sidebar navigation, and 6-stage workflow ribbon.
- [`src/styles/tokens.css`](./src/styles/tokens.css) — Three-colour design tokens, dark/light mode variables, and accessibility fallbacks.
- [`src/styles/main.css`](./src/styles/main.css) — Glassmorphism surfaces, container-query responsive tables, scroll-snap drawer, and two-column review workspace layout.
- [`src/data/syntheticClaims.js`](./src/data/syntheticClaims.js) — Synthetic medical billing claims dataset (UB-04, CMS-1500, Discharge Summaries, Operative Reports, Payer Cards).
- [`src/modules/ocrModule.js`](./src/modules/ocrModule.js) — File type (`.PDF`, `.JPG`, `.PNG`) and size (15 MB) validation, document classification, and simulated OCR generation.
- [`src/modules/extractionModule.js`](./src/modules/extractionModule.js) — Maps OCR lines and tables into the predefined ClaimReady schema with confidence scores and source-document references.
- [`src/modules/validationEngine.js`](./src/modules/validationEngine.js) — Deterministic rules engine checking missing fields, conflicting dates/IDs, billing total arithmetic sums, and duplicate documents.
- [`src/modules/reviewManager.js`](./src/modules/reviewManager.js) — Human review edits (`Save Correction`, `Mark Verified`, `Mark Claim Reviewed`), immutable audit trail, and JSON/Markdown report export.
- [`src/modules/apiClient.js`](./src/modules/apiClient.js) & [`backend/main.py`](./backend/main.py) — Modular integration layer prepared for Python FastAPI, PostgreSQL, Redis task queue, private object storage, Document AI OCR, and LLM schema extraction.

## Running Locally
Start any static HTTP server from the project root:
```bash
python3 -m http.server 4173
```
Then open `http://localhost:4173` in your browser.
