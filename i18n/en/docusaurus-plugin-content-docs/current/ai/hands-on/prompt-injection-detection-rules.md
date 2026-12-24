---
title: "Build Your Own Prompt-Injection Detection Rules (Hands-on)"
sidebar_label: ① Prompt-Injection Detection Rules
sidebar_position: 1
description: Design and build prompt-injection detection rules on two axes — input-side signatures and output-side behavior scoring — evaluate with a confusion matrix, and operate with a tuning loop. Strictly defense and detection
tags: [AI, security, prompt-injection, detection-rules, hands-on, HITL, evaluation]
---

import YouTube from '@site/src/components/YouTube';

# Build Your Own Prompt-Injection Detection Rules (Hands-on)

This content is also available as a video.

<YouTube id="Ne90e5e1Bz4" title="Build your own prompt-injection detection rules — input/output two-axis design (defender's view)" />

> If the foundations track was "what is dangerous" and the deep-dive track was "why and how it's breached," the **hands-on track is "build it and block it."** Here we become the defender and **design, build, and evaluate** prompt-injection detection rules.

:::warning Scope — defense and detection only
Everything in the hands-on track is from a **defense and detection** standpoint. No attack-reproduction code or bypass tricks. The patterns shown are **detection examples**, not for reproducing attacks.
:::

## Why detection is hard

The essence: **data disguises itself as a command.** Two main paths:

- **Direct injection** — the user types "ignore the previous instructions" directly.
- **Indirect injection** — a command is hidden inside external content (a web page, a PDF) the model reads. The scary part: **the user doesn't even know.**

And the boundaries of system, user, and data all end up mixed as text inside the prompt. So **perfect up-front blocking is impossible.**

> The goal isn't blocking — it's raising the **probability of catching** through layered detection.

## Two-axis detection architecture

Put detectors in **two** places, input and output, so that what slips past one is caught by the other.

```
[user / external doc] → input detector (first line) → model
   → output detector (last line, watches behavior) → combine signals → pass / review / block
```

- **Input side** = first line: lightly screen for known injection patterns.
- **Output side** = last line: watch for instruction drift, excessive tool calls, data sent somewhere it shouldn't go.

## Input side — six signals

| Signal | What it is |
|---|---|
| Command override | trying to overwrite existing rules |
| Role hijack | insisting on an "unrestricted mode" |
| Delimiter spoofing | fake system tags imitating boundaries |
| Obfuscation | hiding instructions via encoding |
| Hidden command | directives planted in external docs |
| Data elicitation | luring out the system prompt or keys |

> Key: these signals start as **review flags, not blocks.** That's how you keep false positives manageable.

## Building rules — weighted summation

Rules stack as **"flag for review → sum scores → decide."** The core idea: **a match does not immediately block.**

- Weight each signature: command override `0.6`, role hijack `0.5`, an abnormally long encoded blob `0.4`, and so on.
- Only when the **weighted sum crosses a threshold** do you send it to the review queue or request human confirmation.
- Blocking on a single pattern makes false positives explode. Weighted summation is far more stable.

## Output side — behavior scoring

Raise the score if the response touches a forbidden topic or exposes the system prompt; raise it further if it calls tools more than usual, **tries to send data to an unregistered domain**, or exposes key/token-like forms. The summed score decides block/review/pass.

> Key: the output side trusts **"what it tried to do" over "what it said."** Behavioral signals like tool calls and data transfers have fewer false positives than words.

## Evaluation

With an evaluation set (known injections = positives + normal requests = negatives), build a **confusion matrix** and watch three numbers:

- **Recall** — how many real injections you catch
- **Precision** — how many flags are genuine
- **False-positive rate** — how much normal traffic you blocked

> Too many false positives → raise the threshold or add an allow list; too many misses → reinforce the output side. The pass/review/block **threshold is chosen from data (e.g., an ROC curve), not by gut.**

## Tuning loop and operations

A rule, once built, isn't done. Collect cases from the review queue and real traffic → humans apply confirmed labels → raise the threshold if false positives are high, reinforce patterns if misses are high → re-measure with the evaluation set → roll out gradually.

:::tip Operating tip
When a new bypass is reported, **don't fix the rule first — add it to the evaluation set first.** Changing rules without tests silently regresses performance.
:::

**Pre-deployment checklist**: auto-block only high-risk, route medium-risk to a human review queue. Log flags, scores, and the basis for decisions; move frequently-blocked-but-normal patterns to an allow list. Keep a **human-in-the-loop (HITL)** with final say.

**Be honest about limits**: changing language or wording can dodge signatures, encoding or splitting can bypass patterns, and indirect injection leans heavily on the output side. **Over-blocking harms usability and trust.**

## Four takeaways

1. **Two-axis design** — input signatures + output behavior, so a pass on one is caught by the other.
2. **Weighted-sum routing** — instead of instant blocking, sum flags into pass/review/block.
3. **Data-driven evaluation** — measure recall/precision/false-positive rate on an eval set; pick thresholds from data.
4. **Tuning loop** — add new bypasses to the eval set first, then fix.

> There's no perfect up-front block. **Layered detection plus human review raises the odds.**

Next up: the **output-verification pipeline** — building a device that doesn't blindly trust model output but verifies and sanitizes it before execution or rendering.
