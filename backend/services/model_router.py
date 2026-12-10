"""
ClaimReady — Modular AI Model-Provider Abstraction & Router
Routes tasks (classification, structured extraction, validation explanation, summarization)
based on task type, provider availability, cost policy, and backend environment variables.
Defaults to local/open-source processing (Ollama) where practical.
Never claims a provider processed a document when falling back to demo simulation.
"""

import os
from dataclasses import dataclass
from typing import Dict, List, Optional


@dataclass(frozen=True)
class ProviderSpec:
    provider_id: str
    display_name: str
    env_var: str
    default_model: str
    is_local: bool
    cost_tier: str


PROVIDERS: Dict[str, ProviderSpec] = {
    "ollama": ProviderSpec(
        provider_id="ollama",
        display_name="Local Ollama",
        env_var="OLLAMA_BASE_URL",
        default_model="qwen2.5:14b-instruct",
        is_local=True,
        cost_tier="local_compute",
    ),
    "gemini": ProviderSpec(
        provider_id="gemini",
        display_name="Google Gemini API",
        env_var="GEMINI_API_KEY",
        default_model="gemini-2.5-flash",
        is_local=False,
        cost_tier="paid_api",
    ),
    "anthropic": ProviderSpec(
        provider_id="anthropic",
        display_name="Anthropic Claude API",
        env_var="ANTHROPIC_API_KEY",
        default_model="claude-sonnet-4-5",
        is_local=False,
        cost_tier="paid_api",
    ),
    "openai": ProviderSpec(
        provider_id="openai",
        display_name="OpenAI API",
        env_var="OPENAI_API_KEY",
        default_model="gpt-4.1-mini",
        is_local=False,
        cost_tier="paid_api",
    ),
}


class ModelRouter:
    """Selects an available model provider by task, policy, and configured backend credentials."""

    def __init__(self, policy: str = "local_first"):
        self.policy = policy

    def get_provider_status(self) -> List[dict]:
        statuses = []
        for spec in PROVIDERS.values():
            configured = bool(os.getenv(spec.env_var))
            statuses.append(
                {
                    "provider_id": spec.provider_id,
                    "display_name": spec.display_name,
                    "default_model": spec.default_model,
                    "is_local": spec.is_local,
                    "cost_tier": spec.cost_tier,
                    "configured": configured,
                    "status": "available" if configured else "unavailable_not_configured",
                }
            )
        return statuses

    def select_provider(self, task: str, preferred_provider: Optional[str] = None) -> dict:
        order = ["ollama", "gemini", "anthropic", "openai"]
        if self.policy == "strict_local_only":
            order = ["ollama"]
        elif preferred_provider and preferred_provider in PROVIDERS:
            order = [preferred_provider] + [p for p in order if p != preferred_provider]

        for pid in order:
            spec = PROVIDERS[pid]
            if os.getenv(spec.env_var):
                return {
                    "task": task,
                    "provider_id": spec.provider_id,
                    "model": spec.default_model,
                    "simulated": False,
                    "status": "routed_live",
                }

        return {
            "task": task,
            "provider_id": "demo_fallback",
            "model": "simulated-local-fallback",
            "simulated": True,
            "status": "unavailable_using_labelled_fallback",
        }
