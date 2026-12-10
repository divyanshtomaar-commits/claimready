/**
 * ClaimReady — Modular API Integration Client
 * Prepared for Python FastAPI backend integration (/api/v1/*).
 * SECURITY RULE: Zero API keys or cloud credentials are stored in frontend code.
 * All OCR (Google Document AI / Azure Document Intelligence), LLM Schema Mapping,
 * Object Storage (S3/GCS presigned URLs), and Redis task polling occur strictly
 * via backend environment variables.
 */

export const ARCHITECTURE_INTEGRATION_SPECS = [
  {
    layer: "Backend API Gateway",
    technology: "Python FastAPI + Pydantic v2",
    endpointPattern: "/api/v1/claims, /api/v1/documents/presign",
    status: "Simulated Local Adapter Active",
    securityNote: "JWT / OAuth2 Bearer session cookies; CORS restricted; zero client-side secrets."
  },
  {
    layer: "Relational & Audit Store",
    technology: "PostgreSQL 16 (JSONB Schema + Audit Ledger)",
    endpointPattern: "tables: claims, claim_documents, extracted_fields, audit_events",
    status: "Ready for SQLAlchemy / AsyncPG binding",
    securityNote: "Row-level audit logging for every human correction and verification state transition."
  },
  {
    layer: "Private Object Storage",
    technology: "S3 / GCS Private Bucket (KMS Encrypted)",
    endpointPattern: "PUTpresigned URL -> s3://claimready-private-vault/{claim_id}/{sha256}",
    status: "Simulated Local Memory Buffer",
    securityNote: "Strict MIME & 15 MB boundary check before ingestion."
  },
  {
    layer: "Async Task Queue",
    technology: "Redis + Celery / Arq Worker Pool",
    endpointPattern: "queue: claim_pipeline_tasks (Classify -> OCR -> Extract -> Validate)",
    status: "Deterministic Stage Inspector",
    securityNote: "No fake real-time timers; explicit stage transition state machine."
  },
  {
    layer: "OCR Provider Module",
    technology: "Google Document AI / Azure Document Intelligence",
    endpointPattern: "backend/services/ocr_service.py (DOC_AI_PROCESSOR_ID via .env)",
    status: "Simulated OCR Transcripts",
    securityNote: "Extracts bounding boxes, tables, and character confidence scores."
  },
  {
    layer: "LLM Schema Extraction Module",
    technology: "Structured Schema Mapper (JSON Schema strict mode)",
    endpointPattern: "backend/services/extraction_service.py (LLM_API_KEY via .env)",
    status: "Simulated Schema Mapping",
    securityNote: "Outputs unverified candidate fields; never treated as verified facts."
  }
];
