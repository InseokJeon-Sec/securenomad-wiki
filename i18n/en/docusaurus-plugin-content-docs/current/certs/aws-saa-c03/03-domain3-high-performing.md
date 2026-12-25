---
title: 03. Designing High-Performing Architectures (Domain 3)
sidebar_label: 03. Performance Design
sidebar_position: 4
description: SAA-C03 Domain 3 — performance choices across storage, compute, databases, networking, and data processing, explained for direct exam use
---

import YouTube from '@site/src/components/YouTube';

# Domain 3 — Designing High-Performing Architectures (24%)

:::tip When an unfamiliar service or term appears
Each service, model, or acronym gets a short parenthetical on first use. For the full list and one-line meanings, see the **[one-line glossary](./07-glossary.md)**.
:::

There's one core question: **"For this workload's characteristics, which service/option is fastest and scales best?"** If Domain 2 is "tolerate failure," Domain 3 is "fast and elastic." Almost every question gives you a **workload profile (read/write ratio, latency sensitivity, throughput, access pattern)** and asks you to pick the right option.

:::note How this page is organized
It covers **3.1 storage → 3.2 compute → 3.3 databases → 3.4 networking → 3.5 data ingestion/transformation**, then self-checks with **34 practice questions (with explanations)**. The goal is to cover Domain 3 in this one document.
:::

---

## 3.1 High-performing and scalable storage

<YouTube id="z8OSp6W-vm4" title="High-performance storage — IOPS/throughput/latency, EBS/EFS/FSx/S3 performance and choice | AWS Certification Explained #15 (SAA-C03)" />

### Block vs file vs object — distinguish the nature first

- **Block (EBS, Instance Store)**: a disk attached to one instance. For OS/DB.
- **File (EFS, FSx)**: a file system shared by multiple servers.
- **Object (S3)**: unlimited-scale storage accessed over HTTP. Static assets, backups, data lakes.

### EBS volume types (frequent)

| Type | Nature | When to use |
|---|---|---|
| **gp3** | General-purpose SSD, IOPS/throughput set **independently** of capacity | Default choice. Most workloads |
| **io2 / io2 Block Express** | Provisioned IOPS SSD, highest IOPS/durability | High-performance DB, latency-sensitive |
| **st1** | Throughput-optimized HDD | Big-data/log sequential access |
| **sc1** | Cold HDD | Infrequent access, lowest cost |

- **gp3 vs gp2**: gp3 lets you raise performance separately from capacity, winning on both cost and performance. "More performance from gp2" → gp3.
- **Instance Store**: an ephemeral disk physically attached to the instance. Ultra-fast but **lost on stop/terminate**. For cache/scratch.
- **EBS Multi-Attach**: io1/io2 can attach to multiple instances in the same AZ (needs a cluster file system).

### File storage — EFS vs FSx

| Service | Use |
|---|---|
| **EFS** | Linux NFS, multi-AZ shared, auto-scaling |
| **FSx for Windows** | Windows share (SMB), AD integration |
| **FSx for Lustre** | Ultra-high-performance parallel file system for HPC/ML, S3-integrated |

### S3 performance

- Requests per second scale linearly per prefix — spread keys to raise throughput.
- **S3 Transfer Acceleration**: accelerate long-distance uploads via edge locations.
- **Multipart upload**: upload large files in parallel chunks.
- **S3 Select**: pull only needed rows/columns from an object with SQL to cut transfer.

### Transfer/migration

- **Storage Gateway**: connect on-prem to AWS storage (File/Volume/Tape).
- **DataSync**: automate **repeated bulk transfer** on-prem↔AWS.
- **Transfer Family**: upload to S3/EFS via SFTP/FTPS.
- **Snowball**: data too large to move over the network, via a physical device.

---

## 3.2 High-performing and elastic compute

<YouTube id="tNHxWwn9CLk" title="Elastic compute — vertical/horizontal scaling, EC2 families, Auto Scaling, containers, serverless | AWS Certification Explained #16 (SAA-C03)" />

### Instance families — knowing the letters gets you halfway

- **T**: burstable (usually low, occasional spikes), low cost. **M**: general-purpose balance.
- **C**: compute-optimized (CPU-intensive, batch/HPC/game servers).
- **R / X**: memory-optimized (in-memory DB, large caches).
- **I / D**: storage-optimized (local NVMe, high IOPS).
- **P / G / Inf / Trn**: accelerated computing (GPU, ML inference/training).

Find the requirement's bottleneck (CPU? memory? I/O? GPU?) and pick the family.

### Placement groups

- **Cluster**: packed in the same AZ — low latency, high bandwidth (HPC).
- **Spread**: distributed across hardware — independent failures (a few critical instances).
- **Partition**: distributed by partition — large distributed systems (HDFS, Kafka).

