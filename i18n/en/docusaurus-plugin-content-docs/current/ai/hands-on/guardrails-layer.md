---
title: Building a Guardrail Layer (Hands-on)
sidebar_label: ③ Building a Guardrail Layer
sidebar_position: 3
description: Bundling input detection and output validation into a single guardrail layer outside the app — wrapper (sidecar), declarative YAML policy, and a fail-escalation order (defense and build perspective)
tags: [AI-security, LLM, guardrails, hands-on]
---

import YouTube from '@site/src/components/YouTube';

# Building a Guardrail Layer (Hands-on)

This page is also available as a video.

<YouTube id="1QUrpM0VYSo" title="Bundle Scattered Security Logic Into One Layer — Building an AI Guardrail Layer | AI Essentials (Hands-on) #3" />

In episode 1 we detected prompt injection in the input, and in episode 2 we validated the output. But when that defensive code is scattered across the app, a **path that skips it will inevitably appear**. This is a defense-and-build write-up on bundling that detection and validation into a **single guardrail layer**. (Build and operation, not offensive execution.)

Related: [① Prompt Injection Detection Rules](./prompt-injection-detection-rules.md), [② Output Validation Pipeline](./output-validation-pipeline.md), and Prompt Injection (LLM01) / Improper Output Handling (LLM05) in [OWASP LLM Top 10](../../security/ai-security-assessment/08-owasp-llm-top10.md).

## What a guardrail is — an independent control layer outside the app

A guardrail is an independent control layer that sits **outside** the model and the app logic. It **enforces policy** before input goes into the model and before output goes to the user.

- Scatter it across app code and a path that skips it will appear.
- Gather it into one layer and it is **enforced consistently** and is easy to **audit**.
- The policy stays the same even as the app changes; all traffic passes the same gate; logs collect in one place.

## Three kinds of guard

| Guard | When | What it does | What it absorbs |
| --- | --- | --- | --- |
| Input guard | Before the model (request) | Injection detection · PII masking · topic restriction | Episode 1's detection |
| Output guard | Before the user (response) | Format · policy · relevance checks | Episode 2's validation |
| Action guard | Before tool / action execution | Allow only the permitted scope | (deeper in ep. 6–7) |

## Design — a wrapper (sidecar) around the model

The key is to build a **wrapper (sidecar)** around the model and have the app call the model only through that wrapper. The wrapper has three parts.

- **pre-hook**: the input guard chain — detection · masking · restriction, run in order.
- **post-hook**: the output guard chain — validation · sanitization · relevance checks.
- **on-fail**: when a guard fails, decide whether to block, fix, regenerate, or escalate to a human.

## Keep guards small

Rather than one big block, split guards so each carries **a single responsibility**, then compose them in a chain and turn them on/off as needed.

- **Topic/policy guard**: reject questions/answers outside the allowed scope
- **PII guard**: detect PII and mask it or block exfiltration
- **Format guard**: enforce output structure
- **Jailbreak guard**: score role-bypass attempts
- **Relevance guard**: filter out irrelevant or hallucinated responses
- **Rate guard**: cap per-user call volume and cost

## Separating declarative policy from the wrapper

Define guards as **declarative policy (YAML)** and let the wrapper run the chain. Because it is configuration, not code, you can change policy and reflect/track it without modifying the wrapper.

- Input chain e.g.: injection detection → review on failure; PII masking → mask and continue; topic restriction → block when outside the allowlist.
- Output chain e.g.: schema check failure → regenerate; PII exfiltration → block; relevance score below threshold → fall back.
- The point: **the on-fail action differs per guard**.

Separating **policy from execution** this way lets the security team change policy while the dev team maintains the wrapper. Roles split cleanly.

## Fail-escalation order

Treating every failure as a block is safe but makes the app unusable. Go **step by step, matched to risk**.

1. Sensitive info / minor violation → **mask or fix and continue**
2. Format / relevance failure → **regenerate once** more strictly
3. Still failing → **fall back** to a safe default response
4. High-risk / repeated violation → **block** and **escalate to a human queue**

## Measurement — effectiveness and cost together

Don't look only at how much a guard **blocks**. Look also at how much it **interferes** — an over-strict guard hurts usability.

- Block rate, the **false-positive rate** (blocking legitimate requests), the **latency** the guard chain adds, and the **completion rate** of legitimate requests.
- Operations: force a single path so every model call goes through the wrapper, version-control the guard policy, dashboard blocks/false-positives/latency, and run a new guard in **observe mode** first before promoting it to block mode.

## Limits

- A **pattern-based** guard leaves room for evasion.
- The longer the chain, the slower it gets; the more policies, the more complex the management.
- Above all, **a guardrail is external control** — it does not replace the model's own safety or authorization controls; the two must be used together.

---

In short: gather detection and validation into a guardrail outside the app and enforce it consistently; call the model only through a wrapper fronted by pre/post guards; split declarative policy from execution to separate roles; and block step by step — mask → regenerate → fall back → block — matched to risk. The next step is to implement a RAG permission boundary that cuts the search scope by the user's permissions.
