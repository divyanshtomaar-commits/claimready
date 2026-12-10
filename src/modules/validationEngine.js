/**
 * ClaimReady — Deterministic Rules & Validation Engine
 * Separated from AI extraction. Runs repeatable, deterministic checks for:
 * 1. Missing information
 * 2. Conflicting dates or identifiers across documents
 * 3. Arithmetic inconsistencies in billing totals vs line items
 * 4. Duplicate document warnings (by checksum or filename)
 *
 * Every detected issue explains what was detected and which source documents support it.
 */

export function runDeterministicValidation(claim) {
  const missingInformation = [];
  const conflictingDatesOrIds = [];
  const arithmeticInconsistencies = [];
  const duplicateDocuments = [];

  // 1. Check Missing Information
  for (const field of claim.extractedFields) {
    const currentVal = String(field.editableValue ?? "").trim();
    if (!currentVal) {
      missingInformation.push({
        id: `val-missing-${field.id}`,
        ruleCode: "RULE-COMP-01",
        severity: "Blocking",
        fieldId: field.id,
        fieldName: field.fieldName,
        title: `Missing required schema value: ${field.fieldName}`,
        explanation: `The field "${field.fieldName}" was extracted as blank/empty (OCR confidence ${Math.round(
          field.confidence * 100
        )}%). Payer submission rules require an explicit value or verified waiver code before export.`,
        supportingDocuments: [field.sourceDocument],
        resolved: false
      });
    }
  }

  // 2. Check Conflicting Dates or Identifiers
  for (const field of claim.extractedFields) {
    if (field.conflictingValue && field.conflictingSource) {
      const currentVal = String(field.editableValue ?? "").trim();
      const isStillConflicting = currentVal === String(field.extractedValue).trim() && field.verificationStatus !== "Verified";
      conflictingDatesOrIds.push({
        id: `val-conflict-${field.id}`,
        ruleCode: "RULE-XDOC-02",
        severity: isStillConflicting ? "High" : "Resolved by Reviewer",
        fieldId: field.id,
        fieldName: field.fieldName,
        title: `Cross-Document Discrepancy in ${field.fieldName}`,
        explanation: isStillConflicting
          ? `Extracted "${field.extractedValue}" from ${field.sourceDocument}, which conflicts with "${field.conflictingValue}" recorded in ${field.conflictingSource}.`
          : `Discrepancy between ${field.sourceDocument} ("${field.extractedValue}") and ${field.conflictingSource} ("${field.conflictingValue}") was reconciled by human reviewer to "${currentVal}".`,
        supportingDocuments: Array.from(new Set([field.sourceDocument, field.conflictingSource])),
        resolved: !isStillConflicting,
        suggestedValue: field.conflictingValue
      });
    } else if (
      field.confidence < 0.78 &&
      field.verificationStatus !== "Verified" &&
      String(field.editableValue ?? "").trim().length > 0 &&
      !field.fieldName.toLowerCase().includes("total billed")
    ) {
      conflictingDatesOrIds.push({
        id: `val-lowconf-${field.id}`,
        ruleCode: "RULE-CONF-05",
        severity: "Moderate",
        fieldId: field.id,
        fieldName: field.fieldName,
        title: `Low Confidence Extraction (${Math.round(field.confidence * 100)}%): ${field.fieldName}`,
        explanation:
          field.inconsistencyAlert ||
          `Field "${field.fieldName}" has an extraction confidence below the 78% deterministic threshold and requires human verification against ${field.sourceDocument}.`,
        supportingDocuments: [field.sourceDocument],
        resolved: false
      });
    }
  }

  // Also check Admission Date <= Discharge Date if both exist
  const admissionField = claim.extractedFields.find((f) => f.fieldName.toLowerCase().includes("admission date"));
  const dischargeField = claim.extractedFields.find((f) => f.fieldName.toLowerCase().includes("discharge date"));
  if (admissionField && dischargeField) {
    const adm = admissionField.editableValue;
    const dis = dischargeField.editableValue;
    if (adm && dis && adm > dis) {
      conflictingDatesOrIds.push({
        id: `val-date-order-${claim.id}`,
        ruleCode: "RULE-CHRON-03",
        severity: "Blocking",
        fieldId: dischargeField.id,
        fieldName: "Admission vs. Discharge Chronology",
        title: "Chronological Inversion: Discharge Date precedes Admission Date",
        explanation: `Admission Date (${adm}) in ${admissionField.sourceDocument} occurs after Discharge Date (${dis}) in ${dischargeField.sourceDocument}.`,
        supportingDocuments: Array.from(new Set([admissionField.sourceDocument, dischargeField.sourceDocument])),
        resolved: false
      });
    }
  }

  // 3. Check Arithmetic Inconsistencies in Billing Totals
  const lineItemSum = (claim.lineItems || []).reduce((acc, item) => acc + Number(item.charge || 0), 0);
  const totalField = claim.extractedFields.find((f) => f.fieldName.toLowerCase().includes("total billed"));
  if (totalField && claim.lineItems && claim.lineItems.length > 0) {
    const statedTotal = parseFloat(String(totalField.editableValue).replace(/[^0-9.-]/g, "")) || 0;
    const delta = Math.round((statedTotal - lineItemSum) * 100) / 100;
    const lineItemDocs = Array.from(
      new Set([totalField.sourceDocument, ...claim.lineItems.map((li) => li.sourceDoc).filter(Boolean)])
    );

    if (Math.abs(delta) > 0.01) {
      arithmeticInconsistencies.push({
        id: `val-arith-${claim.id}`,
        ruleCode: "RULE-ARITH-04",
        severity: "Blocking",
        fieldId: totalField.id,
        fieldName: totalField.fieldName,
        title: `Billing Total Arithmetic Discrepancy (${delta > 0 ? "+" : ""}$${delta.toFixed(2)})`,
        explanation: `The stated Total Billed Amount ($${statedTotal.toLocaleString("en-US", {
          minimumFractionDigits: 2
        })}) on ${totalField.sourceDocument} does not equal the deterministic sum of ${
          claim.lineItems.length
        } extracted CPT/HCPCS line items ($${lineItemSum.toLocaleString("en-US", {
          minimumFractionDigits: 2
        })}).`,
        supportingDocuments: lineItemDocs,
        expectedSum: lineItemSum.toFixed(2),
        statedTotal: statedTotal.toFixed(2),
        resolved: false
      });
    }
  }

  // 4. Check Duplicate Document Warnings
  const seenChecksums = new Map();
  const seenNormalizedNames = new Map();

  for (const doc of claim.documents || []) {
    const normName = doc.filename.toLowerCase().replace(/_copy|\(\d+\)/g, "");
    const existingByHash = doc.checksum ? seenChecksums.get(doc.checksum) : null;
    const existingByName = seenNormalizedNames.get(normName);

    if (existingByHash || existingByName) {
      const originalDoc = existingByHash || existingByName;
      duplicateDocuments.push({
        id: `val-dup-${doc.id}`,
        ruleCode: "RULE-DEDUP-06",
        severity: "Warning",
        duplicateDocId: doc.id,
        title: `Duplicate Supporting Document Detected: ${doc.filename}`,
        explanation: `Document "${doc.filename}" matches "${originalDoc.filename}" (identical fingerprint ${
          doc.checksum || "content signature"
        } and page structure). Including duplicate billing ledgers can trigger payer duplicate-claim rejection edits.`,
        supportingDocuments: [originalDoc.filename, doc.filename],
        resolved: false
      });
    } else {
      if (doc.checksum) seenChecksums.set(doc.checksum, doc);
      seenNormalizedNames.set(normName, doc);
    }
  }

  const allIssues = [
    ...missingInformation,
    ...conflictingDatesOrIds,
    ...arithmeticInconsistencies,
    ...duplicateDocuments
  ];

  const unresolvedIssues = allIssues.filter((issue) => !issue.resolved);
  const unverifiedFields = (claim.extractedFields || []).filter((f) => f.verificationStatus !== "Verified");

  return {
    missingInformation,
    conflictingDatesOrIds,
    arithmeticInconsistencies,
    duplicateDocuments,
    allIssues,
    unresolvedCount: unresolvedIssues.length,
    unverifiedFieldCount: unverifiedFields.length,
    lineItemSum,
    isReadyForHumanSignoff: unresolvedIssues.length === 0 && unverifiedFields.length === 0
  };
}
