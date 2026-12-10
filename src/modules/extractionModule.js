/**
 * ClaimReady — AI Schema Extraction Mapper (Simulated Prototype Adapter)
 * Maps classified OCR document structures into the predefined ClaimReady schema.
 * Preserves source-document references and per-field confidence scores.
 * Never treats AI-extracted values as verified facts.
 */

export function mapOcrToClaimSchema(claimDraft, simulatedDocs) {
  const primaryDoc = simulatedDocs[0]?.filename || "uploaded_claim_ledger.pdf";
  const secondaryDoc = simulatedDocs[1]?.filename || primaryDoc;

  const lineItems = [
    {
      code: "99223",
      description: "Initial Hospital Inpatient Care, High Complexity",
      units: 1,
      charge: 1850.00,
      sourceDoc: primaryDoc
    },
    {
      code: "74177",
      description: "CT Abdomen & Pelvis with Intravenous Contrast",
      units: 1,
      charge: 2340.00,
      sourceDoc: primaryDoc
    }
  ];

  // Intentionally introduce a realistic low-confidence / missing prior-auth field
  // so newly created demo claims demonstrate the human-in-the-loop review workflow
  const extractedFields = [
    {
      id: `fld-${Date.now()}-1`,
      fieldName: "Patient Full Name (Synthetic)",
      extractedValue: claimDraft.patientName.replace(/^SYNTHETIC-PT:\s*/i, ""),
      editableValue: claimDraft.patientName.replace(/^SYNTHETIC-PT:\s*/i, ""),
      confidence: 0.98,
      sourceDocument: primaryDoc,
      verificationStatus: "Unverified",
      notes: "Extracted from claim header block (Simulated)."
    },
    {
      id: `fld-${Date.now()}-2`,
      fieldName: "Subscriber Member ID",
      extractedValue: claimDraft.memberId,
      editableValue: claimDraft.memberId,
      confidence: 0.96,
      sourceDocument: primaryDoc,
      verificationStatus: "Unverified"
    },
    {
      id: `fld-${Date.now()}-3`,
      fieldName: "Admission Date",
      extractedValue: claimDraft.serviceDate || "2026-11-15",
      editableValue: claimDraft.serviceDate || "2026-11-15",
      confidence: 0.97,
      sourceDocument: primaryDoc,
      verificationStatus: "Unverified"
    },
    {
      id: `fld-${Date.now()}-4`,
      fieldName: "Discharge Date",
      extractedValue: claimDraft.dischargeDate || "2026-11-17",
      editableValue: claimDraft.dischargeDate || "2026-11-17",
      confidence: 0.71,
      sourceDocument: secondaryDoc,
      verificationStatus: "Flagged",
      inconsistencyAlert: "Low OCR confidence (71%) on discharge timestamp block; verify against clinical summary."
    },
    {
      id: `fld-${Date.now()}-5`,
      fieldName: "Primary Diagnosis (ICD-10-CM)",
      extractedValue: claimDraft.primaryIcd10 || "R10.9",
      editableValue: claimDraft.primaryIcd10 || "R10.9",
      confidence: 0.94,
      sourceDocument: secondaryDoc,
      verificationStatus: "Unverified"
    },
    {
      id: `fld-${Date.now()}-6`,
      fieldName: "Prior Authorization Reference",
      extractedValue: claimDraft.priorAuth || "",
      editableValue: claimDraft.priorAuth || "",
      confidence: claimDraft.priorAuth ? 0.93 : 0.35,
      sourceDocument: primaryDoc,
      verificationStatus: claimDraft.priorAuth ? "Unverified" : "Flagged",
      inconsistencyAlert: claimDraft.priorAuth
        ? null
        : "Prior Authorization field empty on extracted form; required for high-cost imaging/inpatient claims."
    },
    {
      id: `fld-${Date.now()}-7`,
      fieldName: "Total Billed Amount (USD)",
      extractedValue: "4190.00",
      editableValue: "4190.00",
      confidence: 0.95,
      sourceDocument: primaryDoc,
      verificationStatus: "Unverified"
    }
  ];

  return {
    lineItems,
    extractedFields
  };
}
