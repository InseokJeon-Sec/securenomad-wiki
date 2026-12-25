---
title: 04. Responsible AI (Domain 4)
sidebar_label: 04. Responsible AI
sidebar_position: 5
description: AIF-C01 Domain 4 — the dimensions of responsible AI (fairness, explainability, transparency, etc.), handling bias and toxicity, and AWS tools
---

# Domain 4 — Guidelines for Responsible AI (14%)

:::tip When an unfamiliar service or term appears
Each service, model, or acronym gets a short parenthetical on first use. For the full list and one-line meanings, see the **[one-line glossary](./06-glossary.md)**.
:::

This domain tests the principles for using AI **fairly, safely, and transparently**, and the AWS tools for it. It's concept-centered, so the scope is narrow but distinguishing the terms matters.

:::note How this page is organized
**4.1 dimensions of responsible AI → 4.2 bias and fairness → 4.3 transparency and explainability → 4.4 generative-AI-specific safety issues → 4.5 AWS responsible-AI tools**, followed by **14 practice questions**.
:::

---

## 4.1 Dimensions of responsible AI

AWS's axes of responsible AI (keywords to memorize):

- **Fairness**: not disadvantaging particular groups.
- **Explainability**: able to explain why a decision was made.
- **Transparency**: disclosing how the system works, its limits, and data use.
- **Robustness**: stable under perturbation and edge cases.
- **Privacy & security**: protecting personal data.
- **Governance**: policy, oversight, accountability.
- **Safety**: preventing harmful output.
- **Controllability**: humans can intervene and control.

## 4.2 Bias and fairness

- **Causes of bias**: skewed training data, underrepresented groups, label bias, feedback loops.
- **Impact**: discriminatory outcomes, loss of trust, legal risk.
- **Mitigation**: representative data, bias metrics, post-hoc correction, human review.
- **AWS tool**: **SageMaker Clarify** — provides **bias detection** before/after training and **feature attribution (explanation)**.

## 4.3 Transparency & explainability

- **Explainability**: why the model produced a given output (which features influenced it). Important in regulation, healthcare, finance.
- **Transparent communication**: telling users "this was AI-generated," along with limits and data sources.
- **AWS Model Cards (SageMaker Model Cards)**: document a model's purpose, performance, limits, and training data for governance.
- **Trade-off**: higher-performing complex models are harder to explain (black box). Balance to the use case.

## 4.4 Safety issues specific to generative AI

- **Hallucination**: plausible but false output → RAG, source citation, verification.
- **Harmful/inappropriate content**: violence, hate, sexual content → guardrails, content filters.
- **Copyright/IP**: provenance and licensing of generated output.
- **Privacy**: personal data entering training/input.
- **Misuse**: disinformation, deepfakes.
- **Human oversight (human-in-the-loop)**: a human makes the final call on hard-to-reverse decisions.

## 4.5 AWS responsible-AI tools

| Tool | What it does |
|---|---|
| **SageMaker Clarify** | Bias detection + explainability (feature attribution) |
| **SageMaker Model Monitor** | Post-deployment data/quality drift monitoring |
| **SageMaker Model Cards** | Model documentation (purpose, performance, limits) |
| **Bedrock Guardrails** | Filters harmful/denied topics and PII; reduces hallucination (grounded responses) |
| **A2I (Augmented AI)** | Human review workflow (human-in-the-loop) |
| **AWS AI Service Cards** | Disclose AWS AI services' purpose, limits, and fairness info |

> Bias/explanation → **Clarify**, post-deployment drift → **Model Monitor**, generative safety filter → **Guardrails**, human review → **A2I**.

---

## Practice questions (Domain 4)

**Q1.** The responsible-AI dimension that ensures a model doesn't make decisions disadvantaging particular demographic groups?

<details>
<summary>Answer & explanation</summary>

**Fairness.**
</details>

**Q2.** The property that a model's "why did it decide that" can be understood and explained?

<details>
<summary>Answer & explanation</summary>

**Explainability.** Especially important in regulation, healthcare, finance.
</details>

**Q3.** The AWS tool that detects bias in training data/models and explains via feature attribution?

<details>
<summary>Answer & explanation</summary>

**SageMaker Clarify.**
</details>

**Q4.** You want to detect that a deployed model's input distribution/quality changes over time.

<details>
<summary>Answer & explanation</summary>

**SageMaker Model Monitor.** Monitors data/quality drift.
</details>

**Q5.** The Bedrock feature that filters a generative model from outputting harmful/denied topics or PII?

<details>
<summary>Answer & explanation</summary>

**Guardrails.**
</details>

**Q6.** Name one representative cause of bias.

<details>
<summary>Answer & explanation</summary>

**Skewed/underrepresented training data (or label bias).** Mitigate with representative data and bias measurement.
</details>

**Q7.** What documents a model's purpose, performance, limits, and training data for governance?

<details>
<summary>Answer & explanation</summary>

**SageMaker Model Cards.** (Service-level disclosure is AI Service Cards.)
</details>

**Q8.** For hard-to-reverse, high-risk decisions, what does responsible AI recommend?

<details>
<summary>Answer & explanation</summary>

**Human oversight (human-in-the-loop).** On AWS, build a human-review workflow with A2I.
</details>

**Q9.** Which responsible-AI property tends to weaken as models get more complex and higher-performing?

<details>
<summary>Answer & explanation</summary>

**Explainability (transparency).** Performance and explainability are often a trade-off.
</details>

**Q10.** Telling users "this content was AI-generated" is which dimension?

<details>
<summary>Answer & explanation</summary>

**Transparency.**
</details>

**Q11.** How do you handle generative-AI hallucination responsibly?

<details>
<summary>Answer & explanation</summary>

**Provide grounding with RAG, cite sources, add human verification, and use Guardrails' grounded responses.**
</details>

**Q12.** The property that a model must operate stably even under perturbation or exceptional input?

<details>
<summary>Answer & explanation</summary>

**Robustness.**
</details>

**Q13.** The document that discloses an AWS AI service's own purpose, limits, and fairness info?

<details>
<summary>Answer & explanation</summary>

**AWS AI Service Cards.**
</details>

**Q14.** The operating principle for reducing generative AI's copyright/privacy risk?

<details>
<summary>Answer & explanation</summary>

**Check and minimize the provenance, licensing, and personal data of training/input data, and review the use of generated output.**
</details>
