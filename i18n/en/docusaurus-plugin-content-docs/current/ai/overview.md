---
title: AI Basics
sidebar_label: Overview
sidebar_position: 0
slug: /ai
description: AI knowledge material from the definition and operation of LLMs through RAG, embeddings, and agents
---

# AI Basics

AI (especially LLMs) organized from the concepts. No math; the focus is on understanding the principles.

:::info Section split
- **AI Basics (here)**: AI technology itself — the definition and operation of LLMs
- **[AI for Security](/en/security/ai-for-security/overview)**: using AI for security
:::

## Learning path

### Foundations — big picture & how it works
1. [Terminology](/en/ai/foundations/terms) — AI / ML / deep learning / generative AI
2. [What is an LLM](/en/ai/foundations/what-is-llm)
3. [How an LLM works](/en/ai/foundations/how-llm-works) — tokens, next-token prediction
4. [How it's trained](/en/ai/foundations/training) — pretraining · fine-tuning · RLHF
5. [Hallucination & limits](/en/ai/foundations/hallucination)

### Using — prompting & RAG
6. [Prompting basics](/en/ai/using/prompting)
7. [RAG (retrieval-augmented generation)](/en/ai/using/rag)
8. [Embeddings & vector DB](/en/ai/using/embeddings)
9. [Fine-tuning vs RAG vs prompting](/en/ai/using/finetune-vs-rag)

### Advanced — agents & local LLM
10. [AI agents · tools · MCP](/en/ai/advanced/agents-mcp)
11. [Multimodal](/en/ai/advanced/multimodal)
12. [Local LLM](/en/ai/advanced/local-llm)

### Deep Dive — technical detail
- [Tokenizers & BPE](/en/ai/deep-dive/tokenizer) — subword splitting
- [Attention & Transformer](/en/ai/deep-dive/attention) — Q·K·V, Scaled Dot-Product, multi-head
- [Sampling & decoding](/en/ai/deep-dive/sampling) — temperature · top-k · top-p
- [System prompt & role separation](/en/ai/deep-dive/roles-and-system-prompt) — role token stream · prompt injection · LLM07
- [Pre-training & alignment](/en/ai/deep-dive/pretraining-and-alignment) — SFT · RLHF · shallow alignment · external guardrails
- [RLHF & refusal mechanism](/en/ai/deep-dive/refusal-and-jailbreak) — three refusal layers · jailbreak categories · guardrails outside the model
- [Training data provenance & poisoning](/en/ai/deep-dive/data-provenance-and-poisoning) — five data sources · attack surface · three poisoning categories · supply-chain defense · LLM04
- [Embeddings & vector DB — new attack surface](/en/ai/deep-dive/embeddings-and-vector-db) — meaning map · semantic search · inversion · poisoned docs · access control · LLM08
- [RAG internals](/en/ai/deep-dive/rag-internals) — chunking · embeddings · ANN · reranking
- [Fine-tuning & LoRA](/en/ai/deep-dive/finetuning-lora) — PEFT · LoRA · QLoRA
- [Inference optimization](/en/ai/deep-dive/inference-optimization) — KV cache · quantization · batching
- [Multi-agent & orchestration](/en/ai/deep-dive/multi-agent-orchestration) — 4 patterns · roles · decomposition attack · trust boundary · 4-layer defense
- [Agent memory & state](/en/ai/deep-dive/agent-memory-and-state) — 4 memory types · walking vault · memory injection · 4-part defense
- [Sandboxing & isolation](/en/ai/deep-dive/sandbox-and-isolation) — 5 isolation layers · network/credential separation · metadata blocking · 4 permission principles
- [Inference serving & API gateway](/en/ai/deep-dive/inference-serving-and-api-gateway) — serving & gateway roles · key leakage/LLMjacking · unbounded consumption (LLM10) · multi-tenancy · 4 defenses
- [Model hubs & supply chain](/en/ai/deep-dive/model-hub-and-supply-chain) — supply-chain components · pickle vs safetensors · malicious/tampered models (LLM03) · trust_remote_code · 4 defenses
- [AI threat model overview](/en/ai/deep-dive/threat-model-overview) — five layers · attack surface · common axes · trust boundary · five threat-modeling questions
- [OWASP LLM Top 10 ① (LLM01–05)](/en/ai/deep-dive/owasp-llm-top10-llm01-05) — the whole map · injection · sensitive-info disclosure · supply chain · poisoning · output handling · defensive view
- [OWASP LLM Top 10 ② (LLM06–10)](/en/ai/deep-dive/owasp-llm-top10-llm06-10) — excessive agency · system prompt leakage · vector & embedding weaknesses · misinformation · unbounded consumption · full mapping
- [MITRE ATLAS (attacker's view)](/en/ai/deep-dive/mitre-atlas) — ATT&CK for AI · tactic flow · AI-specific tactics · breaking attacks into stages · four adversarial-ML families · using it with OWASP
- [Dissecting Real AI Attacks (defender's view)](/en/ai/deep-dive/ai-attack-case-studies) — agentic auto-attacks · LLMjacking · tool-description poisoning · developer-token theft · common patterns · ATLAS mapping · prioritized response
- [Using AI for Defense (SOC automation)](/en/ai/deep-dive/ai-for-defense) — AI as a defensive tool · first-line work it does well · pros and cons · defensive AI as a target · staged trust design · adoption checklist

### Hands-on — Build It Yourself
- [① Prompt-Injection Detection Rules](/en/ai/hands-on/prompt-injection-detection-rules) — input-signature + output-behavior two-axis design · weighted-sum routing · confusion-matrix evaluation · tuning loop (defense & detection only)

### Reference
13. [Model & provider landscape](/en/ai/reference/model-landscape)
14. [Glossary](/en/ai/reference/glossary)