### Elasticity and cost-performance

- **Auto Scaling**: horizontal scaling (instance count). Target tracking is the default recommendation.
- **Spot**: use spare capacity at up to 90% off. Can be interrupted → stateless/batch/fault-tolerant work.
- **Right-sizing**: correct over/under-provisioning via Compute Optimizer recommendations.
- **Serverless (Lambda)/Fargate**: auto-scale without capacity management. Favorable for event-driven/intermittent workloads in both performance and efficiency.

### Vertical vs horizontal

- **Vertical (scale up)**: move to a larger instance type. Has limits and a single point of failure.
- **Horizontal (scale out)**: increase instance count. The cloud default — premised on stateless design.

---

## 3.3 High-performing databases

### Relational — RDS vs Aurora

- **RDS**: managed relational DB (MySQL, PostgreSQL, etc.). Read scaling via **read replicas**.
- **Aurora**: AWS cloud-native relational. Higher throughput than RDS, up to 15 read replicas, auto storage scaling. **Aurora Serverless v2** = capacity auto-adjusts to load.

### DynamoDB — high-performance NoSQL

- Single-digit millisecond latency, horizontal scaling. Key-value/document.
- **Capacity modes**: **on-demand** (unpredictable/intermittent) vs **provisioned** (predictable, can auto-scale).
- **DAX**: an **in-memory cache** in front of DynamoDB for microsecond reads. "Make DynamoDB reads faster" → DAX.
- **GSI/LSI**: secondary indexes to query by a different key.

### Caching — ElastiCache

- **Redis**: advanced data structures, persistence, replication, Pub/Sub. Leaderboards, sessions, complex caches.
- **Memcached**: simple, multithreaded cache. Sharding only, no persistence.
- **Caching strategies**: Lazy Loading (load on demand) vs Write-Through (update on write). Manage freshness with TTL.
- Caching is the first performance card to reduce **repeated-read latency and DB load** at once.

### Analytics/others

- **Redshift**: large-scale **analytics (OLAP)** data warehouse. Not for transactions (OLTP).
- DB selection criteria: relational (RDS/Aurora) · key-value (DynamoDB) · in-memory (ElastiCache) · analytics (Redshift) · graph (Neptune) · time-series (Timestream).

---

## 3.4 High-performing and scalable networking

<YouTube id="kzlbdcIdkXw" title="Scalable networking — CloudFront, Global Accelerator, Route 53, when to use which | AWS Certification Explained #18 (SAA-C03)" />

### CloudFront (CDN)

- Caches content at **edge locations** worldwide to serve near the user → lower latency, lower origin load.
- Both static and dynamic content. Supports S3/ALB/external origins. Protect with WAF/signed URLs.
- "Deliver static/streaming content fast to global users" → CloudFront.

### Global Accelerator

- Connects users to the optimal endpoint via AWS's global network and **static anycast IPs** → improves latency/availability.
- **CloudFront vs GA**: content **caching** → CloudFront; not caching but **accelerating TCP/UDP application traffic, static IPs, fast failover** → Global Accelerator.

### Hybrid connectivity

| Service | Nature |
|---|---|
| **Site-to-Site VPN** | Encrypted tunnel over the internet. Quick to set up; bandwidth/latency depend on the internet |
| **Direct Connect (DX)** | Dedicated physical line. Consistent low latency/high bandwidth, takes time to build |
| **Transit Gateway** | Connect many VPCs/on-prem as a **hub**, simplifying routing |

"Consistent high-performance dedicated connection" → Direct Connect; "fast and cheap right now" → VPN; "too many VPCs, connectivity is complex" → Transit Gateway.

### Other performance networking

- **Enhanced networking (ENA)/Cluster placement group**: ultra-low latency between nodes.
- **Route 53 latency routing**: to the fastest region (links to 2.2).
- **VPC endpoints**: private path to AWS services (latency/security).

---

## 3.5 High-performing data ingestion and transformation

<YouTube id="-xlIsOCblzY" title="Data ingestion and transfer — Kinesis, Snow, DataSync, when to use which | AWS Certification Explained #19 (SAA-C03)" />

### Streaming — Kinesis

- **Kinesis Data Streams**: **directly consume and custom-process** real-time streams (ordering/reprocessing, shard management).
- **Kinesis Data Firehose**: **auto-load** streams **to S3/Redshift/OpenSearch** (managed, buffering/transform).
- "Real-time custom processing" → Data Streams; "just flow to a destination" → Firehose.

### Analytics/ETL

