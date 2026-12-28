---
title: Output Validation Pipeline (Hands-on)
sidebar_label: ② Output Validation Pipeline
sidebar_position: 2
description: Treating LLM output as untrusted input — an output validation and sanitization pipeline with three gates (format, policy, sink-specific) and a fail-closed design (defense and build perspective)
tags: [AI-security, LLM, output-validation, OWASP, hands-on]
---

import YouTube from '@site/src/components/YouTube';

# Output Validation Pipeline (Hands-on)

This page is also available as a video.

<YouTube id="g7pT4tVsBs8" title="Never Trust LLM Output As-Is — Building an Output Validation Pipeline | AI Essentials (Hands-on) #2" />

If input validation handles the "incoming prompt," this page handles the opposite side — **the output the model produces**. Many incidents happen exactly where a model's answer is rendered to a page, concatenated into a query, or executed without any scrutiny. This is a **defense-and-build** write-up on placing a validation layer between generation and use. (Detection, validation, and sanitization — not offensive execution.)

Related: the previous episode [① Prompt Injection Detection Rules](./prompt-injection-detection-rules.md), and **Improper Output Handling (LLM05)** in [OWASP LLM Top 10](../../security/ai-security-assessment/08-owasp-llm-top10.md).

## Core principle — output is external input too

> **Model output is external input that crosses a trust boundary.**

Just as we validate user-supplied input by default, model output must be validated and sanitized before it reaches the next stage. A model can produce unexpected content under the influence of attacker-planted instructions or poisoned documents (indirect prompt injection).

The key shift: **the vulnerability lives not in the model, but in the code that uses its output uncritically.** So the place for the defense is between "after generation" and "just before actual use."

## Risk differs by where output flows (per sink)

The same line of output carries different risk depending on **where it is used (the sink)**. Mapping defenses per sink makes them concrete.

| Sink (destination) | Risk | Defense |
| --- | --- | --- |
| Web page rendering | Script injection (XSS) | Context-aware output encoding, render allowed tags only |
| Database query | SQL injection | No string concatenation, parameter binding |
| Shell / code execution | Command injection | No dynamic execution, allowed commands only |
| File path | Path manipulation (traversal) | Normalize path, pin to a base directory |
| Automated action | Unintended execution | Separate output from execution, human approval for irreversible actions |

## Three gates: format → policy → sink-specific sanitization

Place gates between generation and use. Pass output through **format validation → policy validation → sink-specific sanitization**, in order; if any gate fails, the output is not used and goes to the failure policy.

### 1. Format validation

Ask the model to answer in a fixed format (e.g., JSON) and validate the received output against a schema.

- Is the value within a fixed set (enum)?
- Is a number within the allowed range?
- Does a string meet the length and allowed pattern (regex)?

The point is to **block unexpected values at the source** with enums, ranges, and regexes. If it does not match the schema, regenerate or fall back to a safe response — never use it as-is.

### 2. Policy validation

Check that there is no forbidden content and that the output stays within the allowed scope. (Blocking policy-violating output ties into the guardrail layer.)

### 3. Sink-specific sanitization

Apply the encoding/escaping appropriate to the destination **just before use**.

- Web: HTML escape + render allowed tags only
- DB: parameter binding, not string concatenation
- Action: output is only a "proposal"; execution is separated and gated by human approval

Core principle: **sanitize at the point of use, not at generation.** Only the side that knows where the output will be used can choose the correct encoding.

## Failure policy — fail-closed

How you handle failure matters as much as building the checks. The point is a **design that closes safely on failure**. Output that fails validation must not flow through to use.

Order of handling:

1. **Reject and discard** the violating output.
2. **Fall back** to a safe default response.
3. **Regenerate once** with a more constrained prompt.
4. **Escalate** repeated failures or high-risk cases to a responsible person.

The most common and dangerous anti-pattern is **logging a validation failure and letting the raw output through anyway**. Failure must stop the flow.

## Pre-deployment checklist

- Is the **code path unified** so every sink goes through the same sanitization function?
- Is model output treated as a "constraint/proposal," not as "execution"?
- Are undefined formats and values **rejected by default (fail-closed)**?
- Are per-sink tests (risky input and normal input) placed in a **CI regression gate**?
- Metrics: format pass rate, dangerous-output block rate, regression-test count after changes.

## Limits

- **Correct format does not mean correct content** — schema validation does not guarantee semantic accuracy.
- **A single path that skips sanitization is enough to breach** — hence the importance of a unified code path.
- **Gates add latency and cost** — budget for performance.
- **A backed-up approval queue makes humans the bottleneck** — route by risk tier.

---

In short: because model output is external input crossing a trust boundary, pass it through the three gates — format, policy, and sink-specific sanitization — before use, and close safely on failure. The vulnerability lives in the code that uses output uncritically, not in the model. The next step is to bundle this output validation with input detection into a single **guardrail layer**.
