---
title: 01. Fundamentals of AI and ML (Domain 1)
sidebar_label: 01. AI & ML Basics
sidebar_position: 2
description: AIF-C01 Domain 1 — the relationship of AI/ML/deep learning, learning types, the ML pipeline, and the AWS AI service map, organized for exam use
---

import YouTube from '@site/src/components/YouTube';

# Domain 1 — Fundamentals of AI and ML (20%)

:::tip When an unfamiliar service or term appears
Each service, model, or acronym gets a short parenthetical on first use. For the full list and one-line meanings, see the **[one-line glossary](./06-glossary.md)**.
:::

This domain tests the basic concepts and terms of AI, and **which AWS service fits which problem**. No deep math appears. The key is nailing **term definitions**, **distinguishing ML task types**, and **the purpose of each AWS AI service**.

:::note How this page is organized
**1.1 AI/ML/deep learning/generative AI relationship → 1.2 ML learning types → 1.3 ML development lifecycle → 1.4 AWS AI/ML service map → 1.5 fitting use cases**, followed by **18 practice questions**.
:::

---

## 1.1 AI / ML / Deep Learning / Generative AI — the nesting relationship

This section is also available as a video (EP1 · terminology).

<YouTube id="cH-fmtzipR8" title="AI, ML, deep learning, generative AI — the four terms in one diagram | AWS AI First Steps (AIF-C01) EP1" />

Memorize it as a **nesting relationship**, smaller circles inside larger ones.

- **AI (Artificial Intelligence)**: a machine performing intelligent tasks. The broadest category.
- **ML (Machine Learning)**: a way of doing AI where rules aren't hand-coded but **learned from data** to find patterns.
- **Deep Learning (DL)**: ML using multi-layer **neural networks**. Strong on unstructured data — images, audio, language.
- **Generative AI (GenAI)**: deep-learning-based, it **generates new content** (text, images, code, etc.). Foundation models and LLMs belong here.

> One line: **AI ⊃ ML ⊃ deep learning ⊃ generative AI**. "Learns from data" → ML; "generates new content" → GenAI.

## 1.2 ML learning types — the distinction is an exam point

This section is also available as a video (EP2 · learning methods).

<YouTube id="bwdzFRQvVJI" title="How does machine learning learn — supervised, unsupervised, reinforcement; training vs inference | AWS AI First Steps (AIF-C01) EP2" />

| Type | Data | What it does | Examples |
|---|---|---|---|
| **Supervised** | **Labeled** | Learns input→answer mapping | Classification (spam or not), regression (price prediction) |
| **Unsupervised** | Unlabeled | Finds hidden structure | Clustering (customer segmentation), anomaly detection, dimensionality reduction |
| **Reinforcement** | Reward signal | Learns a policy by trial and error | Games, robotics, recommendation optimization |

- **Classification** = predicting a category (spam/normal); **Regression** = predicting a continuous value (revenue, temperature).
- **Supervised vs unsupervised** hinges on **whether labels (answers) exist**. "Learns from labeled data" → supervised.

## 1.3 ML development lifecycle

This section is also available as a video (EP3 · data).

<YouTube id="qsdX2Us6A34" title="Data decides model performance — lifecycle, features, labels, overfitting | AWS AI First Steps (AIF-C01) EP3" />

A cycle: data collection → preprocessing → feature engineering → model training → **evaluation** → deployment → monitoring.

- **Training vs Inference**: training = making the model; inference = using the finished model to predict.
- **Overfitting**: fits training data but is weak on new data. **Underfitting**: fails even on training data.
- **Data split**: train / validation / test, to measure generalization.
- **Feature**: a model input variable; **Label**: the answer in supervised learning.
- **MLOps**: the operational framework that automates, versions, and monitors data, models, and deployment.

## 1.4 AWS AI/ML service map — memorize by "what it does"

This section is also available as a video (EP4 · managed services).

<YouTube id="70Xeocq5Fco" title="You Don't Have to Build the Model — AWS Managed AI Services Map | AWS AI First Steps (AIF-C01) EP4" />

