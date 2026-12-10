/**
 * ClaimReady — Synthetic Medical Billing Claims Dataset
 * SAFETY NOTICE: All patient names, member IDs, NPI numbers, and clinical records
 * in this file are 100% synthetic data created for prototype demonstration only.
 */

export const CLAIM_CATEGORIES = [
  "Inpatient Surgical & Hospitalization (UB-04 / 837I)",
  "Outpatient Orthopedic Procedure (CMS-1500 / 837P)",
  "Diagnostic Imaging & Radiology Series",
  "Emergency Department & Trauma Triage",
  "Oncology Infusion & Specialty Pharmacy"
];

export const INITIAL_SYNTHETIC_CLAIMS = [
  {
    id: "CLM-2026-8491",
    patientName: "SYNTHETIC-PT: Jordan V. Mercer",
    patientDob: "1974-08-14",
    memberId: "AET-992041-SYN",
    payerName: "Aetna Commercial Select (Synthetic)",
    category: "Inpatient Surgical & Hospitalization (UB-04 / 837I)",
    providerFacility: "Cascadia Regional Medical Center",
    providerNpi: "1497820194",
    createdAt: "2026-11-19 09:14",
    processingMinutes: 318,
    currentStageIndex: 5, // 0: Uploaded, 1: Classified, 2: OCR completed, 3: Data extracted, 4: Validation completed, 5: Awaiting human review
    status: "Flagged for Review",
    reviewerNotes: "Discharge date on UB-04 ledger differs by 1 day from attending physician discharge summary. Operating room anesthesia line item arithmetic discrepancy (+$450.00) and missing Prior Auth token require human resolution.",
    documents: [
      {
        id: "DOC-8491-A",
        filename: "ub04_itemized_ledger_8491.pdf",
        fileSizeBytes: 1482900,
        mimeType: "application/pdf",
        uploadStatus: "Uploaded (Simulated)",
        docClass: "UB-04 Institutional Billing Ledger",
        classificationConfidence: 0.98,
        ocrStatus: "OCR Completed (Simulated)",
        pageCount: 3,
        checksum: "sha256:8f91a04c",
        ocrPreviewLines: [
          "FORM UB-04 / CMS-1450 INSTITUTIONAL CLAIM — [SYNTHETIC DEMO RECORD]",
          "PATIENT: MERCER, JORDAN V. | DOB: 1974-08-14 | MEMBER ID: AET-992041-SYN",
          "FACILITY: CASCADIA REGIONAL MEDICAL CENTER | NPI: 1497820194",
          "ADMISSION DATE: 2026-11-04 | DISCHARGE DATE: 2026-11-08",
          "PRIOR AUTH REF: [BLANK / NOT POPULATED ON FORM]",
          "--------------------------------------------------------------------",
          "REV/CPT   DESCRIPTION                              UNITS    CHARGE",
          "0360/47562 Laparoscopic Cholecystectomy               1   $14,200.00",
          "0370/00790 Anesthesia Upper Abdomen Intraperitoneal   4    $3,150.00",
          "0250/J3010 Inpatient Pharmacy & Recovery Suite        3    $4,800.00",
          "0300/80053 Comprehensive Metabolic Panel x2           2      $640.00",
          "--------------------------------------------------------------------",
          "STATED TOTAL BILLED ON LEDGER BOX 47:                     $23,240.00",
          "(Note: Actual line-item sum = $22,790.00 -> +$450.00 discrepancy)"
        ]
      },
      {
        id: "DOC-8491-B",
        filename: "discharge_summary_mercer_signed.pdf",
        fileSizeBytes: 894120,
        mimeType: "application/pdf",
        uploadStatus: "Uploaded (Simulated)",
        docClass: "Clinical Discharge Summary",
        classificationConfidence: 0.96,
        ocrStatus: "OCR Completed (Simulated)",
        pageCount: 2,
        checksum: "sha256:4b12e771",
        ocrPreviewLines: [
          "CLINICAL DISCHARGE SUMMARY — [SYNTHETIC DEMO RECORD]",
          "Patient Name: Jordan V. Mercer (Synthetic Record)",
          "Date of Birth: 1974-08-14 | MRN: SYN-77410",
          "Admitted: 2026-11-04 | Discharged: 2026-11-07 at 16:40",
          "Primary Diagnosis (ICD-10-CM): K80.10 — Calculus of gallbladder with chronic cholecystitis",
          "Secondary Diagnosis (ICD-10-CM): E11.9 — Type 2 diabetes mellitus without complications",
          "Principal Procedure (CPT): 47562 — Laparoscopic cholecystectomy",
          "Attending Surgeon: Dr. H. Vance, MD (NPI: 1497820194)"
        ]
      },
      {
        id: "DOC-8491-C",
        filename: "insurance_card_front_scan.png",
        fileSizeBytes: 412300,
        mimeType: "image/png",
        uploadStatus: "Uploaded (Simulated)",
        docClass: "Payer Identification Card",
        classificationConfidence: 0.94,
        ocrStatus: "OCR Completed (Simulated)",
        pageCount: 1,
        checksum: "sha256:1c94f823",
        ocrPreviewLines: [
          "AETNA COMMERCIAL SELECT — [SYNTHETIC PAYER CARD]",
          "Subscriber: JORDAN V MERCER",
          "Member ID: AET-992041-SYN | Group: GRP-40812",
          "Surgical Inpatient Prior Auth Required: YES (Call 800-555-0199)"
        ]
      },
      {
        id: "DOC-8491-D",
        filename: "ub04_itemized_ledger_8491_copy.pdf",
        fileSizeBytes: 1482900,
        mimeType: "application/pdf",
        uploadStatus: "Uploaded (Simulated)",
        docClass: "UB-04 Institutional Billing Ledger (Duplicate)",
        classificationConfidence: 0.98,
        ocrStatus: "OCR Completed (Simulated)",
        pageCount: 3,
        checksum: "sha256:8f91a04c",
        ocrPreviewLines: [
          "DUPLICATE UPLOAD DETECTED — Identical SHA-256 checksum to ub04_itemized_ledger_8491.pdf",
          "FORM UB-04 / CMS-1450 INSTITUTIONAL CLAIM — [SYNTHETIC DEMO RECORD]",
          "STATED TOTAL BILLED ON LEDGER BOX 47: $23,240.00"
        ]
      }
    ],
    lineItems: [
      { code: "47562", description: "Laparoscopic Cholecystectomy", units: 1, charge: 14200.00, sourceDoc: "ub04_itemized_ledger_8491.pdf" },
      { code: "00790", description: "Anesthesia Upper Abdomen Intraperitoneal", units: 4, charge: 3150.00, sourceDoc: "ub04_itemized_ledger_8491.pdf" },
      { code: "J3010", description: "Inpatient Pharmacy & Recovery Suite", units: 3, charge: 4800.00, sourceDoc: "ub04_itemized_ledger_8491.pdf" },
      { code: "80053", description: "Comprehensive Metabolic Panel x2", units: 2, charge: 640.00, sourceDoc: "ub04_itemized_ledger_8491.pdf" }
    ],
    extractedFields: [
      {
        id: "fld-patient-name",
        fieldName: "Patient Full Name (Synthetic)",
        extractedValue: "Jordan V. Mercer",
        editableValue: "Jordan V. Mercer",
        confidence: 0.99,
        sourceDocument: "ub04_itemized_ledger_8491.pdf",
        verificationStatus: "Verified",
        notes: "Consistent across UB-04, Discharge Summary, and Payer Card."
      },
      {
        id: "fld-member-id",
        fieldName: "Subscriber Member ID",
        extractedValue: "AET-992041-SYN",
        editableValue: "AET-992041-SYN",
        confidence: 0.97,
        sourceDocument: "insurance_card_front_scan.png",
        verificationStatus: "Verified",
        notes: "Matches UB-04 Box 60."
      },
      {
        id: "fld-admission-date",
        fieldName: "Admission Date",
        extractedValue: "2026-11-04",
        editableValue: "2026-11-04",
        confidence: 0.98,
        sourceDocument: "discharge_summary_mercer_signed.pdf",
        verificationStatus: "Verified",
        notes: "Matches institutional claim header."
      },
      {
        id: "fld-discharge-date",
        fieldName: "Discharge Date",
        extractedValue: "2026-11-08",
        editableValue: "2026-11-08",
        confidence: 0.64,
        sourceDocument: "ub04_itemized_ledger_8491.pdf",
        verificationStatus: "Flagged",
        inconsistencyAlert: "Conflicts with Clinical Discharge Summary (2026-11-07).",
        conflictingValue: "2026-11-07",
        conflictingSource: "discharge_summary_mercer_signed.pdf"
      },
      {
        id: "fld-primary-icd10",
        fieldName: "Primary Diagnosis (ICD-10-CM)",
        extractedValue: "K80.10",
        editableValue: "K80.10",
        confidence: 0.95,
        sourceDocument: "discharge_summary_mercer_signed.pdf",
        verificationStatus: "Verified",
        notes: "Calculus of gallbladder with chronic cholecystitis without obstruction."
      },
      {
        id: "fld-principal-cpt",
        fieldName: "Principal Procedure Code (CPT)",
        extractedValue: "47562",
        editableValue: "47562",
        confidence: 0.96,
        sourceDocument: "ub04_itemized_ledger_8491.pdf",
        verificationStatus: "Verified",
        notes: "Laparoscopic cholecystectomy."
      },
      {
        id: "fld-prior-auth",
        fieldName: "Prior Authorization Reference",
        extractedValue: "",
        editableValue: "",
        confidence: 0.31,
        sourceDocument: "ub04_itemized_ledger_8491.pdf",
        verificationStatus: "Flagged",
        inconsistencyAlert: "Missing required Prior Authorization number for inpatient surgery."
      },
      {
        id: "fld-total-billed",
        fieldName: "Total Billed Amount (USD)",
        extractedValue: "23240.00",
        editableValue: "23240.00",
        confidence: 0.68,
        sourceDocument: "ub04_itemized_ledger_8491.pdf",
        verificationStatus: "Flagged",
        inconsistencyAlert: "Stated total ($23,240.00) does not equal itemized CPT sum ($22,790.00)."
      }
    ],
    pipelineErrors: [
      {
        stage: "Validation completed",
        code: "VAL-ARITH-402",
        message: "Deterministic arithmetic check failed: stated Box 47 total ($23,240.00) exceeds line-item sum ($22,790.00) by $450.00."
      },
      {
        stage: "Validation completed",
        code: "VAL-DATE-209",
        message: "Cross-document date conflict between UB-04 ledger (2026-11-08) and signed Discharge Summary (2026-11-07)."
      }
    ],
    auditTrail: [
      {
        timestamp: "2026-11-19 09:14:12",
        actor: "System (Simulated Ingestion)",
        action: "Ingested 4 synthetic supporting documents for CLM-2026-8491.",
        type: "system"
      },
      {
        timestamp: "2026-11-19 09:14:38",
        actor: "Deterministic Rules Engine",
        action: "Flagged 3 fields (Discharge Date conflict, Missing Prior Auth, Arithmetic delta $450.00) and 1 duplicate document.",
        type: "flag"
      }
    ]
  },
  {
    id: "CLM-2026-8487",
    patientName: "SYNTHETIC-PT: Elena R. Vance",
    patientDob: "1988-03-22",
    memberId: "BCBS-441098-SYN",
    payerName: "BlueCross BlueShield PPO (Synthetic)",
    category: "Outpatient Orthopedic Procedure (CMS-1500 / 837P)",
    providerFacility: "Pacific Ortho & Sports Surgery Center",
    providerNpi: "1821094432",
    createdAt: "2026-11-19 08:40",
    processingMinutes: 274,
    currentStageIndex: 5,
    status: "Awaiting Review",
    reviewerNotes: "Modifier -RT on arthroscopy CPT 29881 had 0.72 OCR confidence due to smudge on CMS-1500 scan. Please verify against operative note.",
    documents: [
      {
        id: "DOC-8487-A",
        filename: "cms1500_ortho_claim_8487.pdf",
        fileSizeBytes: 940200,
        mimeType: "application/pdf",
        uploadStatus: "Uploaded (Simulated)",
        docClass: "CMS-1500 Professional Claim",
        classificationConfidence: 0.99,
        ocrStatus: "OCR Completed (Simulated)",
        pageCount: 1,
        checksum: "sha256:99a1c304",
        ocrPreviewLines: [
          "CMS-1500 HEALTH INSURANCE CLAIM FORM — [SYNTHETIC DEMO RECORD]",
          "PATIENT: VANCE, ELENA R. | DOB: 1988-03-22 | ID: BCBS-441098-SYN",
          "DATE OF SERVICE: 2026-11-10 | PLACE OF SERVICE: 24 (ASC)",
          "PRIOR AUTH: PA-883920-BC",
          "ICD-10-CM: M23.211 (Derangement of anterior horn of medial meniscus, right knee)",
          "CPT 29881-RT | Knee Arthroscopy & Meniscectomy | $4,650.00",
          "CPT 20610-59 | Major Joint Aspiration/Injection | $380.00",
          "TOTAL CHARGE: $5,030.00"
        ]
      },
      {
        id: "DOC-8487-B",
        filename: "operative_report_knee_arthroscopy.pdf",
        fileSizeBytes: 615000,
        mimeType: "application/pdf",
        uploadStatus: "Uploaded (Simulated)",
        docClass: "Operative Report",
        classificationConfidence: 0.97,
        ocrStatus: "OCR Completed (Simulated)",
        pageCount: 2,
        checksum: "sha256:7d21b009",
        ocrPreviewLines: [
          "OPERATIVE REPORT — [SYNTHETIC DEMO RECORD]",
          "Patient: Elena R. Vance | DOS: 2026-11-10",
          "Laterality: RIGHT KNEE (Confirmed)",
          "Procedure Performed: Right knee diagnostic arthroscopy with partial medial meniscectomy (29881-RT)."
        ]
      }
    ],
    lineItems: [
      { code: "29881-RT", description: "Knee Arthroscopy & Medial Meniscectomy (Right)", units: 1, charge: 4650.00, sourceDoc: "cms1500_ortho_claim_8487.pdf" },
      { code: "20610-59", description: "Major Joint Aspiration/Injection", units: 1, charge: 380.00, sourceDoc: "cms1500_ortho_claim_8487.pdf" }
    ],
    extractedFields: [
      {
        id: "fld-8487-name",
        fieldName: "Patient Full Name (Synthetic)",
        extractedValue: "Elena R. Vance",
        editableValue: "Elena R. Vance",
        confidence: 0.99,
        sourceDocument: "cms1500_ortho_claim_8487.pdf",
        verificationStatus: "Verified"
      },
      {
        id: "fld-8487-member",
        fieldName: "Subscriber Member ID",
        extractedValue: "BCBS-441098-SYN",
        editableValue: "BCBS-441098-SYN",
        confidence: 0.98,
        sourceDocument: "cms1500_ortho_claim_8487.pdf",
        verificationStatus: "Verified"
      },
      {
        id: "fld-8487-dos",
        fieldName: "Service Date",
        extractedValue: "2026-11-10",
        editableValue: "2026-11-10",
        confidence: 0.99,
        sourceDocument: "operative_report_knee_arthroscopy.pdf",
        verificationStatus: "Verified"
      },
      {
        id: "fld-8487-cpt",
        fieldName: "Primary Procedure & Laterality Modifier",
        extractedValue: "29881-RT",
        editableValue: "29881-RT",
        confidence: 0.72,
        sourceDocument: "cms1500_ortho_claim_8487.pdf",
        verificationStatus: "Unverified",
        inconsistencyAlert: "Low OCR character confidence (72%) on '-RT' modifier box 24D."
      },
      {
        id: "fld-8487-auth",
        fieldName: "Prior Authorization Reference",
        extractedValue: "PA-883920-BC",
        editableValue: "PA-883920-BC",
        confidence: 0.96,
        sourceDocument: "cms1500_ortho_claim_8487.pdf",
        verificationStatus: "Verified"
      },
      {
        id: "fld-8487-total",
        fieldName: "Total Billed Amount (USD)",
        extractedValue: "5030.00",
        editableValue: "5030.00",
        confidence: 0.99,
        sourceDocument: "cms1500_ortho_claim_8487.pdf",
        verificationStatus: "Verified"
      }
    ],
    pipelineErrors: [],
    auditTrail: [
      {
        timestamp: "2026-11-19 08:40:10",
        actor: "System (Simulated Ingestion)",
        action: "Classified CMS-1500 and Operative Report.",
        type: "system"
      },
      {
        timestamp: "2026-11-19 08:41:02",
        actor: "OCR Confidence Filter",
        action: "Highlighted CPT modifier field (0.72 confidence) for human reviewer confirmation.",
        type: "flag"
      }
    ]
  },
  {
    id: "CLM-2026-8479",
    patientName: "SYNTHETIC-PT: Marcus T. Sterling",
    patientDob: "1962-11-03",
    memberId: "UHC-771205-SYN",
    payerName: "UnitedHealthcare Choice Plus (Synthetic)",
    category: "Diagnostic Imaging & Radiology Series",
    providerFacility: "Metro Advanced Imaging & Diagnostics",
    providerNpi: "1043981205",
    createdAt: "2026-11-18 16:20",
    processingMinutes: 236,
    currentStageIndex: 5,
    status: "Ready for Export",
    reviewerNotes: "All 5 extracted schema fields verified by M. Lin, CPC. Contrast dosage units confirmed against radiology technician log.",
    documents: [
      {
        id: "DOC-8479-A",
        filename: "radiology_claim_ledger_8479.pdf",
        fileSizeBytes: 512400,
        mimeType: "application/pdf",
        uploadStatus: "Uploaded (Simulated)",
        docClass: "CMS-1500 Professional Claim",
        classificationConfidence: 0.99,
        ocrStatus: "OCR Completed (Simulated)",
        pageCount: 1,
        checksum: "sha256:55c8e120",
        ocrPreviewLines: [
          "CMS-1500 RADIOLOGY CLAIM — [SYNTHETIC DEMO RECORD]",
          "PATIENT: STERLING, MARCUS T. | ID: UHC-771205-SYN",
          "CPT 70553 | MRI Brain w/ & w/o Contrast | $2,180.00",
          "HCPCS A9579 | Gadolinium Contrast Agent 15ml | $240.00",
          "TOTAL BILLED: $2,420.00"
        ]
      }
    ],
    lineItems: [
      { code: "70553", description: "MRI Brain with and without Contrast", units: 1, charge: 2180.00, sourceDoc: "radiology_claim_ledger_8479.pdf" },
      { code: "A9579", description: "Gadolinium-based Contrast Agent, 15ml", units: 1, charge: 240.00, sourceDoc: "radiology_claim_ledger_8479.pdf" }
    ],
    extractedFields: [
      {
        id: "fld-8479-name",
        fieldName: "Patient Full Name (Synthetic)",
        extractedValue: "Marcus T. Sterling",
        editableValue: "Marcus T. Sterling",
        confidence: 0.99,
        sourceDocument: "radiology_claim_ledger_8479.pdf",
        verificationStatus: "Verified"
      },
      {
        id: "fld-8479-member",
        fieldName: "Subscriber Member ID",
        extractedValue: "UHC-771205-SYN",
        editableValue: "UHC-771205-SYN",
        confidence: 0.99,
        sourceDocument: "radiology_claim_ledger_8479.pdf",
        verificationStatus: "Verified"
      },
      {
        id: "fld-8479-auth",
        fieldName: "Prior Authorization Reference",
        extractedValue: "UHC-IMG-90412",
        editableValue: "UHC-IMG-90412",
        confidence: 0.97,
        sourceDocument: "radiology_claim_ledger_8479.pdf",
        verificationStatus: "Verified"
      },
      {
        id: "fld-8479-total",
        fieldName: "Total Billed Amount (USD)",
        extractedValue: "2420.00",
        editableValue: "2420.00",
        confidence: 0.99,
        sourceDocument: "radiology_claim_ledger_8479.pdf",
        verificationStatus: "Verified"
      }
    ],
    pipelineErrors: [],
    auditTrail: [
      {
        timestamp: "2026-11-18 16:22:15",
        actor: "M. Lin, CPC (Human Reviewer)",
        action: "Verified all extracted fields and signed off claim summary for export.",
        type: "verified"
      }
    ]
  },
  {
    id: "CLM-2026-8465",
    patientName: "SYNTHETIC-PT: Priya K. Deshmukh",
    patientDob: "1991-06-19",
    memberId: "CIG-330194-SYN",
    payerName: "Cigna Open Access Plus (Synthetic)",
    category: "Emergency Department & Trauma Triage",
    providerFacility: "Cascadia Regional Medical Center",
    providerNpi: "1497820194",
    createdAt: "2026-11-18 14:05",
    processingMinutes: 291,
    currentStageIndex: 5,
    status: "Flagged for Review",
    reviewerNotes: "Subscriber Member ID suffix differs between ED intake face sheet (CIG-330194-SYN) and scanned insurance card (CIG-330194-01).",
    documents: [
      {
        id: "DOC-8465-A",
        filename: "ed_triage_encounter_8465.pdf",
        fileSizeBytes: 1120400,
        mimeType: "application/pdf",
        uploadStatus: "Uploaded (Simulated)",
        docClass: "Emergency Department Encounter Ledger",
        classificationConfidence: 0.95,
        ocrStatus: "OCR Completed (Simulated)",
        pageCount: 2,
        checksum: "sha256:6a09d441",
        ocrPreviewLines: [
          "ED ENCOUNTER SUMMARY — [SYNTHETIC DEMO RECORD]",
          "PATIENT: DESHMUKH, PRIYA K. | DOB: 1991-06-19",
          "MEMBER ID ON INTAKE: CIG-330194-SYN | PAYER CARD SCAN: CIG-330194-01",
          "CPT 99284 | ED Visit Level 4 High Severity | $1,420.00",
          "CPT 71046 | Chest X-Ray 2 Views | $310.00",
          "TOTAL BILLED: $1,730.00"
        ]
      }
    ],
    lineItems: [
      { code: "99284", description: "Emergency Dept Visit Level 4", units: 1, charge: 1420.00, sourceDoc: "ed_triage_encounter_8465.pdf" },
      { code: "71046", description: "Radiologic Exam Chest 2 Views", units: 1, charge: 310.00, sourceDoc: "ed_triage_encounter_8465.pdf" }
    ],
    extractedFields: [
      {
        id: "fld-8465-name",
        fieldName: "Patient Full Name (Synthetic)",
        extractedValue: "Priya K. Deshmukh",
        editableValue: "Priya K. Deshmukh",
        confidence: 0.99,
        sourceDocument: "ed_triage_encounter_8465.pdf",
        verificationStatus: "Verified"
      },
      {
        id: "fld-8465-member",
        fieldName: "Subscriber Member ID",
        extractedValue: "CIG-330194-SYN",
        editableValue: "CIG-330194-SYN",
        confidence: 0.61,
        sourceDocument: "ed_triage_encounter_8465.pdf",
        verificationStatus: "Flagged",
        inconsistencyAlert: "Identifier mismatch: intake lists CIG-330194-SYN vs card suffix -01.",
        conflictingValue: "CIG-330194-01",
        conflictingSource: "ed_triage_encounter_8465.pdf"
      },
      {
        id: "fld-8465-total",
        fieldName: "Total Billed Amount (USD)",
        extractedValue: "1730.00",
        editableValue: "1730.00",
        confidence: 0.98,
        sourceDocument: "ed_triage_encounter_8465.pdf",
        verificationStatus: "Verified"
      }
    ],
    pipelineErrors: [
      {
        stage: "Validation completed",
        code: "VAL-ID-104",
        message: "Member identifier discrepancy detected between intake header and card OCR text."
      }
    ],
    auditTrail: [
      {
        timestamp: "2026-11-18 14:06:00",
        actor: "Deterministic Rules Engine",
        action: "Flagged Subscriber Member ID suffix discrepancy for human verification.",
        type: "flag"
      }
    ]
  },
  {
    id: "CLM-2026-8452",
    patientName: "SYNTHETIC-PT: Arthur L. Pendelton",
    patientDob: "1955-01-29",
    memberId: "MCR-882104-SYN",
    payerName: "Medicare Part B Regional MAC (Synthetic)",
    category: "Oncology Infusion & Specialty Pharmacy",
    providerFacility: "Northwest Hematology & Infusion Institute",
    providerNpi: "1679502318",
    createdAt: "2026-11-18 11:30",
    processingMinutes: 252,
    currentStageIndex: 5,
    status: "Ready for Export",
    reviewerNotes: "J-code wastage modifier -JW verified against infusion flow sheet.",
    documents: [
      {
        id: "DOC-8452-A",
        filename: "infusion_flowsheet_8452.pdf",
        fileSizeBytes: 780100,
        mimeType: "application/pdf",
        uploadStatus: "Uploaded (Simulated)",
        docClass: "Oncology Infusion Administration Record",
        classificationConfidence: 0.98,
        ocrStatus: "OCR Completed (Simulated)",
        pageCount: 2,
        checksum: "sha256:3e77a901",
        ocrPreviewLines: [
          "ONCOLOGY INFUSION RECORD — [SYNTHETIC DEMO RECORD]",
          "PATIENT: PENDELTON, ARTHUR L. | ID: MCR-882104-SYN",
          "CPT 96413 | Chemo IV Infusion 1st Hour | $490.00",
          "HCPCS J9271 | Pembrolizumab 100mg Automated Vial | $5,420.00",
          "TOTAL BILLED: $5,910.00"
        ]
      }
    ],
    lineItems: [
      { code: "96413", description: "Chemotherapy IV Infusion, 1st Hour", units: 1, charge: 490.00, sourceDoc: "infusion_flowsheet_8452.pdf" },
      { code: "J9271", description: "Injection, Pembrolizumab", units: 1, charge: 5420.00, sourceDoc: "infusion_flowsheet_8452.pdf" }
    ],
    extractedFields: [
      {
        id: "fld-8452-name",
        fieldName: "Patient Full Name (Synthetic)",
        extractedValue: "Arthur L. Pendelton",
        editableValue: "Arthur L. Pendelton",
        confidence: 0.99,
        sourceDocument: "infusion_flowsheet_8452.pdf",
        verificationStatus: "Verified"
      },
      {
        id: "fld-8452-auth",
        fieldName: "Prior Authorization Reference",
        extractedValue: "MCR-ONC-4410",
        editableValue: "MCR-ONC-4410",
        confidence: 0.98,
        sourceDocument: "infusion_flowsheet_8452.pdf",
        verificationStatus: "Verified"
      },
      {
        id: "fld-8452-total",
        fieldName: "Total Billed Amount (USD)",
        extractedValue: "5910.00",
        editableValue: "5910.00",
        confidence: 0.99,
        sourceDocument: "infusion_flowsheet_8452.pdf",
        verificationStatus: "Verified"
      }
    ],
    pipelineErrors: [],
    auditTrail: [
      {
        timestamp: "2026-11-18 12:05:11",
        actor: "M. Lin, CPC (Human Reviewer)",
        action: "Verified oncology dosage units and marked claim Ready for Export.",
        type: "verified"
      }
    ]
  }
];

