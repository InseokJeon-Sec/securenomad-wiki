---
title: Patch First — How to Read Vulnerability Risk Indicators
sidebar_label: Patch First
sidebar_position: 6
description: How to read the screens and indicators of Patch First (patch.securenomad.kr), the vulnerability-prioritization dashboard. What CVSS, EPSS, KEV, and SSVC each are and which question each answers, distinguishing the site's own grading from official standards.
tags: [security, vulnerability-management, CVSS, EPSS, KEV, SSVC, PatchFirst]
---

# Patch First — How to Read Vulnerability Risk Indicators

**Patch First** ([patch.securenomad.kr](https://patch.securenomad.kr)) is a dashboard that, out of the vulnerabilities (CVEs) pouring in every day, picks out **what to fix first**. This document explains what each indicator on that screen means and how items are grouped. The decision order summarizes in one line — **is it exploited → is it exploitable → how severe**.

:::info Scope of this document
Each indicator's **official definition** follows FIRST/CISA/NVD, while the **site's own criteria** (grade thresholds, etc.) set by Patch First are marked separately as "site criteria." The figures/examples in the text are as of 2026-12-16; the site data refreshes 4 times a day and changes daily. Attack methods and exploit code are not covered (defense/prioritization perspective).
:::

## 1. What the site does

![Patch First dashboard](/img/patch-first/dashboard.jpg)

At the top of the dashboard are six summary numbers. From the left: **confirmed exploited (KEV / SSVC exploitation active) → high exploitability → due within 3 days → newly added to KEV → new CVEs → all CVEs** — the smaller the number (the further left), the more urgent the group.

It covers three scopes:

- **The entire CISA KEV** — the list of vulnerabilities with confirmed exploitation.
- **CVEs published in the last 90 days** — everything new.
- **CVEs covered in the SecureNomad wiki's weekly News** — the ones we briefed.

Data sources are CISA KEV, the CVE Program (including CISA Vulnrichment/SSVC), FIRST EPSS, and NVD, collected automatically 4 times a day.

## 2. The four source indicators

Patch First combines four indicators that answer different questions. What you'd miss by looking at only one, you fill in by overlaying all four.

| Indicator | Nature | Question it answers | Produced by |
|---|---|---|---|
| CVSS | Severity (theory) | How bad is it if breached | CNA/NVD/CISA |
| EPSS | Likelihood (prediction) | What's the chance of exploitation soon | FIRST |
| KEV | Fact (confirmed) | Has it actually been exploited | CISA |
| SSVC | Judgment | How to decide the response | CISA (Vulnrichment) |

### 2-1. CVSS — severity (theory)

**What it is.** CVSS (Common Vulnerability Scoring System) is the industry-standard score, 0.0–10.0, for **how severe a vulnerability is if breached**. FIRST maintains it and most DBs (NVD, etc.) use it. The score is "how severe," not "how likely to be exploited" — that likelihood is answered by EPSS/KEV.

**Reading the vector (v3.1).** The score comes from combining several metrics, e.g. `AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:H/A:H`.

| Symbol | Metric | Meaning of values (e.g.) |
|---|---|---|
| AV | Attack Vector | N network · A adjacent · L local · P physical |
| AC | Attack Complexity | L low · H high |
| PR | Privileges Required | N none · L low · H high |
| UI | User Interaction | N none · R required |
| S | Scope | U unchanged · C changed (spreads to another component) |
| C/I/A | Confidentiality/Integrity/Availability | H high · L low · N none |

The example above is "over the network, low complexity, no privileges or clicks, fully compromising confidentiality, integrity, and availability," so the severity is very high.

**Severity bands (as the site shows).** 9.0+ **Critical**, 7.0+ **High**, 4.0+ **Medium**, 0.1+ **Low**.

**Difference between v3.1 and v4.0.** v4.0 (released November 2023) restructured v3.1 (2019). In brief:

- Metric groups are split into **Base / Threat / Environmental / Supplemental**, and score notation is subdivided into CVSS-B / CVSS-BT / CVSS-BE (clarifying the practice of using only the base score).
- Base gains a new **Attack Requirements (AT)** metric, and **UI** is subdivided into N/Passive/Active.
- v3.1's **Scope (S)** is gone; impact is instead expressed as **vulnerable system (VC/VI/VA)** and **subsequent system (SC/SI/SA)**.
- v3.1's Temporal is renamed **Threat**, dropping some metrics (RL, RC).

**Order for choosing the representative score (site criteria).** When one CVE has several scores, Patch First picks the representative one in order **issuing authority (CNA) → NVD → CISA**. When one source has multiple versions, the order is **v3.1 → v3.0 → v4.0**. The detail screen shows all scores with their sources.

### 2-2. EPSS — likelihood (prediction)

**What it is.** EPSS (Exploit Prediction Scoring System) is a machine-learning model by FIRST that estimates, 0–100%, the **probability a vulnerability will actually be exploited in the next 30 days**. If CVSS is "how severe," EPSS is "how likely to be used." The model updates daily; the current version is v4.

**Probability vs percentile.** The EPSS value comes in two forms.

- **Probability** — the estimated 30-day exploitation probability itself (e.g., 20%).
- **Percentile** — relative position among all CVEs (e.g., 97.6th percentile = higher than about 97.6% of all).

**Why a 20% probability is top 3%.** Most CVEs have probabilities below 1%, clustered at the bottom. So even a 20% probability lands in the top tier (97th–98th percentile). Even if the absolute probability looks low, a high percentile means "far more dangerous than the rest." For triage, the percentile is often more practical.

### 2-3. KEV — fact (confirmed)

**What it is.** KEV (Known Exploited Vulnerabilities) is CISA's list of only **vulnerabilities with confirmed exploitation**. It's fact, not prediction, so it's the strongest signal in Patch First.

**Listing conditions (official).** CISA usually lists when all three hold — ① a CVE ID is assigned, ② there is reliable evidence of actual exploitation, and ③ there is a clear action (patch/mitigation).

**Due date.** The KEV due date is mandated for U.S. federal civilian agencies (FCEB) by **BOD 22-01**. It has no legal force for companies in Korea, so treat it as an **urgency reference** (recent guidance has also demanded shorter deadlines).

**Supplementary markers (KEV-based).**

- **Ransomware** — confirmed used in ransomware attacks.
- **Compromise investigation** — targets requiring not just a patch but investigation of whether a breach already occurred.

### 2-4. SSVC — judgment

**What it is.** SSVC (Stakeholder-Specific Vulnerability Categorization) decides **how to respond** by following a few decision points, rather than ranking by a single score. CISA attaches it to CVEs via the **Vulnrichment** program. Patch First uses three of its items.

| Item | Values | On-screen label |
|---|---|---|
| Exploitation | active / poc / none | Being exploited / public PoC exists / no confirmed exploitation |
| Automatable | yes / no | Attack can be automated / difficult |
| Technical Impact | total / partial | Whole system / partial |

Unlike the scoring method (CVSS), SSVC directly answers "so what do I do now" (CISA's full tree adds Mission Prevalence and Public Well-being to reach a Track/Track*/Attend/Act decision). For reference, CVSS v4.0's Automatable metric is essentially the same concept as SSVC's Automatable.

**Public PoC marker.** When SSVC's Exploitation is `poc`, it's marked "public PoC." **Links and code are not included.**

:::note CVE and CWE are not scores
**CVE** is the unique ID of an individual vulnerability (e.g., CVE-2026-123903); **CWE** is the type of weakness (e.g., CWE-287 improper authentication). Both are for identification/classification, not a risk "score."
:::

**Other supplementary markers.** **EPSS surge** (among those up 2 percentage points or more vs 7 days ago, ordered by magnitude of increase), and **News** (CVEs covered in the wiki's weekly briefing).

## 3. The final grade — how it's decided by combination

![Grading-criteria screen](/img/patch-first/criteria.jpg)

The four indicators are combined and checked **from the top down**, assigning the **first grade that matches**. A grade's condition needs **only one** match (OR).

| Grade | Condition (any one) | Recommended response |
|---|---|---|
| **Immediate** | Listed in KEV / SSVC Exploitation = active | Check exposed assets right away and patch or block |
| **Priority** | EPSS ≥ 50% / poc + Automatable yes + Impact total / poc + CVSS ≥ 9.0 | Don't wait for the regular patch cycle; handle it early |
| **Planned** | CVSS ≥ 7.0 / EPSS ≥ 10% / poc exists | Include in the regular patch cycle |
| **Watch** | None of the above apply | Watch for changes |
| **Insufficient info** | No CVSS or SSVC and none of the above | Check the vendor advisory directly |

:::warning These thresholds are the site's own criteria
The grade thresholds (EPSS 50%/10%, CVSS 9.0/7.0) are **Patch First's own criteria**, not an authorized standard. Their effectiveness has not been validated against historical data. Treat them as a starting point to adjust to your organization's environment.
:::

## 4. Real examples where indicators disagree

![Vulnerabilities-to-check-first list](/img/patch-first/priority-list.jpg)

Cases showing that looking at a single indicator misleads (as of 2026-12-16).

| CVE | Product | CVSS | EPSS (percentile) | KEV | SSVC | Grade |
|---|---|---|---|---|---|---|
| CVE-2026-123903 | VMware vCenter auth bypass | 9.8 | 20.7% (97.6) | Listed · investigate | active/yes/total | Immediate |
| CVE-2026-41709 | VMware ESX insufficient logging | 2.7 | 0.9% (61.3) | Listed | active/no/partial | Immediate |
| CVE-2026-23871 | WhatsApp IP info disclosure | 3.5 | 2.7% (86.4) | Listed | active/no/partial | Immediate |
| CVE-2026-115560 | PHP session serialization | 9.2 (v4.0) | 88.1% (99.8) | None | none/no/total | Priority |
| CVE-2026-132191 | ADTRAN hardcoded key | 9.8 | 0.16% (5.2) | None | none/yes/total | Planned |

How to read them:

- **vCenter** — the classic top priority, high on all four indicators. The detail screen below is this case.
- **ESX / WhatsApp** — low CVSS but **actually exploited**, so "Immediate." Looking at CVSS alone misses them.
- **PHP** — not in KEV and SSVC shows no exploitation, but **EPSS is very high**, so "Priority." A case where indicators disagree.
- **ADTRAN** — CVSS 9.8 but **no sign of exploitation**, so "Planned."

For reference, there are about 4,200 CVEs with CVSS ≥ 9.0 in the last 90 days, but only about 77 of them match any one of KEV / being exploited / EPSS ≥ 10%. **Ranking by severity alone makes 97%+ of them false urgency** — this is why you overlay the four indicators.

## 5. Reading the detail screen

![Vulnerability detail screen](/img/patch-first/detail.jpg)

The detail screen gathers one CVE's four indicators in one place.

- **The red box at top** — the grade and "the basis for this judgment" (which condition it hit), plus the KEV due date.
- **Description** — the Korean translation on top, the English original below (translation is a manual addition).
- **CVSS** — issuing authority (CNA), version, representative score, vector, NVD status.
- **EPSS** — probability and percentile.
- **CISA judgment (SSVC)** — exploitation / automatable / technical impact.
- **Weakness type (CWE) and affected products and versions**.

## 6. Limitations (always remember these too)

- The grade thresholds are the **site's own criteria**, not an authorized standard, and were not validated against historical data.
- It **does not reflect whether the asset is in use, internet exposure, business criticality, or compensating controls.** Real priority must be tuned to your organization's environment.
- **Absence from KEV does not mean it isn't exploited.** It may just not be confirmed/listed yet.
- Items **listed in KEV long ago are also shown as "Immediate"** (not only the newest threats).
- A just-published CVE may have no score yet and come up as **"Insufficient info" or a low grade**.

## 7. Further study

- Reading the CVSS vector field by field, and the v3.1↔v4.0 difference.
- The relationship of EPSS probability and percentile (why 20% is top 3%).
- KEV listing conditions and how due dates are set.
- How SSVC differs from scoring, and the criteria for its three items.
- How to decide when indicators disagree (the PHP case).
- What to add to incorporate organization asset information.

## References

- [FIRST — EPSS](https://www.first.org/epss/) · [FIRST — CVSS](https://www.first.org/cvss/)
- [CISA — Known Exploited Vulnerabilities Catalog](https://www.cisa.gov/known-exploited-vulnerabilities-catalog) · [CISA — SSVC](https://www.cisa.gov/ssvc) · [CISA — Vulnrichment](https://github.com/cisagov/vulnrichment)
- [NVD](https://nvd.nist.gov/)
- Patch First: [patch.securenomad.kr](https://patch.securenomad.kr)
