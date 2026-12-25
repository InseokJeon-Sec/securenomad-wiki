---
title: 02. Designing Resilient Architectures (Domain 2)
sidebar_label: 02. Resilient Design
sidebar_position: 3
description: SAA-C03 Domain 2 — scalability/loose coupling and high availability/fault tolerance explained for direct exam use
---

import YouTube from '@site/src/components/YouTube';

# Domain 2 — Designing Resilient Architectures (26%)

:::tip When an unfamiliar service or term appears
Each service, model, or acronym gets a short parenthetical on first use. For the full list and one-line meanings, see the **[one-line glossary](./07-glossary.md)**.
:::

The second-heaviest domain. There are two core questions: **"How do I make it auto-tolerate load going up and down?" (scalability/loose coupling)** and **"How do I keep the service running when a part dies?" (high availability/fault tolerance)**. Rather than memorizing service names, it tests choosing the configuration that fits the **requirements (RTO/RPO, sync/async, stateful or not)**.

:::note How this page is organized
It covers **2.1 scalable and loosely coupled design → 2.2 high-availability and fault-tolerant design**, then self-checks with **32 practice questions (with explanations)**. The goal is to cover Domain 2 in this one document.
:::

---

## 2.1 Scalable and loosely coupled architecture

<YouTube id="9fi0I-yQbGU" title="Decoupling (loose coupling) — SQS, SNS, EventBridge and fan-out | AWS Certification Explained #10 (SAA-C03)" />

### Why "loose coupling"

When components call each other directly (tight coupling), one slowing down or dying collapses everything together. Put a **queue, topic, or event bus** in between (loose coupling) and one side can back up while the other processes at its own pace. The exam steers you to connect a messaging service to requirements like "decouple components" or "absorb traffic spikes."

### The three messaging services — how they differ

| Service | Model | When to use | Key traits |
|---|---|---|---|
| **SQS** | Queue (1:1, pull) | Buffer work for async processing; decouple producer/consumer speed | Consumer polls, deletes after processing. Auto-scaling buffer |
| **SNS** | Pub/sub (1:N, push) | **Fan out** one event to many subscribers | Push. Subscribers = SQS, Lambda, HTTP, email |
| **EventBridge** | Event bus (rule-based routing) | **Filter by content** and route SaaS/AWS service events | Schemas, rules, scheduler. Strong for service integration |

- **SQS standard vs FIFO**: standard has **near-unlimited throughput, at-least-once delivery (duplicates possible), no ordering guarantee**. FIFO has **ordering and exactly-once** but limited throughput (raise via batching). "Ordering/de-duplication matters" → FIFO.
- **SNS + SQS fan-out**: subscribe several SQS queues to one SNS topic so one event is buffered and processed by multiple pipelines independently. A classic pattern.
- **DLQ (Dead Letter Queue)**: collects messages that failed processing a set number of times, preventing loss.
- **Visibility timeout**: when one consumer takes a message, it's hidden from others for that duration. If it's shorter than the processing time, duplicate processing occurs.

### Orchestration — Step Functions

When you must bundle multiple steps with **order, branching, retries, and parallelism**, use **Step Functions** (a state machine). Instead of wiring Lambdas together in code, you manage the workflow declaratively. "Long-running, includes human approval, complex branching" → Step Functions.

### Compute coupling — serverless and containers

| Choice | When |
|---|---|
| **Lambda** | Event-driven, short runs (max 15 min), no server management, per-request billing |
| **ECS on Fargate** | Run containers without managing servers (EC2) |
| **ECS on EC2** | When you want to control instances directly/optimize cost |
| **EKS** | When you need the Kubernetes standard/multi-cloud compatibility |

Gist: **"remove server management"** → Fargate/Lambda. **"K8s ecosystem"** → EKS.

### Load balancers — distinguish the three (frequent)

