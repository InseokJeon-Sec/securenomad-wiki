---
title: 03. Applications of Foundation Models (Domain 3)
sidebar_label: 03. Applying FMs
sidebar_position: 4
description: AIF-C01 Domain 3 — prompt engineering, RAG, fine-tuning, inference parameters, model evaluation, and Bedrock features
---

# Domain 3 — Applications of Foundation Models (28%)

:::tip When an unfamiliar service or term appears
Each service, model, or acronym gets a short parenthetical on first use. For the full list and one-line meanings, see the **[one-line glossary](./06-glossary.md)**.
:::

**The heaviest-weighted domain.** It tests how you actually **apply, customize, and evaluate** FMs. The keys are choosing among prompt → RAG → fine-tuning, inference parameters, evaluation methods, and Bedrock's features.

:::note How this page is organized
**3.1 prompt engineering → 3.2 the three customization levels (prompt/RAG/fine-tuning) → 3.3 inference parameters → 3.4 model evaluation → 3.5 core Bedrock features**, followed by **20 practice questions**.
:::

---

## 3.1 Prompt engineering

- **Zero-shot**: instruction only, no examples. **Few-shot**: a few examples included → better format and quality.
- **A good prompt**: clear instruction + context + output format + (when needed) a role.
- **Eliciting reasoning**: having the model think step by step (chain-of-thought) raises quality on complex reasoning.
- **Prompt templates**: reuse by inserting variables. Version them with Bedrock's prompt management.
- **Risk**: **prompt injection** (malicious input overrides instructions) → isolate and validate input as data.

## 3.2 The three customization levels — when to use what (key)

| Method | How | Fits | Cost/difficulty |
|---|---|---|---|
| **Prompt engineering** | Adjust input only | Format, tone, simple context | Low |
| **RAG** | Retrieve external knowledge and combine | Recent/internal factual grounding | Medium |
| **Fine-tuning** | Further-train the model | Embedding a specific tone, format, expertise | High |

Decision order: **solve with prompting → if knowledge is lacking, RAG → if style/expertise is needed, fine-tuning.**

- **RAG (retrieval-augmented generation)**: embed the question, find relevant documents in a **vector DB**, and attach them to the prompt. Reduces hallucination and knowledge-cutoff issues and lets you cite sources.
- **Vector store options (AWS)**: OpenSearch (vector), Aurora/RDS (pgvector = PostgreSQL vector-search extension), Neptune — and Bedrock Knowledge Bases ties these together and manages them.
- **Fine-tuning kinds**: supervised fine-tuning, **domain adaptation (continued pre-training)**. Data quality and privacy are decisive (training data stays in the model permanently).

## 3.3 Inference parameters — tuning output behavior

| Parameter | Effect |
|---|---|
| **Temperature** | Low = deterministic/consistent; high = diverse/creative (harder to control) |
| **Top-p / Top-k** | Trim the candidate-token distribution to balance diversity and quality |
| **Max tokens** | Upper limit on output length |
| **Stop sequences** | Stop generation at a given string |

> "Factual consistency matters" → low temperature. "Brainstorming/diversity" → high.

## 3.4 Model evaluation

- **Qualitative**: human evaluation of quality, usefulness, safety.
- **Quantitative metrics**: task-specific — **ROUGE/BLEU** for summarization/translation, accuracy/F1 for classification, hit rate for embedding search, etc.
- **Benchmarks**: compare on standard datasets. **Bedrock Model Evaluation** runs automated/human evaluation.
- Weigh **cost, latency, accuracy, and safety** together. "Passed once = safe" is false → evaluate multiple times, across a distribution.

## 3.5 Core Amazon Bedrock features

| Feature | What it does |
|---|---|
| **Knowledge Bases** | Managed **RAG** — automates connecting data sources, embedding, retrieval |
| **Agents** | Agents that carry out multi-step tasks and tool (API) calls |
| **Guardrails** | Safety guardrails that filter harmful/denied topics and PII |
| **Model customization** | Fine-tuning and domain adaptation |
| **Prompt management / flows** | Prompt versioning and workflows |
| **Provisioned throughput** | Reserve throughput (large-scale operation, predictable cost) |

> Managed RAG instead of building it yourself → **Knowledge Bases**. Safety filter → **Guardrails**. Multi-step tasks that use tools → **Agents**.

---

## Practice questions (Domain 3)

**Q1.** The technique of including a few answer examples in the prompt to raise output format/quality?

