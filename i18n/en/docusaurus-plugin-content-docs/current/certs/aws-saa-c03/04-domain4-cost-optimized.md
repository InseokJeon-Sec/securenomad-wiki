---
title: 04. Designing Cost-Optimized Architectures (Domain 4)
sidebar_label: 04. Cost Design
sidebar_position: 5
description: SAA-C03 Domain 4 — cost optimization across storage, compute, DB, and network, plus cost visibility, explained for direct exam use
---

import YouTube from '@site/src/components/YouTube';

# Domain 4 — Designing Cost-Optimized Architectures (20%)

:::tip When an unfamiliar service or term appears
Each service, model, or acronym gets a short parenthetical on first use. For the full list and one-line meanings, see the **[one-line glossary](./07-glossary.md)**.
:::

The core question is **"How do I spend less while keeping performance and availability?"** The exam asks you to pick the choice that meets "the same requirement, cheaper" or "make cost visible/controlled." Most are about choosing the **right pricing model, storage class, or transfer path**.

:::note How this page is organized
It covers **4.1 storage → 4.2 compute → 4.3 databases → 4.4 network → 4.5 cost visibility/governance**, then self-checks with **30 practice questions (with explanations)**. The goal is to cover Domain 4 in this one document.
:::

---

## 4.1 Cost-optimized storage

<YouTube id="v1SSwtZXvsQ" title="Stored it cheap but the bill went up? — S3 cost optimization and storage classes | AWS Certification Explained #21 (SAA-C03)" />

### S3 storage classes — choose by access frequency

| Class | Access frequency | Traits |
|---|---|---|
| **S3 Standard** | Frequent | Default, no retrieval cost |
| **Standard-IA** | Occasional | Cheap storage, **retrieval charge**, 30-day minimum |
| **One Zone-IA** | Occasional, re-creatable | Cheaper (single AZ), lower availability |
| **Glacier Instant Retrieval** | ~quarterly, instant access | Archive + millisecond retrieval |
| **Glacier Flexible Retrieval** | Rarely | Minutes-to-hours restore, very cheap |
| **Glacier Deep Archive** | 1–2×/year | Lowest cost, hours to restore |

- **Intelligent-Tiering**: when the access pattern is **uncertain**. Auto-moves tiers by access frequency (small monitoring fee). "Unknown/variable pattern" → Intelligent-Tiering.
- **Lifecycle rules**: automate "after N days to IA, later to Glacier, finally expire-delete."

### EBS/snapshot cost

- Reduce unused/oversized volumes via **right-sizing** or switching to gp3 (gp3 is usually cheaper than gp2).
- Snapshots are incremental but add up → clean old snapshots with a retention policy (Data Lifecycle Manager).

### Data transfer cost (storage view)

- Transfer **within the same region/AZ** is usually cheap/free; **cross-region and internet outbound** are charged.
- Concentrating the architecture in the same AZ/region cuts transfer cost (but balance with availability).

---

## 4.2 Cost-optimized compute — the pricing model is key

<YouTube id="8X-37CADJI4" title="Where and how much to cut compute cost — purchase options, Spot, right-sizing | AWS Certification Explained #22 (SAA-C03)" />

| Model | Discount | Commitment | Fits |
|---|---|---|---|
| **On-Demand** | None | None | Short-term, unpredictable, testing |
| **Savings Plans** | Large (~72%) | 1/3-year **hourly spend ($/h)** commitment | Steady use, flexible (applies even if instance type changes) |
| **Reserved Instances (RI)** | Large (~72%) | 1/3-year **specific-instance** commitment | Steady, fixed configuration |
| **Spot** | Up to 90% | None (can be interrupted) | Fault-tolerant, batch, stateless |
| **Dedicated Host/Instance** | — | — | When licensing/regulation requires physical isolation |

- **Savings Plans vs RI**: both give big discounts, but Savings Plans is more **flexible** (applies across type/region changes). Recommended for most. For a fixed configuration, RI.
- **Baseline on commitments (SP/RI), variable on On-Demand, interruptible work on Spot** — mixing is the norm.
- **Auto Scaling + right-sizing**: only as much as needed. Correct oversized instances with Compute Optimizer.
- **Serverless (Lambda)/Fargate**: no idle cost, so cheap for intermittent/event workloads. But for steady high load, reserved EC2 can be cheaper.

---

## 4.3 Cost-optimized databases

<YouTube id="nJMZeJq8300" title="DB costs that leak when left always-on — RDS, Aurora, DynamoDB cost optimization | AWS Certification Explained #23 (SAA-C03)" />

- **Aurora Serverless / RDS**: for intermittent load, cut idle cost with Serverless. For steady load, reserved (RI) DB instances.
- **DynamoDB capacity mode**: predictable steady load → **provisioned (+ autoscaling)** is cheaper than on-demand. Intermittent/unpredictable → on-demand.
- **Read replicas/caching**: absorbing reads with ElastiCache/DAX can be cheaper than moving to a bigger DB instance.
- **DB right-sizing**: adjust over-provisioned instances/storage.
- **Storage auto-scaling**: don't over-provision upfront; grow as needed.

