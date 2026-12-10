/**
 * ClaimReady — Modular AI Model-Provider Abstraction & Router
 * Separates OCR, Document Classification, Structured Extraction,
 * Validation Explanation, and Claim Summarization into independent services.
 *
 * SAFETY & HONESTY RULES:
 * - Zero API keys in browser code; provider credentials live strictly in backend env vars.
 * - Never claim a cloud or local model processed a document when the output is simulated.
 * - Deterministic Python/JS rules handle all arithmetic, dates, required fields, and consistency checks.
 */

export const AI_PROVIDERS = [
  {
    id: "ollama_local",
    name: "Local Ollama (Open-Source)",
    defaultModel: "qwen2.5:14b-instruct / llama3.1:8b",
    costTier: "Local Compute (Zero API Cost)",
    envVar: "OLLAMA_BASE_URL",
    configuredInDemo: false,
    status: "Unavailable (Local Server Not Connected)",
    fallbackLabel: "Labelled Local Demo Simulation",
    recommendedDefault: true
  },
  {
    id: "gemini",
    name: "Google Gemini API",
    defaultModel: "gemini-2.5-pro / gemini-2.5-flash",
    costTier: "Paid API (Token-Billed)",
    envVar: "GEMINI_API_KEY",
    configuredInDemo: false,
    status: "Unavailable (Backend Key Not Configured)",
    fallbackLabel: "Labelled Local Demo Simulation",
    recommendedDefault: false
  },
  {
    id: "anthropic",
    name: "Anthropic Claude API",
    defaultModel: "claude-sonnet-4-5",
    costTier: "Paid API (Token-Billed)",
    envVar: "ANTHROPIC_API_KEY",
    configuredInDemo: false,
    status: "Unavailable (Backend Key Not Configured)",
    fallbackLabel: "Labelled Local Demo Simulation",
    recommendedDefault: false
  },
  {
    id: "openai",
    name: "OpenAI API",
    defaultModel: "gpt-4.1 / gpt-4.1-mini",
    costTier: "Paid API (Token-Billed)",
    envVar: "OPENAI_API_KEY",
    configuredInDemo: false,
    status: "Unavailable (Backend Key Not Configured)",
    fallbackLabel: "Labelled Local Demo Simulation",
    recommendedDefault: false
  }
];

export const AI_SERVICES = [
  {
    id: "ocr",
    name: "OCR Service",
    backendModule: "backend/services/ocr_service.py",
    preferredProvider: "ollama_local",
    engineNote: "PaddleOCR / Tesseract local worker, or optional Google Document AI / Azure Document Intelligence.",
    deterministic: false
  },
  {
    id: "classification",
    name: "Document Classification",
    backendModule: "backend/services/classification_service.py",
    preferredProvider: "ollama_local",
    engineNote: "Classifies UB-04, CMS-1500, Discharge Summary, Operative Report, and Payer Cards.",
    deterministic: false
  },
  {
    id: "extraction",
    name: "Structured Extraction",
    backendModule: "backend/services/extraction_service.py",
    preferredProvider: "ollama_local",
    engineNote: "Maps OCR tokens to strict JSON claim schema with source-document references and confidence scores.",
    deterministic: false
  },
  {
    id: "deterministic_validation",
    name: "Deterministic Validation Engine",
    backendModule: "backend/services/validation_service.py",
    preferredProvider: "deterministic_python",
    engineNote: "Pure Python/JS rules for arithmetic sums, date chronology, required fields, and duplicate hashes. Never replaced by an LLM.",
    deterministic: true
  },
  {
    id: "validation_explanation",
    name: "Validation Explanation",
    backendModule: "backend/services/validation_service.py",
    preferredProvider: "ollama_local",
    engineNote: "Optional human-readable explanation of deterministic rule findings citing source documents.",
    deterministic: false
  },
  {
    id: "summarization",
    name: "Claim Summarization",
    backendModule: "backend/services/summarization_service.py",
    preferredProvider: "ollama_local",
    engineNote: "Generates structured review summaries after human verification; never makes coverage determinations.",
    deterministic: false
  }
];

