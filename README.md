**Windows local demo** — Install Python 3.12 with the py launcher, then double-click Start.cmd. Open http://127.0.0.1:8000 after startup. SQLite is the default. The MySQL and Node instructions below are for development only. Use fictional data.

# AI-Powered Customer Complaint Management System (CCMS) — v2.0

An AI-assisted Customer Complaint Management module for pharmaceutical
manufacturing (API & FDF), built for the AIVOA Round 1 AI Product Engineer
assignment. It automates complaint intake from a pasted email or an
uploaded document (PDF/DOCX/TXT/EML), extracts structured GxP fields,
runs an AI risk assessment (type/severity/priority with written
rationale), flags likely duplicates, and hands the result to a
human-in-the-loop review screen before anything is committed to the QMS
record.

## Architecture

```
frontend/   React 19 + Redux Toolkit + MUI, Vite build
backend/    FastAPI + SQLAlchemy + MySQL, LangGraph pipeline, Groq LLM
```

- **Frontend** — `Log Customer Complaint` intake form + `AIVOA Copilot`
  side panel (paste text / drop a file, chat-based field correction), a
  Complaint Review page with an AI Explainability drawer (confidence
  scores, severity/priority rationale, root-cause hint, CAPA
  recommendation), and a Dashboard/Complaint List for QA staff.
- **Backend** — FastAPI app (`main.py`) exposing `/api/complaints`,
  `/api/ai`, `/api/upload`, `/api/dashboard`, `/api/auth`. Complaints,
  documents, AI extraction runs, chat messages, and audit logs are
  separate tables (see `backend/app/models/complaint.py` for the
  reasoning behind that separation) so "AI recommended X, human
  overrode to Y" stays auditable instead of being silently overwritten.
- **AI pipeline** — an 8-node LangGraph workflow (`backend/app/graph/`):
  read document → extract raw text → extract structured fields (Groq) →
  validate fields & score confidence → classify complaint type (Groq) →
  recommend severity (Groq) → recommend priority (Groq) → assemble
  GxP-style reasoning. If `langgraph` isn't installed or a Groq call
  fails for any reason (no key, no network, rate limit, bad JSON), each
  step falls back to a deterministic rule-based/regex path so the
  pipeline keeps working offline — every fallback response is labeled
  `[Rule-based fallback -- LLM unavailable]` so it's never mistaken for
  a genuine model output.

## Features implemented

- Document/email intake (paste text, or upload PDF/DOCX/TXT/EML) with
  server-side text extraction.
- LangGraph + Groq (`gemma2-9b-it`) field extraction into the GxP intake
  form, with per-field confidence scores.
- AI risk assessment: complaint type, severity, priority, each with a
  model-written rationale (not a template) — shown in the AI
  Explainability drawer.
- Chat-based form correction ("Batch number should be BMX240602 instead")
  via a Groq intent-extraction call, with a regex-based fallback if the
  LLM call fails.
- **Bonus features**: Complaint Completeness Checker (missing-field
  score), Duplicate Complaint Detection (exact match on batch number /
  product name), AI Complaint Summary, Root Cause Suggestion, and CAPA
  Recommendation — the latter two are also exposed as a standalone
  `POST /api/ai/insights/{complaint_id}` endpoint so they can be
  re-run after a QA reviewer edits a saved complaint.
- Full audit trail (`audit_logs` table) for complaint create/update.

## Known limitations (by design, per the assignment brief)

- No production-grade OCR — scanned-image PDFs won't extract text.
- `.eml` parsing is plain-text decoding, not full MIME parsing.
- Duplicate detection is exact-match (batch number / product name), not
  semantic/embedding-based similarity.
- Auth is a minimal JWT scaffold, not a full RBAC system.

## Setup

### Prerequisites
- Python 3.11+, Node 18+, a MySQL instance (or point `DATABASE_URL` at
  Postgres if you prefer — SQLAlchemy/Alembic are configured generically).
- A Groq API key from https://console.groq.com (free tier is enough for
  `gemma2-9b-it`). The app runs without one, but AI nodes drop to the
  rule-based fallback described above.

### Backend
```bash
cd backend
python -m venv .venv && source .venv/bin/activate   # Windows: .venv\Scripts\activate
pip install -r requirements.txt

cp .env.example .env
# then edit .env: set DATABASE_URL, a real JWT_SECRET_KEY, and GROQ_API_KEY

python scripts/init_db.py      # creates the database + tables
python scripts/seed_db.py      # optional demo data
alembic upgrade head           # apply migrations (if you change models later)

uvicorn main:app --reload --port 8000
```
API docs: http://localhost:8000/docs · Health check: http://localhost:8000/health

### Frontend
```bash
cd frontend
npm install
npm run dev      # http://localhost:5173
```

### Tests
```bash
cd backend
pip install -r requirements.txt   # includes pytest/httpx
python -m pytest tests/ -v
```
The test suite runs entirely offline against an in-memory SQLite
database — no MySQL or Groq key required. It covers: the regex-based
field-extraction fallback, the rule-based risk-assessment fallback, the
CAPA/root-cause/summary template fallbacks, a regression guard that
config.py never ships a hardcoded API key/secret again, complaint CRUD
against SQLite, and a FastAPI health-check smoke test.

## Security note

**Never commit `backend/.env`.** It's git-ignored in this repo on
purpose — copy `.env.example` and fill in your own values, including
your own Groq key. If you're re-using a key that was ever committed to
a repo or shared in a zip/screenshot, rotate it at
https://console.groq.com before using it further.

## API overview

| Method | Path | Purpose |
|---|---|---|
| POST | `/api/upload` | Upload a complaint document (PDF/DOCX/TXT/EML), extract text |
| POST | `/api/ai/extract` | Run the 8-node LangGraph pipeline on pasted text or an uploaded document |
| POST | `/api/ai/chat` | AIVOA Copilot chat — ask questions or update form fields conversationally |
| POST | `/api/ai/insights/{complaint_id}` | Regenerate root-cause + CAPA + duplicate check for a saved complaint |
| POST | `/api/complaints` | Commit a reviewed complaint to the QMS record |
| GET | `/api/complaints` / `/api/complaints/{id}` | List / fetch complaints |
| PATCH | `/api/complaints/{id}` | Update a complaint (audit-logged) |
| GET | `/api/dashboard` | Aggregate stats for the Dashboard page |
| GET | `/health` | Service health check |
