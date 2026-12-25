---
title: 05. Supplement — Frequently-Tested Peripheral Services
sidebar_label: 05. Supplement
sidebar_position: 6
description: Services lightly covered in the four core domain documents but that often slip into the exam, organized around "what and when"
---

# Supplement — Frequently-Tested 'Peripheral' Services

:::tip When an unfamiliar service or term appears
Each service, model, or acronym gets a short parenthetical on first use. For the full list and one-line meanings, see the **[one-line glossary](./07-glossary.md)**.
:::

The four core domain documents are built around **high-frequency services**. This document gathers services that carry less weight but **slip in as a question or two** on the real exam. No need to memorize deeply — just grasp **"what the service does and when (for what requirement) to choose it"** and **where it diverges from similar services**.

:::note How to use
Each table's "when to choose" is the exam's answer trigger. Focus on the **distinction point** among grouped similar services. Check yourself with **18 practice questions** at the end.
:::

---

## 1. Compute/deployment (beyond EC2/Lambda)

| Service | What | When to choose |
|---|---|---|
| **Elastic Beanstalk** | Upload code and it auto-provisions EC2/ELB/ASG | "Deploy a web app fast with no infra management," standard platforms (Java, Node, etc.) |
| **AWS Batch** | Schedule/run large batch jobs (queue + compute) | "Manage thousands of batch jobs, managed," pairs well with Spot |
| **App Runner** | Turn a container/source into a fully managed web service | "Containerized web app in the simplest way," ALB/scale automatic |
| **Lightsail** | A simple fixed-monthly-fee VPS | "A simple site with small, predictable cost" |

Distinction: **Beanstalk = orchestration (resources visible)**, **App Runner/Fargate = no servers visible**, **Lightsail = simple/flat-rate**.

## 2. Application integration/API

| Service | What | When to choose |
|---|---|---|
| **API Gateway (REST/HTTP/WebSocket)** | API front door (auth, throttling, cache) | REST = rich features, HTTP = low latency/low cost, WebSocket = bidirectional real-time |
| **AppSync** | Managed **GraphQL** API | "Clients fetch only the fields they need," real-time subscription/offline sync |
| **Amazon MQ** | Managed **ActiveMQ/RabbitMQ** (AMQP, MQTT, STOMP) | "Migrate an existing message-broker protocol as-is" |
| **AppFlow** | No-code SaaS↔AWS data integration | "Exchange data with Salesforce, Slack, etc." |

Distinction: **building new → SQS/SNS/EventBridge**, **migrating an existing standard protocol → Amazon MQ**. If GraphQL is stated, **AppSync**.

## 3. Data/analytics

| Service | What | When to choose |
|---|---|---|
| **Managed Service for Apache Flink** (formerly Kinesis Data Analytics) | **Real-time stream analysis with SQL/Flink** | "Real-time aggregation/anomaly detection on an incoming stream" |
| **OpenSearch** | Search, log analytics, observability | "Full-text log search/dashboards," ELK alternative |
| **QuickSight** | Managed BI dashboards/visualization | "Reports/dashboards for non-developers" |
| **Lake Formation** | Build a data lake, centrally manage permissions | "Fine-grained access control on an S3 data lake" |
| **Glue DataBrew** | No-code data preparation | "Data cleansing/profiling without code" |

Flow connection: ingest **Firehose** → store **S3** → catalog **Glue** → query **Athena** → visualize **QuickSight**.

## 4. Storage/migration in depth

| Service/feature | What | When to choose |
|---|---|---|
| **S3 Object Lock** | Preserve objects as unchangeable/undeletable (WORM) | "Immutable retention for compliance (audit/legal hold)" |
| **S3 Access Points** | Per-purpose access points/policies on a bucket | "Separate access by app/team on a large shared bucket" |
| **Storage Gateway (File/Volume/Tape)** | Extend AWS storage to on-prem | File = NFS/SMB, Volume = iSCSI block, Tape = virtual tape backup |
| **DataSync vs Transfer Family** | Bulk repeated transfer vs SFTP/FTPS receiving | Sync/migration = DataSync, external SFTP upload = Transfer Family |
| **Snow Family** | Offline large-scale migration | TB~PB data impractical over the network |