- **Glue**: serverless ETL + data catalog. Schema discovery/transform.
- **Athena**: **direct SQL** on S3 data (serverless, per-query billing). Ideal for data-lake querying.
- **EMR**: managed Hadoop/Spark for large-scale batch/ML.
- **Data lake**: the typical combo is S3-centric + Glue catalog + Athena queries.

### Batch vs stream

- **Batch**: collect and process periodically (EMR/Glue). Latency-tolerant, large volume.
- **Stream**: process as it arrives (Kinesis). Real-time dashboards, anomaly detection.

---

## Practice questions (Domain 3)

<YouTube id="_z7wNWs1qYY" title="Performance domain wrap-up in 10 questions — EFS, io2, DAX, CloudFront, Snowball reviewed | AWS Certification Explained #20 (SAA-C03)" />

Just like the real exam, practice choosing "requirement → fitting configuration." Decide your own answer first, then expand the explanation. Pairing it with the video problem set (10 questions) helps.

**Q1.** A DB on a gp2 volume has enough capacity but insufficient IOPS. To raise only performance cost-effectively?

<details>
<summary>Answer & explanation</summary>

**Switch to gp3.** gp3 sets IOPS/throughput independently of capacity, so you can raise performance without growing capacity, and it's generally cheaper.
</details>

**Q2.** A mission-critical DB volume needing the highest consistent IOPS and durability?

<details>
<summary>Answer & explanation</summary>

**io2 / io2 Block Express.** Provisioned IOPS SSD with top performance and high durability.
</details>

**Q3.** The most cost-effective volume for a big-data workload that sequentially writes/reads logs in bulk?

<details>
<summary>Answer & explanation</summary>

**st1 (throughput-optimized HDD).** Suited to sequential access/high throughput and cheaper than SSD. Unsuitable for random IOPS.
</details>

**Q4.** You want very fast temporary scratch space, and it's fine if it disappears on instance termination.

<details>
<summary>Answer & explanation</summary>

**Instance Store.** An ultra-fast ephemeral disk physically attached to the instance. Data vanishes on stop/terminate.
</details>

**Q5.** Multiple Linux EC2 must mount and read/write shared files simultaneously.

<details>
<summary>Answer & explanation</summary>

**EFS.** Multi-AZ NFS share. (For a Windows SMB share, FSx for Windows.)
</details>

**Q6.** In HPC/ML, you want to access an S3 dataset via an ultra-high-performance parallel file system.

<details>
<summary>Answer & explanation</summary>

**FSx for Lustre.** A high-performance parallel file system integrated with S3.
</details>

**Q7.** You want to deliver static content like videos/images to global users with low latency.

<details>
<summary>Answer & explanation</summary>

**CloudFront.** Caches at edge locations to serve near the user and reduce origin load.
</details>

**Q8.** Not caching, but you want to accelerate TCP-based game-server traffic globally with a static IP and fast failover.

<details>
<summary>Answer & explanation</summary>

**Global Accelerator.** Accelerates non-caching application traffic with anycast static IPs and the AWS backbone. (Content caching → CloudFront.)
</details>

**Q9.** You need a consistent low-latency, high-bandwidth dedicated connection between on-prem and AWS.

<details>
<summary>Answer & explanation</summary>

**Direct Connect.** A dedicated physical line with consistent performance. For instant/cheap, Site-to-Site VPN.
</details>

**Q10.** VPCs have grown to dozens and VPC-to-VPC/on-prem connectivity is complex. To simplify routing?

<details>
<summary>Answer & explanation</summary>

**Transit Gateway.** Acts as a hub to connect/route many VPCs and on-prem from one place.
</details>

**Q11.** You want to lower DynamoDB read latency to microseconds.

<details>
<summary>Answer & explanation</summary>

**DAX (DynamoDB Accelerator).** A DynamoDB-specific in-memory cache that accelerates reads.
</details>

**Q12.** The capacity mode for a DynamoDB table with unpredictable, intermittent traffic?

<details>
<summary>Answer & explanation</summary>

**On-demand capacity mode.** Auto-scales without pre-provisioning and bills by usage. For predictable steady load, provisioned is cheaper.
</details>

**Q13.** Read traffic on a relational DB spikes. Writes are unchanged.

<details>
<summary>Answer & explanation</summary>

**Add read replicas.** Distribute reads. On Aurora, up to 15, and read replicas also serve as failover targets.
</details>

**Q14.** Repeated identical queries and session lookups heavily load the DB. To reduce latency and load together?

<details>
<summary>Answer & explanation</summary>

**ElastiCache caching.** Keep frequently read results in memory to cut both latency and DB load. For complex structures/persistence, Redis.
</details>

**Q15.** You need a leaderboard, Pub/Sub, and a persistent cache. Redis or Memcached?

<details>
<summary>Answer & explanation</summary>

