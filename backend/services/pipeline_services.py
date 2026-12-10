"""
ClaimReady — Separate Pipeline Service Adapters
OCR, Document Classification, Structured Extraction, and Claim Summarization
each route independently through ModelRouter with explicit fallback labelling.
"""

from typing import Dict
from .model_router import ModelRouter


class OcrService:
    """Adapts local open-source OCR (PaddleOCR/Tesseract) or optional cloud Document AI."""

    def run(self, filename: str, router: ModelRouter) -> Dict:
        route = router.select_provider(task="ocr", preferred_provider="ollama")
        return {
            "service": "ocr",
            "filename": filename,
            "route": route,
            "simulated": route["simulated"],
        }


class ClassificationService:
    """Classifies ingested pages into UB-04, CMS-1500, Discharge Summary, or Payer Card."""

    def run(self, filename: str, router: ModelRouter) -> Dict:
        route = router.select_provider(task="document_classification", preferred_provider="ollama")
        return {
            "service": "document_classification",
            "filename": filename,
            "route": route,
            "simulated": route["simulated"],
        }


class ExtractionService:
    """Maps OCR text/tables into ClaimReady JSON schema with confidence and provenance."""

    def run(self, claim_id: str, router: ModelRouter) -> Dict:
        route = router.select_provider(task="structured_extraction")
        return {
            "service": "structured_extraction",
            "claim_id": claim_id,
            "route": route,
            "verified": False,
            "simulated": route["simulated"],
        }


class SummarizationService:
    """Generates human-reviewable claim summaries; never determines insurance coverage."""

    def run(self, claim_id: str, router: ModelRouter) -> Dict:
        route = router.select_provider(task="claim_summarization")
        return {
            "service": "claim_summarization",
            "claim_id": claim_id,
            "route": route,
            "autonomous_adjudication": False,
            "simulated": route["simulated"],
        }
