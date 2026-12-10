"""
ClaimReady — FastAPI Backend Integration Scaffold
Separates OCR, Document Classification, Structured Extraction, Deterministic Validation,
and Claim Summarization using a provider-agnostic ModelRouter.
All credentials are loaded strictly from backend environment variables.
"""

import os
from typing import Dict, List
from pydantic import BaseModel, Field

from services.model_router import ModelRouter
from services.validation_service import validate_claim_deterministic

try:
    from fastapi import FastAPI
except ImportError:
    FastAPI = None


class ExtractedFieldSchema(BaseModel):
    id: str
    field_name: str
    extracted_value: str
    editable_value: str
    confidence: float = Field(ge=0.0, le=1.0)
    source_document: str
    verification_status: str = "Unverified"


class ValidationRequest(BaseModel):
    claim_id: str
    extracted_fields: List[Dict]
    line_items: List[Dict] = []
    documents: List[Dict] = []


def get_backend_config() -> dict:
    """Loads configuration strictly from environment variables (never exposed to frontend)."""
    router = ModelRouter(policy=os.getenv("MODEL_ROUTER_POLICY", "local_first"))
    return {
        "postgres_configured": bool(os.getenv("POSTGRES_DSN")),
        "redis_configured": bool(os.getenv("REDIS_URL")),
        "storage_bucket": os.getenv("OBJECT_STORAGE_BUCKET", "claimready-private-vault"),
        "router_policy": router.policy,
        "providers": router.get_provider_status(),
    }


if FastAPI is not None:
    app = FastAPI(
        title="ClaimReady API",
        version="0.2.0",
        description="AI-Assisted Medical Billing Claims Preparation Backend (Human-in-the-Loop)",
    )

    @app.get("/api/v1/health")
    async def health_check():
        return {
            "status": "ok",
            "mode": "human_in_the_loop_required",
            "autonomous_adjudication": False,
            "infrastructure": get_backend_config(),
        }

    @app.post("/api/v1/claims/validate")
    async def run_deterministic_validation(payload: ValidationRequest):
        return validate_claim_deterministic(payload.model_dump())
