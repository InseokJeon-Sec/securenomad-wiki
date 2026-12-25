---
title: 06. One-line Glossary of Services, Models & Terms
sidebar_label: 06. Glossary
sidebar_position: 7
description: A quick-reference glossary summarizing, in one line each, the AWS AI services, foundation models, and key terms that appear in AIF-C01
---

# AI Practitioner one-line glossary of services, models & terms

When an unfamiliar service, model, or term appears while reading, check it here **in one line**. For review and a last pass before the exam. (In the main text, each item gets a short parenthetical **on first use** in each document.)

## Fundamental concepts

| Term | One-line description |
|---|---|
| **AI / ML / deep learning / generative AI** | Nesting: AI ⊃ ML (learns from data) ⊃ deep learning (neural nets) ⊃ generative AI (generates new content) |
| **Supervised learning** | Learns from labeled data — classification (category) / regression (number) |
| **Unsupervised learning** | Finds structure without labels — clustering / anomaly detection |
| **Reinforcement learning** | Trial-and-error learning via a reward signal |
| **Feature / Label** | Feature = input variable; label = the answer to predict |
| **Training / Inference** | Training = making the model; inference = predicting with the finished model |
| **Overfitting** | Fits training data but weak on new data (generalization failure) |
| **MLOps** | Operations framework to automate, version, and monitor data, models, and deployment |

## Generative AI concepts

| Term | One-line description |
|---|---|
| **Foundation Model (FM)** | General-purpose large model pre-trained on massive data (adapts to many tasks) |
| **LLM** | A text-specialized FM (generates sentences by predicting the next token) |
| **Multimodal model** | Handles multiple modalities together — text + images, audio, etc. |
| **Token** | The processing unit text is split into |
| **Embedding** | Converts meaning into a numeric vector (the basis of search/RAG) |
| **Transformer / Attention** | Modern LLM architecture and the "weight the important tokens" mechanism |
| **Context window** | How many tokens the model can see at once |
| **Parameters** | Weights the model adjusted in training (more → higher performance, higher cost) |
| **Pre-training** | Forms base capability from large general data (costly) |
| **Fine-tuning** | Additional training tailored to a specific domain/tone |
| **RLHF** | Aligns the model to be helpful/harmless using human preference feedback |
| **Hallucination** | Plausible but factually wrong output |
| **Prompt engineering** | Adjusting output via instructions/examples (zero-shot/few-shot) |
| **RAG** | Retrieves external knowledge and combines it into the prompt (counters hallucination/knowledge cutoff) |
| **Vector DB / vector store** | A DB that stores embeddings and does similarity search (OpenSearch, pgvector, etc.) |
| **Inference parameters** | Tune output behavior — temperature (diversity), top-k/top-p, max tokens |
| **LLM-as-judge** | Automated evaluation where another model grades the output |

## Turnkey AI services (you don't build a model)

| Service | One-line description |
|---|---|
| **Rekognition** | Image/video analysis (objects, faces, unsafe content) |
| **Transcribe** | Speech → text (STT) |
| **Polly** | Text → speech (TTS) |
| **Translate** | Machine translation |
| **Comprehend** | Text analysis (sentiment, entities, key phrases, PII detection) |
| **Textract** | Extract text/tables/forms from documents (beyond OCR) |
| **Lex** | Chatbots/voice bots (conversational interface) |
| **Personalize** | Personalized recommendations |
| **Forecast** | Time-series demand forecasting |
| **Kendra** | Intelligent enterprise search of internal docs via natural language |
| **Fraud Detector** | Online fraud detection |

## Platform & generative AI services

| Service | One-line description |
|---|---|
| **SageMaker** | Comprehensive platform to build, train, and deploy ML models yourself |
| **SageMaker JumpStart** | Pick, deploy, and fine-tune pre-trained FMs |
| **SageMaker Clarify** | Bias detection + explainability (feature attribution) |
| **SageMaker Model Monitor** | Post-deployment data/quality drift monitoring |
| **SageMaker Model Cards** | Document model purpose, performance, limits (governance) |
| **Bedrock** | Fully managed GenAI service to use multiple FMs via API |
| **Bedrock Knowledge Bases** | Managed RAG (automates data connection, embedding, retrieval) |
| **Bedrock Agents** | Agents that call tools (APIs) to perform multi-step tasks |
| **Bedrock Guardrails** | Safety guardrails that filter harmful/denied topics and PII |
| **Amazon Q (Developer/Business)** | AWS generative AI assistant — for coding / for work & internal data |
| **Titan / Nova** | AWS's own foundation models (text, embeddings, image, etc.) |
| **PartyRock** | A playground to experiment with Bedrock-based GenAI apps without coding |
| **A2I (Augmented AI)** | Human review workflow (human-in-the-loop) |

## Responsible AI · security · governance

| Term | One-line description |
|---|---|
| **Fairness / Explainability / Transparency** | Responsible-AI dimensions — no discrimination / explain the decision / disclose operation and limits |
| **Human-in-the-loop** | Insert human review for high-risk, hard-to-reverse decisions |
| **AI Service Cards** | Documents disclosing an AWS AI service's purpose, limits, and fairness info |
| **Shared responsibility model** | Split between AWS (infrastructure security) and customer (data, permissions, usage) |
| **IAM / KMS / VPC endpoints** | Access control / encryption / private access — the basics of AI data protection |
| **CloudTrail / AWS Config / AWS Artifact** | API audit / configuration-compliance evaluation / compliance reports |
| **Lake Formation / Glue Data Catalog** | Data-lake permission management / data classification & catalog |

## Acronyms

| Acronym | Meaning |
|---|---|
| **FM** | Foundation Model |
| **LLM** | Large Language Model |
| **RAG** | Retrieval-Augmented Generation |
| **RLHF** | Reinforcement Learning from Human Feedback |
| **PII** | Personally Identifiable Information |
| **STT / TTS** | Speech-to-Text / Text-to-Speech |
| **ROUGE / BLEU** | Quantitative quality metrics for summarization/translation |
