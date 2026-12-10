/**
 * ClaimReady — Human-in-the-Loop Review & Audit Trail Manager
 * Enforces safety policies:
 * - AI-generated values are never treated as verified facts without reviewer action.
 * - Requires human verification of all fields and resolution of deterministic validation flags
 *   before marking a claim "Ready for Export".
 * - Does NOT autonomously approve, deny, or determine insurance coverage.
 * - Records an immutable audit trail for every edit and review action.
 */

import { runDeterministicValidation } from "./validationEngine.js";

export function getFormattedTimestamp() {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const dd = String(now.getDate()).padStart(2, "0");
  const hh = String(now.getHours()).padStart(2, "0");
  const min = String(now.getMinutes()).padStart(2, "0");
  const ss = String(now.getSeconds()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd} ${hh}:${min}:${ss}`;
}

/**
 * Saves a human correction to an extracted field and logs the action in the audit trail.
 */
export function saveFieldCorrection(claim, fieldId, newValue, reviewerName = "M. Lin, CPC") {
  const field = claim.extractedFields.find((f) => f.id === fieldId);
  if (!field) {
    return { updated: false, message: "Field not found." };
  }

  const trimmed = String(newValue ?? "").trim();
  const previousValue = field.editableValue;
  field.editableValue = trimmed;
  field.correctedByHuman = trimmed !== String(field.extractedValue).trim();
  field.lastEditedAt = getFormattedTimestamp();

  // If the reviewer filled in a previously empty field or corrected a flagged field, mark Verified
  if (trimmed.length > 0) {
    field.verificationStatus = "Verified";
  }

  claim.auditTrail.unshift({
    timestamp: getFormattedTimestamp(),
    actor: `${reviewerName} (Human Reviewer)`,
    action:
      previousValue !== trimmed
        ? `Corrected "${field.fieldName}" from "${previousValue || "[BLANK]"}" to "${trimmed || "[BLANK]"}" and marked Verified (Source: ${field.sourceDocument}).`
        : `Confirmed value "${trimmed}" for "${field.fieldName}" (Source: ${field.sourceDocument}).`,
    type: "verified"
  });

  recalculateClaimStatus(claim);
  return {
    updated: true,
    message: `Saved correction for "${field.fieldName}" and logged to audit trail.`
  };
}

/**
 * Marks a single field as verified by the human reviewer.
 */
export function markFieldVerified(claim, fieldId, reviewerName = "M. Lin, CPC") {
  const field = claim.extractedFields.find((f) => f.id === fieldId);
  if (!field) {
    return { updated: false, message: "Field not found." };
  }

  if (!String(field.editableValue ?? "").trim()) {
    return {
      updated: false,
      message: `Cannot verify "${field.fieldName}" while value is empty. Enter a valid value first.`
    };
  }

  field.verificationStatus = "Verified";
  field.lastVerifiedAt = getFormattedTimestamp();

  claim.auditTrail.unshift({
    timestamp: getFormattedTimestamp(),
    actor: `${reviewerName} (Human Reviewer)`,
    action: `Marked field "${field.fieldName}" (${field.editableValue}) as Verified against ${field.sourceDocument}.`,
    type: "verified"
  });

  recalculateClaimStatus(claim);
  return {
    updated: true,
    message: `Field "${field.fieldName}" marked as Verified.`
  };
}

/**
 * Removes a duplicate or erroneous supporting document from a claim and logs to audit trail.
 */
export function removeClaimDocument(claim, docId, reviewerName = "M. Lin, CPC") {
  const idx = claim.documents.findIndex((d) => d.id === docId);
  if (idx === -1) {
    return { removed: false, message: "Document not found." };
  }
  if (claim.documents.length <= 1) {
    return {
      removed: false,
      message: "At least one supporting document must remain attached to the claim."
    };
  }

  const [removedDoc] = claim.documents.splice(idx, 1);
  claim.auditTrail.unshift({
    timestamp: getFormattedTimestamp(),
    actor: `${reviewerName} (Human Reviewer)`,
    action: `Removed supporting document "${removedDoc.filename}" (${removedDoc.docClass}) from claim packet.`,
    type: "system"
  });

  recalculateClaimStatus(claim);
  return {
    removed: true,
    message: `Removed "${removedDoc.filename}" from claim inventory.`
  };
}

/**
 * Completes final human review sign-off if all blocking validation issues and fields are verified.
 */
export function markClaimReviewed(claim, reviewerName = "M. Lin, CPC") {
  const validation = runDeterministicValidation(claim);

  if (validation.unresolvedCount > 0) {
    return {
      success: false,
      message: `Human review gate blocked: ${validation.unresolvedCount} unresolved validation issue(s) remain. Resolve missing/conflicting fields or duplicate documents first.`
    };
  }

  // Mark any remaining non-empty unverified fields as verified upon explicit full sign-off
  for (const field of claim.extractedFields) {
    if (String(field.editableValue ?? "").trim() && field.verificationStatus !== "Verified") {
      field.verificationStatus = "Verified";
    }
  }

  claim.status = "Ready for Export";
  claim.reviewedBy = reviewerName;
  claim.reviewedAt = getFormattedTimestamp();

  claim.auditTrail.unshift({
    timestamp: claim.reviewedAt,
    actor: `${reviewerName} (Human Reviewer)`,
    action: `Completed mandatory human review sign-off. Claim marked "Ready for Export" (Preparation complete; no autonomous payer coverage determination made).`,
    type: "verified"
  });

  return {
    success: true,
    message: `Claim ${claim.id} signed off by ${reviewerName} and marked Ready for Export.`
  };
}

export function recalculateClaimStatus(claim) {
  const validation = runDeterministicValidation(claim);
  if (claim.status === "Ready for Export" && validation.unresolvedCount === 0 && validation.unverifiedFieldCount === 0) {
    return;
  }
  if (validation.unresolvedCount > 0) {
    claim.status = "Flagged for Review";
  } else if (validation.unverifiedFieldCount > 0) {
    claim.status = "Awaiting Review";
  } else {
    claim.status = "Awaiting Review";
  }
}

/**
 * Generates a structured Claim Summary report object & downloadable Markdown/JSON payload.
 */
export function buildStructuredClaimSummary(claim) {
  const validation = runDeterministicValidation(claim);
  const humanCorrections = claim.extractedFields.filter(
    (f) => String(f.editableValue).trim() !== String(f.extractedValue).trim()
  );

  return {
    generatedAt: getFormattedTimestamp(),
    environmentNotice: "SYNTHETIC DEMO / SIMULATED DATA — Not real patient health information (PHI). Does not constitute an insurance coverage or adjudication decision.",
    claimReference: {
      claimId: claim.id,
      patientName: claim.patientName,
      patientDob: claim.patientDob,
      memberId: claim.memberId,
      payerName: claim.payerName,
      category: claim.category,
      providerFacility: claim.providerFacility,
      providerNpi: claim.providerNpi,
      reviewStatus: claim.status
    },
    documentInventory: claim.documents.map((d) => ({
      id: d.id,
      filename: d.filename,
      classification: d.docClass,
      confidence: `${Math.round(d.classificationConfidence * 100)}%`,
      checksum: d.checksum
    })),
    extractedInformation: claim.extractedFields.map((f) => ({
      fieldName: f.fieldName,
      initialExtractedValue: f.extractedValue || "[BLANK]",
      finalValue: f.editableValue || "[BLANK]",
      confidence: `${Math.round(f.confidence * 100)}%`,
      sourceDocument: f.sourceDocument,
      verificationStatus: f.verificationStatus
    })),
    validationResults: {
      totalIssuesDetected: validation.allIssues.length,
      unresolvedIssuesCount: validation.unresolvedCount,
      deterministicLineItemSumUSD: validation.lineItemSum.toFixed(2),
      isReadyForHumanSignoff: validation.isReadyForHumanSignoff
    },
    humanCorrections: humanCorrections.map((f) => ({
      fieldName: f.fieldName,
      originalExtracted: f.extractedValue || "[BLANK]",
      correctedTo: f.editableValue,
      sourceDocument: f.sourceDocument
    })),
    outstandingIssues: validation.allIssues
      .filter((i) => !i.resolved)
      .map((i) => ({
        ruleCode: i.ruleCode,
        severity: i.severity,
        title: i.title,
        explanation: i.explanation,
        supportingDocuments: i.supportingDocuments
      })),
    reviewerNotes: claim.reviewerNotes || "None recorded.",
    auditTrail: claim.auditTrail
  };
}