### Turnkey AI services (you don't build a model)

| Service | Purpose |
|---|---|
| **Amazon Rekognition** | Image/video analysis (objects, faces, unsafe content) |
| **Amazon Transcribe** | Speech → text (STT) |
| **Amazon Polly** | Text → speech (TTS) |
| **Amazon Translate** | Machine translation |
| **Amazon Comprehend** | Text analysis (sentiment, entities, key phrases, PII detection) |
| **Amazon Textract** | Extract text/tables/forms from documents (OCR+) |
| **Amazon Lex** | Chatbots/voice bots (conversational interface) |
| **Amazon Personalize** | Personalized recommendations |
| **Amazon Forecast** | Time-series demand forecasting |
| **Amazon Kendra** | Intelligent enterprise search |
| **Amazon Fraud Detector** | Online fraud detection |

### Platform & generative AI

| Service | Purpose |
|---|---|
| **Amazon SageMaker** | A comprehensive platform to **build, train, and deploy** ML models yourself |
| **Amazon Bedrock** | A fully managed GenAI service to use multiple **foundation models** via API |
| **Amazon Q** | AWS's generative AI assistant (Q Developer / Q Business) |

> The distinction: **turnkey AI services** = take a model and use it via API right away. **SageMaker** = you build the model. **Bedrock** = you borrow foundation models.

## 1.5 When to use ML (and when not to)

- **ML fits when**: rules are too complex or change often, the pattern lives in the data, or you need scale, personalization, or prediction.
- **ML is overkill when**: a simple deterministic rule solves it, there's no data or the data quality is low, or 100% explainability is legally required but only an opaque model is feasible.
- Choose by weighing the trade-offs among **cost, accuracy, explainability, and latency**.

## 1.6 Model evaluation — the accuracy trap and precision/recall/F1

This section is also available as a video (EP5 · model evaluation).

<YouTube id="10cw235v17k" title="Accuracy 99% but Useless? — Precision, Recall, and F1 Made Simple | AWS AI First Steps (AIF-C01) EP5" />

**Looking only at accuracy deceives you.** On imbalanced data with 1% cancer patients / 99% healthy, a model that always predicts "healthy" still scores 99% accuracy — yet catches zero cancer patients. So imbalanced cases need other metrics.

Every classification metric comes from the **confusion matrix** (a 2×2 of predicted × actual).

| | Actual positive | Actual negative |
| --- | --- | --- |
| Predicted positive | TP (true positive) | FP (false positive · false alarm) |
| Predicted negative | FN (false negative · miss) | TN (true negative) |

- **Precision** = TP / (TP+FP) — of what was predicted positive, how much is truly positive. Matters when you want to **reduce false alarms (FP)** (e.g., a spam filter — flagging an important mail as spam is bad).
- **Recall** = TP / (TP+FN) — of the true positives, how many were actually caught. Matters when you want to **reduce misses (FN)** (e.g., cancer diagnosis — missing a patient is critical).
- **F1 = the harmonic mean of precision and recall.** If either is low, F1 drops sharply (precision 100 · recall 0 gives F1 near 0), filtering out models good at only one. Use it when both matter and you want balance.

Also: **regression** uses error metrics (MAE·RMSE, lower is better); **generative AI** uses similarity metrics (BLEU·ROUGE) plus still-important human evaluation. And above any technical metric, **business value** (cost, latency, ROI, satisfaction) is the final criterion.

:::tip[Situation → metric]
Balanced data → accuracy / miss is critical (cancer, fraud) → recall / false alarms are costly (spam) → precision / balance of both → F1 / numeric prediction → MAE·RMSE / final call → business value.
:::

---

## Practice questions (Domain 1)

Decide your own answer first, then expand the explanation to check.

**Q1.** You build a model that predicts "spam/normal" from labeled past emails. Which learning type?

<details>
<summary>Answer & explanation</summary>

