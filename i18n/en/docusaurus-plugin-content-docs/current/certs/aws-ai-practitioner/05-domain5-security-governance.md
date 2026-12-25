---
title: 05. Security, Compliance & Governance (Domain 5)
sidebar_label: 05. Security & Governance
sidebar_position: 6
description: AIF-C01 Domain 5 — access control, data protection, compliance, and governance for AI solutions, with AWS services
---

# Domain 5 — Security, Compliance & Governance for AI Solutions (14%)

:::tip When an unfamiliar service or term appears
Each service, model, or acronym gets a short parenthetical on first use. For the full list and one-line meanings, see the **[one-line glossary](./06-glossary.md)**.
:::

This domain tests how to **secure AI systems, stay compliant, and operate responsibly**. On top of the IAM/encryption/logging concepts that overlap with the SAA-C03 security domain, it adds AI-specific data and model governance.

:::note How this page is organized
**5.1 access control & network → 5.2 data protection → 5.3 data & model governance → 5.4 compliance & audit → 5.5 shared responsibility model**, followed by **14 practice questions**.
:::

---

## 5.1 Access control and network security

- **IAM**: controls, with least privilege, who accesses which AI resources (Bedrock models, SageMaker, data). People use roles/federation; services use roles.
- **Network isolation**: reach Bedrock/SageMaker **without going over the internet** via **VPC endpoints (PrivateLink)** → data doesn't leave.
- **By default, Bedrock/SageMaker do not use** customer data **to retrain FMs** (data privacy).

## 5.2 Data protection

- **Encryption**: **KMS** at rest, **TLS** in transit. Encrypt training data, model artifacts, and prompt logs alike.
- **Minimize sensitive data**: don't put PII into training/prompts, or **mask/pseudonymize** it. Detect/remove PII with Comprehend/Guardrails.
- **Data quality & provenance**: use provenance-verified data to prevent bias and contamination (preventing data poisoning).

## 5.3 Data governance and model governance

- **Data governance**: policies for collection, retention, use, and disposal; lineage; access control. Manage classification and permissions with **SageMaker + AWS Glue Data Catalog / Lake Formation**.
- **Model governance**: model version/approval/deployment history, **Model Cards**, performance/drift monitoring (Model Monitor).
- **Audit trail**: record who called or changed which model and when.

## 5.4 Compliance & audit

- **CloudTrail**: records API calls (model invocation, config changes) → audit.
- **AWS Config**: continuously evaluates whether resource configuration meets rules.
- **AWS Artifact**: download AWS's **compliance reports** (ISO, SOC, PCI, etc.).
- **Data residency**: control processing to only specific regions (for regulation).
- Example regulations: GDPR, HIPAA, and Korea's Personal Information Protection Act, AI Framework Act, etc. — transparency duties such as "mark generative AI."

## 5.5 Shared Responsibility Model

- **AWS's responsibility ("of the cloud")**: security of infrastructure, hardware, and managed services.
- **Customer's responsibility ("in the cloud")**: data classification, access permissions, encryption settings, what you put in prompts, and how you use the model.
- In generative AI too, **responsibility for data and usage rests with the customer**.

---

## Practice questions (Domain 5)

**Q1.** You want to reach Bedrock/SageMaker without traversing the internet, reducing data-exfiltration paths.

<details>
<summary>Answer & explanation</summary>

**VPC endpoints (PrivateLink).** Reach the services over a private path.
</details>

**Q2.** The AWS service used to encrypt training data and model artifacts at rest?

<details>
<summary>Answer & explanation</summary>

**KMS.** In transit is TLS.
</details>

**Q3.** You want to detect/remove personal data (PII) in prompts/training data.

<details>
<summary>Answer & explanation</summary>

**Amazon Comprehend (PII detection) or Bedrock Guardrails (PII filter).**
</details>

**Q4.** You want to audit who invoked or changed which model and when.

<details>
<summary>Answer & explanation</summary>

**CloudTrail.** Records API calls.
</details>

**Q5.** The foundational service to control access to AI resources with least privilege?

<details>
<summary>Answer & explanation</summary>

**IAM.** People via roles/federation, services via roles.
</details>

**Q6.** To obtain AWS's ISO/SOC/PCI compliance reports?

<details>
<summary>Answer & explanation</summary>

**AWS Artifact.**
</details>

**Q7.** You want to continuously evaluate whether resource configuration meets internal/regulatory rules.

<details>
<summary>Answer & explanation</summary>

**AWS Config.**
</details>

**Q8.** In the shared responsibility model, which belongs to the 'customer'?

<details>
<summary>Answer & explanation</summary>

**Data classification, access permissions, encryption settings, prompt contents, and how the model is used.** Infrastructure security is AWS's responsibility.
</details>

**Q9.** Why shouldn't you put customer PII as-is into fine-tuning training data?

<details>
<summary>Answer & explanation</summary>

**It's permanently imprinted in the model, becoming a leakage/memorization risk.** Remove, pseudonymize, or minimize it.
</details>

**Q10.** What documents a model's version, approval, performance, and limits for model governance?

<details>
<summary>Answer & explanation</summary>

**SageMaker Model Cards.**
</details>

**Q11.** You want to classify data assets and finely manage access across a data lake.

<details>
<summary>Answer & explanation</summary>

**AWS Lake Formation (+ Glue Data Catalog).**
</details>

**Q12.** Regulation says data must not leave a specific country/region. What do you consider?

<details>
<summary>Answer & explanation</summary>

**Data residency — control the processing/storage region** and use in-region services/endpoints.
</details>

**Q13.** By default, is the data I put into Bedrock used to retrain shared FMs?

<details>
<summary>Answer & explanation</summary>

**No.** By default, customer data is not used to retrain FMs (privacy guarantee).
</details>

**Q14.** What does a generative-AI transparency duty (e.g., Korea's AI Framework Act "mark generative AI") require?

<details>
<summary>Answer & explanation</summary>

**Marking/notifying so users can tell content was AI-generated.** It's a transparency/governance requirement.
</details>