**Redis.** Supports advanced data structures, persistence, replication, Pub/Sub. Memcached is a simple multithreaded cache without these.
</details>

**Q16.** You must run multi-TB analytic queries (aggregation/reporting) fast.

<details>
<summary>Answer & explanation</summary>

**Redshift.** A large-scale analytics (OLAP) warehouse. For transactions (OLTP), RDS/Aurora.
</details>

**Q17.** You want to query logs piled in S3 **directly with SQL**, serverless, paying only for what you scan.

<details>
<summary>Answer & explanation</summary>

**Athena.** A serverless query service that runs SQL directly on S3 data, billed per query.
</details>

**Q18.** You want to **auto-load a real-time stream into S3 without separate processing**, with buffering/transform handled for you.

<details>
<summary>Answer & explanation</summary>

**Kinesis Data Firehose.** Managed loading of streams to S3/Redshift/OpenSearch. For custom real-time processing, Data Streams.
</details>

**Q19.** You must **process an incoming stream in order with custom logic in real time** and reprocess too.

<details>
<summary>Answer & explanation</summary>

**Kinesis Data Streams.** Shard-based ordering, reprocessing, and custom consumption.
</details>

**Q20.** The instance family for CPU-intensive batch computation (rendering/simulation)?

<details>
<summary>Answer & explanation</summary>

**C family (compute-optimized).** Fits workloads where CPU performance is key.
</details>

**Q21.** The instance family to run a large in-memory cache/in-memory DB?

<details>
<summary>Answer & explanation</summary>

**R/X family (memory-optimized).** Suited to workloads with large memory capacity/bandwidth.
</details>

**Q22.** In HPC you want to minimize network latency between nodes.

<details>
<summary>Answer & explanation</summary>

**Cluster placement group.** Packs instances in the same AZ for low latency and high bandwidth.
</details>

**Q23.** You want to spread a few critical instances across different hardware to avoid simultaneous failure.

<details>
<summary>Answer & explanation</summary>

**Spread placement group.** Places each instance on separate hardware for independent failures.
</details>

**Q24.** You want the lowest compute cost for a large batch job that can be interrupted, but you still need performance.

<details>
<summary>Answer & explanation</summary>

**Spot instances.** Use spare capacity at a large discount. Since they can be interrupted, suited to fault-tolerant/restartable jobs.
</details>

**Q25.** You must repeatedly transfer/sync large files from on-prem to AWS every night.

<details>
<summary>Answer & explanation</summary>

**DataSync.** Automates and accelerates repeated bulk transfer/sync. For one-time huge data, Snowball.
</details>

**Q26.** You need to migrate tens of TB to AWS that's too big and slow to move over the network.

<details>
<summary>Answer & explanation</summary>

**Snowball (Snow Family).** Offline migration of large data via a physical device.
</details>

**Q27.** You want to speed up large S3 uploads from users in distant regions.

<details>
<summary>Answer & explanation</summary>

**S3 Transfer Acceleration.** Accelerates long-distance uploads via edge locations.
</details>

**Q28.** You want to fetch only some rows/columns from a large object to cut transfer and processing time.

<details>
<summary>Answer & explanation</summary>

**S3 Select.** Filters inside the object with SQL and returns only the needed part.
</details>

**Q29.** You want a relational workload with wildly fluctuating load to auto-match capacity for both performance and efficiency.

<details>
<summary>Answer & explanation</summary>

**Aurora Serverless v2.** Auto-adjusts capacity to load.
</details>

**Q30.** A cost-effective instance for a small web server with usually low CPU and occasional spikes?

<details>
<summary>Answer & explanation</summary>

**T family (burstable).** Runs low normally and handles momentary spikes with credits.
</details>

**Q31.** You want to correct over/under-provisioned EC2/volumes based on metrics.

<details>
<summary>Answer & explanation</summary>

Use **Compute Optimizer**'s right-sizing recommendations. It suggests appropriate types from actual usage metrics.
</details>

**Q32.** You want to deliver static website assets + a dynamic API fast worldwide from one domain.

<details>
<summary>Answer & explanation</summary>

**CloudFront.** Accelerates both static and dynamic content and can bundle multiple origins like S3/ALB.
</details>

**Q33.** S3 request throughput bottlenecks because it's concentrated on one prefix.

<details>
<summary>Answer & explanation</summary>

**Spread the keys (prefixes).** S3 request throughput scales linearly per prefix, so raise parallelism through key design.
</details>

**Q34.** Why is Redshift unsuitable for OLTP (real-time transactions)?

<details>
<summary>Answer & explanation</summary>

**Redshift is for analytics (OLAP)** and optimized for large aggregations, not frequent small transactions. For OLTP, use RDS/Aurora/DynamoDB.
</details>
