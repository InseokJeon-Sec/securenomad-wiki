---
title: 02. Fundamentals of Generative AI (Domain 2)
sidebar_label: 02. GenAI Basics
sidebar_position: 3
description: AIF-C01 Domain 2 — foundation models, LLMs, tokens, embeddings, prompts, the value and risks of generative AI, and AWS GenAI services
---

# Domain 2 — Fundamentals of Generative AI (24%)

:::tip When an unfamiliar service or term appears
Each service, model, or acronym gets a short parenthetical on first use. For the full list and one-line meanings, see the **[one-line glossary](./06-glossary.md)**.
:::

This domain tests **what generative AI is, how it works, and when to use it**, plus its **benefits and risks**. Combined with Domain 3 (FM applications) it's half the exam. The concepts overlap with YouTube "AI 바로 알기" episodes 1–2 (LLMs, tokens, hallucination).

:::note How this page is organized
**2.1 core concepts → 2.2 tokens, embeddings, transformers → 2.3 FM lifecycle → 2.4 value and risks → 2.5 AWS GenAI services**, followed by **17 practice questions**.
:::

---

## 2.1 Core concepts — FM, LLM, generative AI

- **Foundation Model (FM)**: a **general-purpose large model pre-trained** on massive data. One model adapts to many tasks.
- **LLM (Large Language Model)**: an FM specialized for text. Generates sentences by predicting the next token.
- **Multimodal model**: handles not just text but several modalities together — images, audio, etc.
- **Generative AI**: uses FMs to **generate** new content (text, images, code, summaries).

> The biggest difference: traditional ML mainly does **prediction/classification**, while generative AI's purpose is **generation**.

## 2.2 How it works — tokens, embeddings, transformers

- **Token**: the processing unit that text is split into (word fragments). The model predicts the next token **probabilistically**, token by token.
- **Embedding**: converts tokens/sentences into **numeric vectors carrying meaning**. Similar meaning → nearby vectors → the basis of search and RAG.
- **Transformer**: the neural-network architecture of modern LLMs. **Attention** weights the contextually important tokens.
- **Context window**: how many tokens the model can see at once. Overflow gets truncated.
- **Parameters**: the weights the model adjusted during training. More parameters → more expressive power, but higher cost and latency.

## 2.3 FM lifecycle

Data selection → **pre-training** → adaptation (fine-tuning/alignment) → evaluation → deployment → monitoring.

- **Pre-training**: builds base capability from large general-purpose data (very expensive).
- **Fine-tuning**: additional training for a specific domain or tone.
- **RLHF (reinforcement learning from human feedback)**: aligns the model to human preference (helpful, harmless).

## 2.4 Value and risks of generative AI

### Benefits
- Content generation, summarization, translation, code writing, productivity gains, rapid prototyping, personalization.

### Risks & limits (exam favorites)

| Risk | Description |
|---|---|
| **Hallucination** | Plausible but **factually wrong** output |
| **Bias** | Reproduces the bias in the training data |
| **Non-determinism** | Different answers to the same input each time |
| **Prompt injection** | Malicious input overrides instructions |
| **Knowledge cutoff** | Doesn't know anything after training → supplement with RAG |
| **Data privacy** | Risk of sensitive data entering input or training |

> Counter hallucination and knowledge cutoff with **RAG**, bias and toxicity with **guardrails and responsible-AI tools**, and non-determinism with **temperature control and repeated evaluation**.

## 2.5 AWS generative AI services

| Service | Purpose |
|---|---|
| **Amazon Bedrock** | Multiple FMs (Anthropic Claude, Amazon Titan/Nova, Meta Llama, etc.) via API. Serverless; supports customization, RAG, agents, guardrails |
| **Amazon Q Developer** | Generative AI for coding/development assistance |
| **Amazon Q Business** | A work assistant connected to internal data |
| **SageMaker JumpStart** | Pick, deploy, and fine-tune pre-trained FMs |
| **PartyRock** | A no-code playground to build GenAI apps (Bedrock-based) |
| **Amazon Titan / Nova** | AWS's own FMs (text, embeddings, image, etc.) |