export const ROUTING_POLICIES = [
  {
    id: "local_first",
    label: "Local-First (Default)",
    description: "Prioritizes local Ollama / open-source OCR to minimize PHI egress and API cost, falling back to configured cloud providers only when needed."
  },
  {
    id: "cost_balanced",
    label: "Cost-Balanced",
    description: "Uses local models for classification and summarization, and a configured frontier API only for complex multi-page extraction."
  },
  {
    id: "strict_local_only",
    label: "Strict Local / Air-Gapped",
    description: "Disables all external LLM APIs and routes exclusively to local open-source models and deterministic rules."
  }
];

/**
 * Resolves the effective provider for a given service task based on routing policy
 * and backend credential availability.
 */
export function resolveServiceRoute(serviceId, policyId = "local_first", preferredOverrides = {}) {
  const service = AI_SERVICES.find((s) => s.id === serviceId);
  if (!service) return null;

  if (service.deterministic) {
    return {
      serviceId,
      providerName: "Deterministic Rules Engine (Local)",
      executionMode: "Active (Deterministic)",
      isSimulated: false,
      note: "Always executed deterministically without LLM involvement."
    };
  }

  const chosenProviderId =
    policyId === "strict_local_only"
      ? "ollama_local"
      : preferredOverrides[serviceId] || service.preferredProvider;

  const provider = AI_PROVIDERS.find((p) => p.id === chosenProviderId) || AI_PROVIDERS[0];

  return {
    serviceId,
    providerId: provider.id,
    providerName: provider.name,
    executionMode: provider.configuredInDemo ? "Live Backend Connected" : "Unavailable — Labelled Demo Fallback",
    isSimulated: !provider.configuredInDemo,
    note: provider.configuredInDemo
      ? `Routed via backend ${provider.envVar}.`
      : `${provider.envVar} not configured in this static prototype; displaying clearly labelled simulated output.`
  };
}

/**
 * Optional multi-model benchmark comparison on a single synthetic test document.
 * Never runs automatically on every claim; invoked only on explicit user request.
 */
export function runSyntheticMultiModelComparison(claim) {
  const sampleDoc = claim.documents[0]?.filename || "ub04_itemized_ledger_8491.pdf";
  return {
    executedAt: new Date().toISOString().slice(0, 19).replace("T", " "),
    sourceDocument: sampleDoc,
    isSimulated: true,
    disclaimer:
      "SIMULATED BENCHMARK OUTPUT — No external model APIs were called. Connect backend environment variables to run live multi-model evaluation on synthetic test packets.",
    candidates: [
      {
        provider: "Local Ollama (Qwen2.5-14B)",
        status: "Simulated Fallback",
        estimatedLatency: "2.4s (Local GPU est.)",
        costEstimate: "$0.00 / doc",
        extractedTotal: "$23,240.00",
        flagDetected: "Yes — arithmetic delta flagged by deterministic rules"
      },
      {
        provider: "Google Gemini API (2.5 Flash)",
        status: "Unavailable (Env Not Set — Simulated)",
        estimatedLatency: "1.1s (API est.)",
        costEstimate: "Paid API (Token-billed)",
        extractedTotal: "$23,240.00",
        flagDetected: "Yes — arithmetic delta flagged by deterministic rules"
      },
      {
        provider: "Anthropic Claude API (Sonnet)",
        status: "Unavailable (Env Not Set — Simulated)",
        estimatedLatency: "1.6s (API est.)",
        costEstimate: "Paid API (Token-billed)",
        extractedTotal: "$23,240.00",
        flagDetected: "Yes — arithmetic delta flagged by deterministic rules"
      },
      {
        provider: "OpenAI API (GPT-4.1)",
        status: "Unavailable (Env Not Set — Simulated)",
        estimatedLatency: "1.4s (API est.)",
        costEstimate: "Paid API (Token-billed)",
        extractedTotal: "$23,240.00",
        flagDetected: "Yes — arithmetic delta flagged by deterministic rules"
      }
    ]
  };
}