**Supervised (classification).** It learns an input→answer mapping from labeled data. Predicting a category makes it classification.
</details>

**Q2.** You want to automatically group customers by purchase pattern, with no labels.

<details>
<summary>Answer & explanation</summary>

**Unsupervised (clustering).** Groups by finding hidden structure in the data without answers.
</details>

**Q3.** You predict **price (a continuous value)** from house area and location. Classification or regression?

<details>
<summary>Answer & explanation</summary>

**Regression.** Predicting a continuous number is regression; predicting a category is classification.
</details>

**Q4.** Which is the correct nesting of AI, ML, deep learning, and generative AI?

<details>
<summary>Answer & explanation</summary>

**AI ⊃ ML ⊃ deep learning ⊃ generative AI.** Generative AI is one application of deep learning.
</details>

**Q5.** A model is very accurate on training data but drops sharply on new data. What is it?

<details>
<summary>Answer & explanation</summary>

**Overfitting.** It's a generalization failure. Mitigate with more data, regularization, a simpler model, or cross-validation.
</details>

**Q6.** You want to detect objects and inappropriate content in uploaded images, without building a model.

<details>
<summary>Answer & explanation</summary>

**Amazon Rekognition.** A turnkey image/video analysis service.
</details>

**Q7.** You want to convert meeting recordings to text.

<details>
<summary>Answer & explanation</summary>

**Amazon Transcribe (STT).** The reverse, text→speech, is Polly.
</details>

**Q8.** You want to extract sentiment (positive/negative) and key entities/PII from customer reviews.

<details>
<summary>Answer & explanation</summary>

**Amazon Comprehend.** Analyzes sentiment, entities, key phrases, and PII in text.
</details>

**Q9.** You want to extract tables and form fields in structured form from scanned invoices.

<details>
<summary>Answer & explanation</summary>

**Amazon Textract.** Extracts not just plain text but tables and forms (beyond ordinary OCR).
</details>

**Q10.** You want to add personalized product recommendations to an e-commerce site.

<details>
<summary>Answer & explanation</summary>

**Amazon Personalize.** A dedicated personalized-recommendation service.
</details>

**Q11.** You want to forecast next quarter's demand from past sales data.

<details>
<summary>Answer & explanation</summary>

**Amazon Forecast.** A time-series demand-forecasting service.
</details>

**Q12.** You want to manage the whole process of training, tuning, and deploying a custom model on your own data.

<details>
<summary>Answer & explanation</summary>

**Amazon SageMaker.** A platform to build, train, and deploy models yourself — distinct from turnkey API services.
</details>

**Q13.** You want to call foundation models from multiple providers via API — with no server management — to build a generative AI app.

<details>
<summary>Answer & explanation</summary>

**Amazon Bedrock.** Fully managed, it serves multiple FMs via API.
</details>

**Q14.** In supervised learning, what's the difference between a 'feature' and a 'label'?

<details>
<summary>Answer & explanation</summary>

**Feature = input variable; label = the answer you want to predict.** Supervised learning trains to predict the label from the features.
</details>

**Q15.** What's the difference between 'training' and 'inference'?

<details>
<summary>Answer & explanation</summary>

**Training = making the model (adjusting parameters from data); inference = predicting on new input with the finished model.**
</details>

**Q16.** Which situation suits a simple rule-based approach better than ML?

<details>
<summary>Answer & explanation</summary>

**When rules are clear, fixed, and deterministically solvable.** E.g., a simple threshold rule like "hold for approval if amount ≥ X." ML wins when rules are complex and changeable and the pattern is in the data.
</details>

**Q17.** What is the core mechanism of reinforcement learning?

<details>
<summary>Answer & explanation</summary>

**Trial-and-error learning through a reward signal.** The agent interacts with an environment and learns a policy that maximizes cumulative reward.
</details>

**Q18.** Why split data into train/validation/test?

<details>
<summary>Answer & explanation</summary>

**To measure generalization fairly.** Tune on the validation set, then evaluate final performance on a never-seen test set to filter out overfitting.
</details>