## 5. Migration (DB/server)

| Service | What | When to choose |
|---|---|---|
| **DMS** | DB migration (homogeneous/heterogeneous) | "On-prem DB → RDS/Aurora," continuous replication with minimal downtime |
| **SCT (Schema Conversion Tool)** | Heterogeneous schema conversion | "When engines differ, like Oracle→PostgreSQL," with DMS |
| **Application Migration Service (MGN)** | Lift-and-shift servers to EC2 as-is | "Move VMs/physical servers wholesale to AWS" |

Distinction: **data only/heterogeneous continuous replication = DMS (+SCT)**, **whole server = MGN**.

## 6. Networking in depth

| Service/feature | What | When to choose |
|---|---|---|
| **PrivateLink / interface endpoint** | Access services via a **private IP** (no internet) | "Private access to AWS/third-party services from a VPC" (S3/DynamoDB use a gateway endpoint = free) |
| **VPC Peering vs Transit Gateway** | 1:1 VPC connection vs hub many-to-many | Few = Peering, many/including on-prem = TGW |
| **Direct Connect Gateway** | Connect VPCs in multiple regions via one DX | "Connect multiple regions over one DX" |
| **Route 53 Resolver** | DNS queries between on-prem↔VPC | "Hybrid DNS resolution" |

## 7. Operations/governance (Systems Manager family)

| Service/feature | What | When to choose |
|---|---|---|
| **SSM Parameter Store** | Store config values/secrets (hierarchy, versions) | "Keep settings/secrets out of code" (advanced rotation is Secrets Manager) |
| **SSM Session Manager** | Shell access without a bastion/keys | "Connect to EC2 without opening SSH, with audit" |
| **SSM Patch Manager / Automation** | Patch/operations automation | "Patch large fleets/repeat tasks" |
| **CloudFormation** | Declare resources as IaC and deploy repeatably | "Reproduce/version environments as code" |
| **AWS Config** | Record config changes, evaluate compliance | "Continuously audit whether config follows rules" |
| **CloudTrail vs CloudWatch** | API-call records vs metrics/logs/alarms | Who called what = CloudTrail, performance/logs/alarms = CloudWatch |

## 8. Other frequently-appearing points

- **DynamoDB Streams**: stream table changes as events to trigger Lambda (change propagation/aggregation).
- **Lambda@Edge / CloudFront Functions**: transform requests/responses at the edge (redirects, headers, A-B). Light transforms = CloudFront Functions, heavy logic = Lambda@Edge.
- **ECR**: container image registry (a set with ECS/EKS).
- **EventBridge Scheduler / Pipes**: cron-like triggers, source→target connection (removes polling code).
- **Cognito**: user pool (app login)/identity pool (temporary AWS credentials). The "mobile/web user authentication" trigger.

---

## Practice questions (Supplement)

Decide your own answer first, then expand the explanation to check.

**Q1.** A developer wants to just upload Java web-app code and have EC2/ELB/ASG auto-configured without building infra.

<details>
<summary>Answer & explanation</summary>

**Elastic Beanstalk.** Upload code to the platform and resources are auto-provisioned. To turn a container into a web service most simply, App Runner.
</details>

**Q2.** You want to move an app using RabbitMQ (AMQP) on-prem to AWS with minimal code change.

<details>
<summary>Answer & explanation</summary>

**Amazon MQ.** Supports existing standard broker protocols (AMQP, etc.) as-is. For decoupling designed anew, SQS/SNS fit.
</details>

**Q3.** You need an API where clients select only the fields they need and also subscribe in real time.

