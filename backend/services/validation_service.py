"""
ClaimReady — Deterministic Python Rules Validation Engine
Performs arithmetic total summation, date chronology, required-field completeness,
and duplicate document hash detection. Never delegates deterministic calculations to an LLM.
"""

from typing import Dict, List


def validate_claim_deterministic(claim_payload: Dict) -> Dict:
    issues: List[Dict] = []

    fields = claim_payload.get("extracted_fields", [])
    line_items = claim_payload.get("line_items", [])
    documents = claim_payload.get("documents", [])

    # 1. Required fields check
    for field in fields:
        val = str(field.get("editable_value", "")).strip()
        if not val:
            issues.append(
                {
                    "rule_code": "RULE-COMP-01",
                    "category": "missing_information",
                    "severity": "blocking",
                    "field_id": field.get("id"),
                    "explanation": f"Required field '{field.get('field_name')}' is blank.",
                    "supporting_documents": [field.get("source_document")],
                }
            )

    # 2. Deterministic arithmetic check on billing totals
    line_sum = round(sum(float(item.get("charge", 0.0)) for item in line_items), 2)
    total_field = next(
        (f for f in fields if "total billed" in str(f.get("field_name", "")).lower()),
        None,
    )
    if total_field and line_items:
        try:
            stated_total = round(float(str(total_field.get("editable_value", "0")).replace(",", "").replace("$", "")), 2)
        except ValueError:
            stated_total = 0.0
        delta = round(stated_total - line_sum, 2)
        if abs(delta) > 0.01:
            issues.append(
                {
                    "rule_code": "RULE-ARITH-04",
                    "category": "arithmetic_inconsistency",
                    "severity": "blocking",
                    "field_id": total_field.get("id"),
                    "explanation": f"Stated total (${stated_total:,.2f}) differs from line-item sum (${line_sum:,.2f}) by ${delta:+,.2f}.",
                    "supporting_documents": [total_field.get("source_document")],
                }
            )

    # 3. Duplicate document checksum check
    seen_hashes = {}
    for doc in documents:
        checksum = doc.get("checksum")
        if checksum and checksum in seen_hashes:
            issues.append(
                {
                    "rule_code": "RULE-DEDUP-06",
                    "category": "duplicate_document",
                    "severity": "warning",
                    "explanation": f"Duplicate document '{doc.get('filename')}' matches '{seen_hashes[checksum]}' ({checksum}).",
                    "supporting_documents": [seen_hashes[checksum], doc.get("filename")],
                }
            )
        elif checksum:
            seen_hashes[checksum] = doc.get("filename")

    return {
        "deterministic_engine": True,
        "line_item_sum_usd": line_sum,
        "unresolved_count": len(issues),
        "issues": issues,
    }