---

## 4.4 Cost-optimized network

<YouTube id="lEjnn83MIHs" title="Hidden data-transfer costs leak like this — network cost optimization | AWS Certification Explained #24 (SAA-C03)" />

- **NAT gateway vs VPC endpoint**: for **S3/DynamoDB** access from a private subnet, a **gateway endpoint (free)** removes NAT data-processing cost. NAT charges hourly + data processing.
- **CloudFront caching**: responding at the edge reduces **requests/transfer to the origin** (cuts S3/ALB data-out).
- **Data-transfer design**: reduce internet outbound and cross-region transfer, and communicate within the same region/AZ where possible.
- **Direct Connect vs VPN cost**: DX has a line cost, but for **large, sustained transfer** its per-unit rate is lower than internet outbound, so total cost can flip. For small/intermittent, VPN is cheaper.

---

## 4.5 Cost visibility & governance

<YouTube id="d5fratqPyCQ" title="Finish cost in 10 questions + cost-management tools wrap-up (SAA-C03 finale) | AWS Certification Explained #25 (SAA-C03)" />

> The series-finale episode that organizes cost-management tools into 'see / block / reduce' and checks all of Domain 4 with 10 questions.

| Tool | Use |
|---|---|
| **Cost Explorer** | Visualize/analyze cost & usage trends, forecast |
| **AWS Budgets** | Set budgets + **alert** on overrun/forecast overrun (and actions) |
| **Cost and Usage Report (CUR)** | The most detailed source data (billing line items) |
| **Trusted Advisor** | Checks and recommendations for cost/security/performance/fault tolerance (idle-resource detection, etc.) |
| **Compute Optimizer** | Resource right-sizing recommendations |

- **Tagging strategy**: attach cost-allocation tags (department/project/environment) to resources to break down and allocate **who spends how much**.
- **Organizations consolidated billing**: bundle multiple accounts for **volume discounts and RI/SP sharing**.
- The flow: **make visible (Cost Explorer/CUR) → control (Budgets alerts) → optimize (apply Compute Optimizer/Trusted Advisor recs) → allocate (tagging).**

---

## Practice questions (Domain 4)

Just like the real exam, practice choosing "requirement → most cost-effective configuration." Decide your own answer first, then expand the explanation.

**Q1.** Regulatory retention data rarely queried, where restore within hours is fine. The lowest-cost class?

<details>
<summary>Answer & explanation</summary>

**S3 Glacier Deep Archive.** The lowest-cost archive class, premised on 1–2×/year access and hours-long restore.
</details>

**Q2.** To automatically optimize cost for objects with unpredictable, erratic access patterns?

<details>
<summary>Answer & explanation</summary>

**S3 Intelligent-Tiering.** Auto-moves tiers by access frequency, matching cost without manual management when the pattern is uncertain.
</details>

**Q3.** You want to save mainly on storage for data accessed occasionally but needing fast retrieval when accessed.

<details>
<summary>Answer & explanation</summary>

**S3 Standard-IA.** Cheap storage and instant retrieval, but charged on retrieval with a 30-day minimum.
</details>

**Q4.** You want to automate moving logs to IA after 30 days, Glacier after 90, and delete after a year.

<details>
<summary>Answer & explanation</summary>

**S3 Lifecycle rules.** Automatically move tiers and expire-delete based on days since creation.
</details>

**Q5.** Store re-creatable temporary data in S3 as cheaply as possible, single-AZ availability acceptable.

<details>
<summary>Answer & explanation</summary>

**S3 One Zone-IA.** Cheaper than Standard-IA because it's single-AZ. Suited to data that can be regenerated if lost.
</details>

**Q6.** You want to greatly cut EC2 cost for a workload running steadily for 3 years, but also want flexibility to change instance type.

<details>
<summary>Answer & explanation</summary>

**Savings Plans.** Commit hourly spend for a big discount, applied even across instance-type/region changes. For a fixed configuration, RI.
</details>

**Q7.** You want the lowest cost for a large distributed batch job that can be interrupted.

<details>
<summary>Answer & explanation</summary>

**Spot instances.** Up to 90% off. Interruptible, so suited to fault-tolerant/restartable jobs.
</details>

**Q8.** To use for an unpredictable, short-lived test workload without commitment?

<details>
<summary>Answer & explanation</summary>

**On-Demand.** Pay as you go without commitment/prepayment. Fits short-term, irregular workloads.
</details>

**Q9.** You want to eliminate compute idle cost for event-processing logic that runs only intermittently.

<details>
<summary>Answer & explanation</summary>

**Lambda (serverless).** Billed only when running, so no idle cost. Cost-effective for intermittent/event-driven work.
</details>

**Q10.** You're certain you'll run a fixed instance family/region for 1 year and want the maximum discount.

<details>
<summary>Answer & explanation</summary>

**Reserved Instances (RI).** A specific-instance commitment for a big discount. If you need type-change flexibility, Savings Plans.
</details>