<details>
<summary>Answer & explanation</summary>

**AppSync (GraphQL).** Provides field selection, real-time subscription, and offline sync.
</details>

**Q4.** You want to do real-time aggregation/anomaly detection with SQL on an incoming IoT stream.

<details>
<summary>Answer & explanation</summary>

**Managed Service for Apache Flink (formerly Kinesis Data Analytics).** Applies real-time SQL/Flink analysis to streams.
</details>

**Q5.** You want to schedule/run thousands of independent batch computations, managed, saving cost with Spot.

<details>
<summary>Answer & explanation</summary>

**AWS Batch.** Manages large batches with a job queue + compute environment and pairs well with Spot.
</details>

**Q6.** Regulation requires stored objects to be **unchangeable/undeletable** during a retention period.

<details>
<summary>Answer & explanation</summary>

**S3 Object Lock (WORM).** Blocks change/deletion for a set period. Legal Hold is also possible.
</details>

**Q7.** You want to migrate on-prem Oracle DB to PostgreSQL (Aurora), **changing the engine**, with minimal downtime.

<details>
<summary>Answer & explanation</summary>

**DMS + SCT.** Convert the schema with SCT and replicate continuously with DMS for minimal-downtime migration.
</details>

**Q8.** You want to move dozens of VMs wholesale to EC2 without application changes.

<details>
<summary>Answer & explanation</summary>

**Application Migration Service (MGN).** Lift-and-shift servers to EC2.
</details>

**Q9.** You want to access a third-party SaaS endpoint from a VPC **privately, without the internet**.

<details>
<summary>Answer & explanation</summary>

**PrivateLink (interface endpoint).** Access the service via a private IP. (S3/DynamoDB use the free gateway endpoint.)
</details>

**Q10.** As VPCs grow, 1:1 peering connections explode and become hard to manage.

<details>
<summary>Answer & explanation</summary>

**Transit Gateway.** Bundle many VPCs/on-prem as a hub to simplify connectivity.
</details>

**Q11.** You want shell access to EC2 without opening the SSH port, with audit logs.

<details>
<summary>Answer & explanation</summary>

**SSM Session Manager.** Connects without a bastion/keys and records sessions.
</details>

**Q12.** You must track "who called which API when." CloudTrail or CloudWatch?

<details>
<summary>Answer & explanation</summary>

**CloudTrail.** For API-call (action) records. Metrics/logs/alarms are CloudWatch.
</details>

**Q13.** You want to continuously evaluate/record whether resource configuration follows internal rules (e.g., "all EBS encrypted").

<details>
<summary>Answer & explanation</summary>

**AWS Config.** Records config changes and continuously evaluates rule compliance.
</details>

**Q14.** You want to receive DynamoDB table changes as events and post-process with Lambda.

<details>
<summary>Answer & explanation</summary>

**DynamoDB Streams → Lambda.** Streams table changes to trigger it.
</details>

**Q15.** You want to provide data-driven dashboards/reports to a non-developer team.

<details>
<summary>Answer & explanation</summary>

**QuickSight.** A managed BI dashboard/visualization tool.
</details>

**Q16.** You want to store config values and a few secrets outside code. Automatic rotation isn't strictly required.

<details>
<summary>Answer & explanation</summary>

**SSM Parameter Store.** Stores config/secrets with hierarchy/versions. If auto-rotation is needed, Secrets Manager.
</details>

**Q17.** You want to declare the whole environment (network/servers/DB) as code for reproducible, versioned deployment.

<details>
<summary>Answer & explanation</summary>

**CloudFormation (IaC).** Declare resources as templates and deploy repeatably.
</details>

**Q18.** You want only **light header manipulation/redirects** at the edge for CloudFront requests.

<details>
<summary>Answer & explanation</summary>

**CloudFront Functions.** Suited to ultra-light edge transforms. For heavy logic/external calls, Lambda@Edge.
</details>