export const PIPELINE_STAGE_DEFINITIONS = [
  {
    index: 0,
    key: "uploaded",
    label: "Uploaded",
    moduleName: "Ingestion & File Security Guard",
    description: "Validates MIME type (PDF/JPG/PNG), enforces 15 MB limit, and computes SHA-256 fingerprint."
  },
  {
    index: 1,
    key: "classified",
    label: "Classified",
    moduleName: "Document Classifier Module",
    description: "Classifies pages into UB-04, CMS-1500, Discharge Summary, Operative Report, or Payer ID Card."
  },
  {
    index: 2,
    key: "ocr_completed",
    label: "OCR completed",
    moduleName: "OCR Provider Adapter (Simulated)",
    description: "Extracts structured text blocks, key-value bounding regions, and line-item billing tables."
  },
  {
    index: 3,
    key: "data_extracted",
    label: "Data extracted",
    moduleName: "LLM Schema Mapper (Simulated)",
    description: "Maps raw OCR tokens into canonical ClaimReady JSON schema with per-field confidence scores."
  },
  {
    index: 4,
    key: "validation_completed",
    label: "Validation completed",
    moduleName: "Deterministic Rules Engine",
    description: "Runs completeness, date/ID consistency, line-item arithmetic sum, and duplicate document checks."
  },
  {
    index: 5,
    key: "awaiting_review",
    label: "Awaiting human review",
    moduleName: "Human-in-the-Loop Review Gate",
    description: "Requires billing specialist verification of low-confidence or flagged fields before export."
  }
];
