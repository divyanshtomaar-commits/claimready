/**
 * ClaimReady — Document Ingestion, Classification & Simulated OCR Module
 * Designed to integrate with Google Document AI or Azure Document Intelligence
 * via the FastAPI backend worker queue. In prototype mode, all outputs are
 * explicitly labeled as Simulated / Demo Data.
 */

const ALLOWED_MIME_TYPES = new Set([
  "application/pdf",
  "image/jpeg",
  "image/jpg",
  "image/png"
]);

const ALLOWED_EXTENSIONS = new Set([".pdf", ".jpg", ".jpeg", ".png"]);
const MAX_FILE_SIZE_BYTES = 15 * 1024 * 1024; // 15 MB

/**
 * Validates file type and file size before accepting upload.
 */
export function validateUploadedFile(file) {
  const lowerName = (file.name || "").toLowerCase();
  const extMatch = Array.from(ALLOWED_EXTENSIONS).some((ext) => lowerName.endsWith(ext));
  const mimeMatch = file.type ? ALLOWED_MIME_TYPES.has(file.type.toLowerCase()) : extMatch;

  if (!extMatch && !mimeMatch) {
    return {
      valid: false,
      error: `Unsupported file type for "${file.name}". Only PDF, JPG, and PNG files are accepted.`
    };
  }

  if (file.size > MAX_FILE_SIZE_BYTES) {
    return {
      valid: false,
      error: `File "${file.name}" (${formatFileSize(file.size)}) exceeds the 15 MB security limit.`
    };
  }

  if (file.size <= 0) {
    return {
      valid: false,
      error: `File "${file.name}" is empty (0 bytes).`
    };
  }

  return { valid: true, error: null };
}

export function formatFileSize(bytes) {
  if (!Number.isFinite(bytes) || bytes < 1024) {
    return `${bytes || 0} B`;
  }
  const kb = bytes / 1024;
  if (kb < 1024) {
    return `${kb.toFixed(1)} KB`;
  }
  const mb = kb / 1024;
  return `${mb.toFixed(2)} MB`;
}

/**
 * Splits a filename into base name and extension for accessible single-line truncation.
 */
export function splitFilenameForDisplay(filename) {
  const lastDot = filename.lastIndexOf(".");
  if (lastDot <= 0) {
    return { base: filename, ext: "" };
  }
  return {
    base: filename.slice(0, lastDot),
    ext: filename.slice(lastDot)
  };
}

/**
 * Heuristic classifier for uploaded demo filenames.
 */
export function classifyDocument(filename) {
  const lower = filename.toLowerCase();
  if (lower.includes("ub04") || lower.includes("ledger") || lower.includes("itemized")) {
    return { docClass: "UB-04 Institutional Billing Ledger", confidence: 0.98 };
  }
  if (lower.includes("cms1500") || lower.includes("professional")) {
    return { docClass: "CMS-1500 Professional Claim", confidence: 0.99 };
  }
  if (lower.includes("discharge") || lower.includes("clinical")) {
    return { docClass: "Clinical Discharge Summary", confidence: 0.96 };
  }
  if (lower.includes("operative") || lower.includes("surgery")) {
    return { docClass: "Operative Report", confidence: 0.97 };
  }
  if (lower.includes("card") || lower.includes("insurance") || lower.includes("payer")) {
    return { docClass: "Payer Identification Card", confidence: 0.94 };
  }
  return { docClass: "Supporting Clinical & Billing Record", confidence: 0.91 };
}

/**
 * Generates deterministic simulated OCR preview lines for a newly created demo claim document.
 */
export function buildSimulatedOcrRecord(file, claimContext, index) {
  const classification = classifyDocument(file.name);
  const checksumSeed = `${file.name.replace(/_copy/i, "")}-${file.size}`;
  let hash = 0;
  for (let i = 0; i < checksumSeed.length; i++) {
    hash = ((hash << 5) - hash + checksumSeed.charCodeAt(i)) | 0;
  }
  const hexChecksum = `sha256:${Math.abs(hash).toString(16).padStart(8, "0")}`;

  return {
    id: `DOC-SIM-${Date.now()}-${index}`,
    filename: file.name,
    fileSizeBytes: file.size,
    mimeType: file.type || "application/pdf",
    uploadStatus: "Uploaded (Simulated)",
    docClass: classification.docClass,
    classificationConfidence: classification.confidence,
    ocrStatus: "OCR Completed (Simulated Demo Data)",
    pageCount: file.name.toLowerCase().endsWith(".png") || file.name.toLowerCase().endsWith(".jpg") ? 1 : 2,
    checksum: hexChecksum,
    ocrPreviewLines: [
      `SIMULATED OCR TRANSCRIPT — [${classification.docClass.toUpperCase()}]`,
      `SOURCE FILE: ${file.name} (${formatFileSize(file.size)})`,
      `PATIENT (SYNTHETIC): ${claimContext.patientName} | MEMBER ID: ${claimContext.memberId}`,
      `PAYER: ${claimContext.payerName} | CATEGORY: ${claimContext.category}`,
      `SERVICE / ADMISSION DATE: ${claimContext.serviceDate || "2026-11-15"}`,
      `EXTRACTED CPT/ICD-10 TABLE: CPT 99223 ($1,850.00), CPT 74177 ($2,340.00)`,
      `NOTE: Simulated prototype extraction — no external OCR API was called.`
    ]
  };
}