<details>
<summary>Answer & explanation</summary>

**Few-shot prompting.** Instruction only, no examples, is zero-shot.
</details>

**Q2.** You want answers grounded in the latest internal documents, without retraining the model.

<details>
<summary>Answer & explanation</summary>

**RAG.** Retrieves external/recent knowledge and combines it into the prompt. Cheaper and more flexible than retraining (fine-tuning) and reduces hallucination.
</details>

**Q3.** You must embed a consistent tone and output format into the model. The knowledge rarely changes.

<details>
<summary>Answer & explanation</summary>

**Fine-tuning.** Imprints style, format, and expertise into the model. If knowledge changes often, use RAG.
</details>

**Q4.** The usual order to try prompt / RAG / fine-tuning?

<details>
<summary>Answer & explanation</summary>

**Prompt → (knowledge gap) RAG → (style/expertise) fine-tuning.** Cheapest and easiest first.
</details>

**Q5.** In RAG, into what are the question and documents converted to find relevant documents?

<details>
<summary>Answer & explanation</summary>

**Embeddings (vectors).** Relevant documents are retrieved by vector similarity (vector DB).
</details>

**Q6.** For a customer-support bot where factual consistency matters, which direction for temperature?

<details>
<summary>Answer & explanation</summary>

**Low.** Yields deterministic, consistent output. Raise it when diversity/creativity is needed.
</details>

**Q7.** The parameter that stops output at a specific string?

<details>
<summary>Answer & explanation</summary>

**Stop sequences.** The length cap is max tokens.
</details>

**Q8.** The Bedrock feature to connect data sources and set up managed RAG?

<details>
<summary>Answer & explanation</summary>

**Knowledge Bases.** Automates embedding, retrieval, and combining.
</details>

**Q9.** The Bedrock feature that filters the model from outputting harmful/denied topics or PII?

<details>
<summary>Answer & explanation</summary>

**Guardrails.**
</details>

**Q10.** The Bedrock feature that performs multi-step tasks using tools such as API calls?

<details>
<summary>Answer & explanation</summary>

**Agents.**
</details>

**Q11.** Metrics commonly used for quantitative evaluation of summarization/translation quality?

<details>
<summary>Answer & explanation</summary>

**ROUGE (summarization) / BLEU (translation).** Classification uses accuracy/F1.
</details>

**Q12.** The basic principle for reducing prompt injection?

<details>
<summary>Answer & explanation</summary>

**Isolate and validate external/user input as 'data', not 'commands'.** Separate system instructions from user input.
</details>

**Q13.** The Bedrock option to reserve throughput at large scale for predictable performance and cost?

<details>
<summary>Answer & explanation</summary>

**Provisioned throughput.**
</details>

**Q14.** A typical situation where fine-tuning is less appropriate than RAG?

<details>
<summary>Answer & explanation</summary>

**When knowledge changes often or source citation is needed.** Use RAG then. Fine-tuning carries retraining cost and the problem of data being permanently imprinted.
</details>

**Q15.** The technique of prompting the model to reason step by step to improve quality on complex problems?

<details>
<summary>Answer & explanation</summary>

**Chain-of-thought (step-by-step) prompting.**
</details>

**Q16.** The Bedrock feature that compares the quality of multiple models via automated and human evaluation?

<details>
<summary>Answer & explanation</summary>

**Model Evaluation.** Supports tasks, metrics, and human evaluation.
</details>

**Q17.** Why shouldn't you put customer PII as-is into fine-tuning training data?

<details>
<summary>Answer & explanation</summary>

**Training data stays permanently in the model weights, creating leakage/memorization risk.** Remove, pseudonymize, or minimize it before training.
</details>

**Q18.** Give examples of stores usable for vector search on AWS.

<details>
<summary>Answer & explanation</summary>

**OpenSearch (vector), Aurora/RDS PostgreSQL (pgvector)**, etc. Bedrock Knowledge Bases ties these together and manages them.
</details>

**Q19.** The risk of setting temperature very high?

<details>
<summary>Answer & explanation</summary>

**Output is diverse/creative but hard to control and can become off-base or inaccurate.**
</details>

**Q20.** In generative AI evaluation, why is "it passed one test, so it's safe" wrong?

<details>
<summary>Answer & explanation</summary>

**Output is non-deterministic, so the same input can differ.** Safety and quality must be evaluated multiple times, across a distribution, with varied inputs.
</details>
