---
title: MITRE ATLAS — the AI threat map from the attacker's side (Deep Dive)
sidebar_label: MITRE ATLAS (attacker's view)
sidebar_position: 20
description: Where OWASP maps what to block, MITRE ATLAS maps how attackers move. Its relationship to ATT&CK, the ATLAS tactic flow and AI-specific tactics, breaking an attack into tactic stages to cut it, the four families of adversarial ML techniques, and how to use it alongside OWASP — all from a defensive view.
tags: [AI, MITRE, ATLAS, ATTACK, adversarial-ML, threat-detection, security, deep-dive]
---

import YouTube from '@site/src/components/YouTube';

# MITRE ATLAS — the AI threat map from the attacker's side (Deep Dive)

This page is also available as a video.

<YouTube id="PEreIlNmZqY" title="공격자 시선으로 보는 AI 보안 — MITRE ATLAS 완전정복 (보안 관점) | AI 바로 알기 심화 #18" />

> Where OWASP LLM Top 10 [①](/en/ai/deep-dive/owasp-llm-top10-llm01-05) and [②](/en/ai/deep-dive/owasp-llm-top10-llm06-10) mapped **what to block**, here we switch to the attacker's side: **how** an attack on an AI system unfolds, mapped with the industry-standard **MITRE ATLAS**.

## What ATLAS is — ATT&CK for AI

If OWASP is a threat list, ATLAS is a **knowledge base of attacker behavior organized into tactics and techniques** — in short, **ATT&CK for AI**.

Where MITRE ATT&CK catalogs the tactics and techniques of traditional IT attacks, ATLAS catalogs those aimed at AI systems. It **follows the ATT&CK structure, with AI-specific tactics — model access and attack staging — added on.**

## The ATLAS tactic flow

Reconnaissance → Resource Development → Initial Access → **ML Model Access** → Execution → Persistence & Privilege → Defense Evasion → Credential Access & Discovery → Collection → **ML Attack Staging** → Exfiltration → Impact.

**ML Model Access** and **ML Attack Staging** (in bold) are the AI-specific tactics; the rest are shared with ATT&CK. In other words, **AI-specific stages are slotted into the skeleton of a traditional attack.**

## The two AI-specific tactics — the golden window for detection

- **ML Model Access** — reaching the model through a public API, open weights, or an inference endpoint. **Access itself is the start of the attack.**
- **ML Attack Staging** — cloning a proxy model or crafting adversarial inputs: the **preparation before the real attack.**

This is the **golden window for detection**. If these two stages are visible, you get a chance to cut the attack before it lands.

## Break an attack into tactic stages

Decompose one attack into tactic stages and "where it could have been cut" becomes visible.

| Stage | Attacker action |
|---|---|
| Reconnaissance | Survey public models and exposed assets |
| Model access | Reach the model via API / open weights |
| Defense evasion | Bypass refusal via jailbreak / distribution shift |
| Attack staging | Build a proxy model and adversarial inputs |
| Impact | Exfiltration, malfunction, cost blowout |

Broken down this way, the defense can place **a detection and blocking point at every stage.**

## Place a cut point at each stage

- **Recon / model access** — reduce exposed assets; add authentication and rate limits; detect mass-query extraction.
- **Defense evasion** — detect bypass patterns and distribution-shift inputs; delay with **honey tokens** and fake-success responses.
- **Attack staging / collection** — correlate repeated and probing queries; watch for sudden shifts in response diversity.
- **Exfiltration / impact** — output validation and DLP, cost/behavior anomaly detection, blocking of irreversible actions.

**Cut just one stage and the chain stops.**

## Four families of adversarial ML techniques

ATLAS groups adversarial ML techniques into four families.

- **Evasion** — manipulate inputs to make the model decide wrong. Jailbreaks and adversarial examples live here.
- **Poisoning** — corrupt the training stage to plant a backdoor or bias. Ties to OWASP **LLM04**.
- **Extraction** — mass queries to clone the model, weights, or data. Ties to **LLM10**.
- **Inference** — infer what was in the training data from outputs (membership or attribute inference).

These four recur as techniques throughout the tactic flow.

## OWASP and ATLAS go together

- **OWASP** = what to block — the threat/vulnerability list and priorities.
- **ATLAS** = how they attack — tactics, techniques, and detection/response.

Used together, you **find the gaps with OWASP and design detection rules and response with ATLAS.**

## Adopting ATLAS in three steps

1. Read real attack flows as tactics using ATLAS's **public case studies**.
2. Map your AI system's **entry points and assets** onto the tactic stages.
3. Plant **logs and detection rules**, plus blocking/delay responses, at each stage.

> A framework is only a map. Without **detection data** in your own environment, you have the map but no road.

## One-line summary

> What with OWASP, how with ATLAS — you only see it when you overlay the two.

ATLAS is ATT&CK for AI, cataloging how attackers go after AI as tactics and techniques. The AI-specific tactics — ML model access and ML attack staging — are the golden window for detection before the real attack. Break an incident into tactic stages and where to cut becomes visible; cut one stage and the chain stops. OWASP owns the what and ATLAS the how, so overlay them — find with the map, build the road with detection data. Next we dissect a real, public AI-attack case with these ATLAS tactics (strictly defensive — structure, detection, and response only; no PoC, payloads, or exploits).