| LB | Layer | Routing basis | When to use |
|---|---|---|---|
| **ALB** | L7 (HTTP/S) | Path/host/header-based | Web/microservices, containers |
| **NLB** | L4 (TCP/UDP) | IP/port, ultra-high performance, static IP | Extreme performance, TCP, static IP needed |
| **GWLB** | L3 | Routes traffic to security appliances | Firewall/IDS and other virtual-appliance chains |

- **Target group**: the set of targets the LB sends traffic to (EC2/IP/Lambda). Health checks attach here.
- **Sticky sessions**: pin the same client to the same target. A stopgap for apps that keep state on the server, but the real fix is **externalizing state** (below).

### Auto Scaling

- **Target tracking**: set a metric target like "keep CPU at 50%" and the instance count adjusts automatically. The most common recommended method.
- **Step/scheduled scaling**: by threshold steps, or scaling up ahead of a predictable time (e.g., a daily 9 AM spike).
- Spanning an LB + Auto Scaling Group across **multiple AZs** gives scalability and availability at once.

### Externalize state — the premise of horizontal scaling

To add and remove instances freely, servers must be **stateless**. If sessions/files live on the server disk, they vanish when that server dies. So separate state outward.

- Sessions → **ElastiCache (Redis)** (managed in-memory cache) or DynamoDB
- Shared files → **EFS** (mount by multiple EC2 at once) / static assets → **S3**
- Uploads/work queues → **SQS**

---

## 2.2 Highly available and fault-tolerant architecture

<YouTube id="3u8IGNrMRok" title="High-availability design — Multi-AZ, ELB, Auto Scaling, DB HA | AWS Certification Explained #9 (SAA-C03)" />

### Terms first: availability vs durability vs resilience

- **Availability**: can you use it now (is downtime short)?
- **Durability**: does stored data avoid loss (S3's 11 9's)?
- **Fault tolerance**: does the service continue when a part fails?

### Multi-AZ vs multi-region

| | Multi-AZ | Multi-region |
|---|---|---|
| Failure guarded | One data-center (AZ) failure | Whole-region failure, geographic distribution |
| Latency | Low (same region) | Cross-region latency |
| Complexity/cost | Moderate | High |
| Typical use | Most HA needs | Disaster recovery, global low-latency, regulation |

Principle: **build HA with Multi-AZ by default, and step up to multi-region when region failure/global needs are explicit.**

### Database availability — the distinction is an exam point