**Q11.** A private-subnet EC2 accesses S3 and NAT-gateway data-processing cost is high.

<details>
<summary>Answer & explanation</summary>

**S3 gateway VPC endpoint (free).** Bypasses NAT and removes data-processing cost. (S3/DynamoDB only.)
</details>

**Q12.** You want to reduce data-outbound cost for S3 static content going worldwide.

<details>
<summary>Answer & explanation</summary>

**CloudFront caching.** Responds at the edge, reducing requests/transfer to the origin (S3), lowering data-out cost.
</details>

**Q13.** You want to set a budget and be alerted when you exceed it or are forecast to.

<details>
<summary>Answer & explanation</summary>

**AWS Budgets.** Provides threshold/forecast-based alerts (and automatic actions).
</details>

**Q14.** You want to visualize the last 6 months' cost trend by service and forecast next month.

<details>
<summary>Answer & explanation</summary>

**Cost Explorer.** Visualizes cost/usage trends and forecasts.
</details>

**Q15.** You want to analyze billing at the most detailed line-item level.

<details>
<summary>Answer & explanation</summary>

**Cost and Usage Report (CUR).** The most granular billing source data (analyze with Athena, etc.).
</details>

**Q16.** You want recommendations on savings opportunities like idle resources/underused instances.

<details>
<summary>Answer & explanation</summary>

**Trusted Advisor.** Recommends on cost (idle resources), security, performance, fault tolerance, and limits.
</details>

**Q17.** You want to break down and allocate cost by who spends how much per department/project.

<details>
<summary>Answer & explanation</summary>

**Cost-allocation tags (tagging strategy).** Tag resources and break down cost by tag in Cost Explorer/CUR.
</details>

**Q18.** You want to bundle multiple AWS accounts' costs for volume discounts and RI/SP sharing.

<details>
<summary>Answer & explanation</summary>

**Organizations consolidated billing.** Bundling accounts gains volume tiers and shared reservation discounts.
</details>

**Q19.** You want to lower cost for a DynamoDB table with steady, predictable load.

<details>
<summary>Answer & explanation</summary>

**Provisioned capacity mode (+ autoscaling).** Cheaper than on-demand for steady load. For intermittent/unpredictable, on-demand.
</details>

**Q20.** You want to reduce idle cost for a relational DB with intermittent load.

<details>
<summary>Answer & explanation</summary>

**Aurora Serverless v2.** Auto-adjusts capacity to load, reducing idle cost.
</details>

**Q21.** To handle read load more cheaply than moving to a bigger DB instance?

<details>
<summary>Answer & explanation</summary>

**Caching (ElastiCache/DAX) or read replicas.** Absorb repeated reads to avoid the cost of an instance upgrade.
</details>

**Q22.** You want to lower gp2 volume cost without hurting performance.

<details>
<summary>Answer & explanation</summary>

**Switch to gp3.** Generally cheaper than gp2 while letting you set performance independently.
</details>

**Q23.** Old EBS snapshots pile up and raise cost. To auto-clean?

<details>
<summary>Answer & explanation</summary>

Automate snapshot creation/retention/deletion policies with **Data Lifecycle Manager**.
</details>

**Q24.** You continuously transfer large data on-prem↔AWS and internet-outbound cost is high.

<details>
<summary>Answer & explanation</summary>

**Direct Connect.** It has a line cost, but for large, sustained transfer the per-unit data rate is lower, so total cost can be favorable. For small/intermittent, VPN.
</details>

**Q25.** You want to shrink over-provisioned EC2 based on actual usage.

<details>
<summary>Answer & explanation</summary>

Apply **Compute Optimizer**'s right-sizing recommendations.
</details>

**Q26.** The general principle to reduce cross-region data-transfer cost?

<details>
<summary>Answer & explanation</summary>

**Keep communicating resources in the same region/AZ.** Cross-region and internet-outbound transfer are charged; within the same AZ is cheap/near-free (balance with availability).
</details>

**Q27.** The correct order for cost control?

<details>
<summary>Answer & explanation</summary>

**Visualize (Cost Explorer/CUR) → control (Budgets alerts) → optimize (Compute Optimizer/Trusted Advisor) → allocate (tagging).** First make it visible, set limits, apply recommendations, then distribute accountability.
</details>

**Q28.** You split baseline load onto reserved, variable peaks onto on-demand, batch onto Spot. The benefit?

<details>
<summary>Answer & explanation</summary>

**Mix the cheapest model per workload nature** to minimize total cost. Commitments discount the baseline, on-demand gives flexibility, Spot cuts batch cost.
</details>

**Q29.** Storage must be very cheap, but instant retrieval is needed about once a quarter.

<details>
<summary>Answer & explanation</summary>

**S3 Glacier Instant Retrieval.** Archive-level storage cost with millisecond instant retrieval.
</details>

**Q30.** You need physically isolated servers for licensing or regulation. Which option?

<details>
<summary>Answer & explanation</summary>

**Dedicated Host/Instance.** Provides dedicated physical hardware to meet licensing (BYOL)/regulatory isolation. Generally higher cost.
</details>