> "Borrow foundation models via API" → **Bedrock**. "Pick, deploy, and tune a model yourself" → **SageMaker (JumpStart)**.

---

## Practice questions (Domain 2)

**Q1.** What is a general-purpose large model, pre-trained on massive data, that adapts to many tasks?

<details>
<summary>Answer & explanation</summary>

**Foundation Model (FM).** A text-specialized FM is an LLM.
</details>

**Q2.** What's the biggest difference in purpose between traditional ML and generative AI?

<details>
<summary>Answer & explanation</summary>

**Traditional ML predicts/classifies; generative AI generates new content.**
</details>

**Q3.** What's the basic unit an LLM uses to process text?

<details>
<summary>Answer & explanation</summary>

**Token.** The model predicts the next token probabilistically, token by token.
</details>

**Q4.** Which representation — the basis of search and RAG — places more similar sentences as nearer vectors?

<details>
<summary>Answer & explanation</summary>

**Embedding.** Meaning converted into a numeric vector.
</details>

**Q5.** What is the neural-network architecture of modern LLMs, and the mechanism that weights contextually important tokens?

<details>
<summary>Answer & explanation</summary>

The **Transformer** architecture and the **attention** mechanism.
</details>

**Q6.** The phenomenon where a model confidently generates plausible but false content?

<details>
<summary>Answer & explanation</summary>

**Hallucination.** When factual grounding is needed, supplement with RAG.
</details>

**Q7.** How do you make up, in practice, for the model not knowing information after its training cutoff?

<details>
<summary>Answer & explanation</summary>

**RAG (retrieval-augmented generation).** Retrieve external/recent knowledge and attach it to the prompt.
</details>

**Q8.** What's the term for how many tokens a model can process at once?

<details>
<summary>Answer & explanation</summary>

**Context window.** Anything beyond it is truncated.
</details>

**Q9.** You want to call FMs from multiple providers via API with no server management, and use RAG, guardrails, and agents too.

<details>
<summary>Answer & explanation</summary>

**Amazon Bedrock.** A fully managed FM platform.
</details>

**Q10.** The AWS generative AI assistant that helps developers code and debug?

<details>
<summary>Answer & explanation</summary>

**Amazon Q Developer.** The work/internal-data assistant is Q Business.
</details>

**Q11.** The SageMaker capability to pick and deploy or fine-tune pre-trained FMs?

<details>
<summary>Answer & explanation</summary>

**SageMaker JumpStart.**
</details>

**Q12.** The technique that aligns a model to be helpful and harmless using human preference feedback?

<details>
<summary>Answer & explanation</summary>

**RLHF (reinforcement learning from human feedback).**
</details>

**Q13.** Why do answers vary slightly for the same prompt, and how do you control it?

<details>
<summary>Answer & explanation</summary>

**Because generation is probabilistic (non-deterministic).** Sampling parameters like temperature control diversity (low = consistent, high = diverse).
</details>

**Q14.** What trade-off generally comes with more model parameters?

<details>
<summary>Answer & explanation</summary>

**Expressiveness/performance rise, but cost, latency, and resource consumption grow.**
</details>

**Q15.** Difference between pre-training and fine-tuning?

<details>
<summary>Answer & explanation</summary>

**Pre-training = forming base capability from large general data (costly). Fine-tuning = additional training tailored to a specific domain/style.**
</details>

**Q16.** The AWS playground to experiment with Bedrock-based generative AI apps without coding?

<details>
<summary>Answer & explanation</summary>

**PartyRock.**
</details>

**Q17.** The basic principle for reducing data-privacy risk when adopting generative AI?

<details>
<summary>Answer & explanation</summary>

**Don't put sensitive data into input or training — or minimize and mask it — and control access.** What you never put in can't leak.
</details>