- **RDS Multi-AZ**: a **synchronously replicated standby** in another AZ. Automatic failover on failure. **For availability, not for performance scaling** (you can't even read from the standby, except Aurora).
- **RDS Read Replica**: **asynchronous replication**. For **read load distribution (scaling)**. Can be placed in another region for DR and promoted, but it's not automatic failover.
- **Aurora**: storage replicated 6 ways across 3 AZs. Uses replicas as both **failover targets and read scaling**. **Global Database** = cross-region low-latency replication/DR.
- **DynamoDB**: by default replicated across 3 AZs within a region (managed HA). **Global Tables** = multi-region **active-active** replication.

In one line: **Multi-AZ = availability (sync, standby), Read Replica = read scaling (async).** Swapping them is wrong.

### Route 53 — routing policies and health checks

Decide where to send traffic at the DNS level.

| Policy | Use |
|---|---|
| **Simple** | One fixed record |
| **Failover** | Switch to secondary when the primary fails its health check (active-passive DR) |
| **Latency** | To the fastest region for the user |
| **Weighted** | Distribute by ratio (canary/A-B) |
| **Geolocation** | By the user's location (regulation/language) |
| **Geoproximity** | Location + bias to shift traffic |
| **Multivalue** | Return multiple IPs + health checks (simple load distribution) |

Pair a **health check** with Failover/Multivalue so it doesn't send to dead targets.

### Storage resilience — durability/availability and storage choice

<YouTube id="OMf3WIs6FUQ" title="Storage resilience — durability/availability, S3 classes, block/file/object | AWS Certification Explained #13 (SAA-C03)" />

- **Durability vs availability**: durability = don't lose data, availability = accessible now. All S3 classes share **11 nines (99.999999999%)** durability; the difference is the **number of AZs (availability)**.
- **Only One Zone-IA is single-AZ**: cheap, but data is lost if that AZ is lost → only for **non-critical, re-creatable** data.
- **S3 features**: versioning (overwrite/delete protection, delete markers) / replication **CRR** (cross-region, DR, low latency) · **SRR** (same-region, log aggregation, compliance; versioning required).
- **Block/file/object choice**: **EBS** (block, single-AZ, cross-AZ recovery via snapshots) · **EFS** (file, multi-AZ shared NFS; the One Zone option is single-AZ) · **FSx** (Windows SMB, Lustre HPC) · **S3** (object, unlimited). **Shared by multiple servers = EFS/FSx, not EBS.**

### Backup and recovery

<YouTube id="0R6U6IMLGvw" title="Backup and recovery — PITR, snapshots, AWS Backup, S3 versioning, cross-region replication | AWS Certification Explained #11 (SAA-C03)" />

- **AWS Backup**: central **backup policies** (schedule, retention, cross-region copy) for EBS, RDS, DynamoDB, EFS, etc., in one place.
- **Snapshots**: point-in-time backups of EBS/RDS. Stored in S3, incremental.

### Disaster recovery (DR) strategies — choose by RTO/RPO

<YouTube id="xF8bOi5PF0M" title="Disaster recovery (DR) strategies — RTO/RPO, four strategies, Route 53 failover | AWS Certification Explained #12 (SAA-C03)" />
- **RTO (Recovery Time Objective)**: how fast must it recover.
- **RPO (Recovery Point Objective)**: how much data loss is tolerable.

| Strategy | Cost | RTO/RPO | Concept |
|---|---|---|---|
| **Backup & Restore** | Lowest | Long (hours) | Keep backups only; build recovery on failure |
| **Pilot Light** | Low | Medium | Keep only the core (DB, etc.) on, rest off; scale up on failure |
| **Warm Standby** | Medium | Short | Run a scaled-down full copy always; scale up on failure |
| **Multi-Site (Active-Active)** | Highest | Near 0 | Both regions run simultaneously |

Principle: **the tighter the RTO/RPO, the further right (costlier, faster) the strategy.** If only cost matters, Backup & Restore.

### Resilience design check — at a glance

- Remove single points of failure (SPOF): Multi-AZ, ASG behind an LB, Multi-AZ DB
- Async/buffering: absorb spikes with SQS, retries, DLQ
- Externalize state: ElastiCache, EFS, S3, DynamoDB
- Auto recovery: ASG health-check replacement, Route 53 Failover
- Data protection: versioning/replication/AWS Backup, DR matched to RTO/RPO

---

## Practice questions (Domain 2)

<YouTube id="LCnjUym0rJ0" title="Resilience wrap-up in 10 questions — Domain 2 scenario practice | AWS Certification Explained #14 (SAA-C03)" />

Just like the real exam, practice choosing "requirement → fitting configuration." Decide your own answer first, then expand the explanation to check.

**Q1.** In an order-processing system, a speed mismatch between producer (web) and consumer (worker) loses requests during spikes. The best buffer?

<details>
<summary>Answer & explanation</summary>

Put an **SQS queue** in between. The web only enqueues, and the worker pulls at its own pace, so the queue absorbs the spike. The classic decoupling of producer/consumer speed.
</details>

**Q2.** One "payment complete" event must simultaneously trigger **email, inventory decrement, and analytics ingestion**. Each task must buffer independently.

<details>
<summary>Answer & explanation</summary>

**SNS fan-out + an SQS subscription per task.** Subscribe multiple SQS queues to the SNS topic so one event spreads to multiple pipelines, each buffering independently.
</details>

**Q3.** Financial transaction messages must be **ordered** and **not processed twice**. Which queue?

<details>
<summary>Answer & explanation</summary>

**SQS FIFO queue.** Provides ordering + exactly-once processing. The standard queue has high throughput but no ordering and can duplicate.
</details>

**Q4.** A multi-step workflow payment → shipping instruction → notification needs **retries, branching, and human approval**.

<details>
<summary>Answer & explanation</summary>

**Step Functions.** A state machine manages order/branching/retries/waits (including human approval) declaratively. More robust than wiring Lambdas in code.
</details>

**Q5.** Traffic must go to different container services by HTTP path (`/api`, `/img`).

<details>
<summary>Answer & explanation</summary>

**ALB (Application Load Balancer).** Routes by path/host/header at L7, suited to containers/microservices.
</details>

**Q6.** A game backend needing ultra-high-performance TCP and a **static (fixed) IP**.

<details>
<summary>Answer & explanation</summary>

**NLB (Network Load Balancer).** Ultra-high performance/low latency at L4, with a static IP per AZ. No HTTP routing.
</details>

**Q7.** You want to auto-adjust EC2 count to keep the web tier's CPU at an average of 50%.

<details>
<summary>Answer & explanation</summary>

Set "average CPU 50%" as the target with an **Auto Scaling target-tracking policy**. It scales up/down to the metric target.
</details>

**Q8.** Traffic spikes predictably at 9 AM daily. To provision capacity just before the spike?

<details>
<summary>Answer & explanation</summary>

**Scheduled scaling.** Add instances ahead of time, time-based. Reactive (target-tracking) alone can lag at the start of the spike.
</details>

**Q9.** You want to scale EC2 freely with Auto Scaling, but user sessions are stored only on specific servers, so logins drop when that server terminates.

<details>
<summary>Answer & explanation</summary>

**Externalize the session** — store it in **ElastiCache (Redis)** or DynamoDB to make servers stateless. Sticky sessions are a stopgap; the real fix for horizontal scaling is externalizing state.
</details>

**Q10.** Multiple EC2 instances must **read and write the same file system at once**.

<details>
<summary>Answer & explanation</summary>

**EFS.** Managed NFS mounted by multiple instances across AZs. EBS is block storage attached to one instance by default, so it's unsuitable.
</details>

**Q11.** You want to raise an RDS database's **availability** so it fails over automatically on an AZ failure.

<details>
<summary>Answer & explanation</summary>

**RDS Multi-AZ.** Keeps a synchronously replicated standby in another AZ and fails over automatically. For availability — not for splitting read load onto the standby.
</details>

**Q12.** Read-heavy traffic bottlenecks DB read performance. Writes are fine.

<details>
<summary>Answer & explanation</summary>

Add a **Read Replica** to distribute reads. Asynchronous replication for read scaling. (Don't confuse with Multi-AZ — that's for availability.)
</details>

**Q13.** You need a key-value store where **writes are also low-latency per region** for global users.

<details>
<summary>Answer & explanation</summary>

**DynamoDB Global Tables (multi-region active-active).** Read and write in each region with automatic cross-region replication.
</details>

**Q14.** You want both **cross-region disaster recovery** and region-local reads for a relational DB.

<details>
<summary>Answer & explanation</summary>

**Aurora Global Database.** Write in the primary region, low-latency replicate to a secondary, and promote on region failure. Region-local reads too.
</details>

**Q15.** If the primary site dies, you want to auto-switch to the standby site at the DNS level.

<details>
<summary>Answer & explanation</summary>

**Route 53 Failover routing + health checks.** When the primary fails its health check, hand over to the secondary (active-passive).
</details>

**Q16.** You want to send users to the endpoint in the **lowest-latency region**.

<details>
<summary>Answer & explanation</summary>

**Route 53 Latency routing.** Sends users to the region with the fastest response. (Geolocation routing uses "location"; latency routing uses "speed.")
</details>

**Q17.** You want to send only **10%** of traffic to a new version to validate (canary).

<details>
<summary>Answer & explanation</summary>

**Route 53 Weighted routing.** Assign ratios to records to split 10:90.
</details>

**Q18.** Regulation requires users in a specific country to connect only to in-country endpoints.

<details>
<summary>Answer & explanation</summary>

**Route 53 Geolocation routing.** Designates the target endpoint by the user's location.
</details>

**Q19.** S3 objects must be restorable to a previous state even if accidentally overwritten or deleted.

<details>
<summary>Answer & explanation</summary>

**Enable Versioning.** Previous versions are preserved and deletion creates a delete marker, so you can recover. (Frequently tested with replication/Object Lock.)
</details>

**Q20.** For DR, you want to automatically replicate S3 data to **another region**.

<details>
<summary>Answer & explanation</summary>

**Cross-Region Replication (CRR).** Enable versioning first, then configure it. Same-region is SRR (log aggregation/compliance).
</details>

**Q21.** You want to schedule, retain, and cross-region-copy backups of EBS/RDS/DynamoDB/EFS **from one place by policy**.

<details>
<summary>Answer & explanation</summary>

**AWS Backup.** Centrally manages backups of multiple services by policy.
</details>

**Q22.** The DR strategy for a non-critical system with a very tight budget where recovery can take hours?

<details>
<summary>Answer & explanation</summary>

**Backup & Restore.** Cheapest, with long RTO/RPO. Normally keep only backups and rebuild the environment on failure.
</details>

**Q23.** You strongly need RTO/RPO within minutes but can't spend as much as Active-Active.

<details>
<summary>Answer & explanation</summary>

**Warm Standby.** Run a scaled-down full environment always and scale up on failure. Faster than Pilot Light, cheaper than Multi-Site.
</details>

**Q24.** The strategy of keeping only the core DB replicated/running in the secondary region with the rest off, then powering up on failure?

<details>
<summary>Answer & explanation</summary>

**Pilot Light.** Keep only the minimal core (mostly the data layer) on, and scale up the rest on failure.
</details>

**Q25.** A queue is clogged by repeatedly failing messages. To isolate without loss?

<details>
<summary>Answer & explanation</summary>

**DLQ (Dead Letter Queue).** Send messages that fail more than a set number of times to a separate queue, isolating them without blocking the normal flow.
</details>

**Q26.** In SQS, another consumer duplicates a message a consumer is processing. The cause?

<details>
<summary>Answer & explanation</summary>

**The visibility timeout is shorter than actual processing time.** The in-flight message reappears and another consumer takes it. Set the timeout longer than processing time.
</details>

**Q27.** You run container workloads but **don't want to manage servers (EC2)**.

<details>
<summary>Answer & explanation</summary>

**ECS/EKS on Fargate.** Serverless container execution; AWS manages instance patching/scaling.
</details>

**Q28.** You need to receive traffic, inspect it through a **third-party firewall appliance**, then pass it on.

<details>
<summary>Answer & explanation</summary>

**Gateway Load Balancer (GWLB).** Transparently inserts/chains traffic through virtual security appliances.
</details>

**Q29.** A web server in a single AZ goes fully down on that AZ's failure. To raise availability with minimal change?

<details>
<summary>Answer & explanation</summary>

**An Auto Scaling Group spanning multiple AZs + a load balancer.** If one AZ dies, instances in another carry the service, and dead instances are auto-replaced.
</details>

**Q30.** DynamoDB is already highly available within a region without extra config. Why?

<details>
<summary>Answer & explanation</summary>

Because **DynamoDB, as a managed service, replicates data across 3 AZs within a region by default.** For multi-region, enable Global Tables.
</details>

**Q31.** You placed a read replica cross-region. When the primary DB's whole region fails, what can you do?

<details>
<summary>Answer & explanation</summary>

**Promote the read replica in the other region to a standalone DB** to accept writes. Note that async replication may cause some data loss (RPO).
</details>

**Q32.** "Availability" and "durability" are easy to confuse. When S3 is said to be 11 9's, what does that mean?

<details>
<summary>Answer & explanation</summary>

**Durability** — the probability that a stored object won't be lost. A different axis from whether it's accessible now (availability). The exam sets traps that swap the two.
</details>
