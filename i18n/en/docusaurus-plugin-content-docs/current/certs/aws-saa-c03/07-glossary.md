---
title: 07. One-line Glossary of Services & Terms
sidebar_label: 07. Glossary
sidebar_position: 8
description: A quick-reference glossary summarizing, in one line each, the AWS services, features, and acronyms that appear in SAA-C03
---

# SAA-C03 one-line glossary of services & terms

When an unfamiliar service/acronym appears while reading, check it here **in one line**. Centered on "what it does + when to use it." Useful for review and a last pass before the exam. (In the main text, each item gets a short parenthetical **on first use** in each document.)

:::note How to read
Service-selection questions ultimately connect **"this requirement → which service."** Each item's "when" is that trigger. For similar services, the **distinction point** is noted too.
:::

## Compute

| Service/term | One-line description |
|---|---|
| **EC2** | Virtual server (instance). Basic compute where you run your own OS/software |
| **Instance families (T·M·C·R·I·P…)** | EC2 types by purpose. T = burstable/low-cost, M = general, C = CPU, R/X = memory, I = storage, P/G = GPU |
| **Auto Scaling (ASG)** | A group that auto-grows/shrinks EC2 count by load |
| **Lambda** | Run code on events without server management (max 15 min). Pay per use (serverless) |
| **ECS** | Container orchestration (AWS's own way) |
| **EKS** | Managed Kubernetes (when you need the K8s standard) |
| **Fargate** | Serverless container engine to run ECS/EKS without managing servers (EC2) |
| **Elastic Beanstalk** | Deployment service that auto-configures EC2/ELB/ASG when you upload code |
| **Placement Group** | EC2 placement mode — Cluster (packed/low-latency), Spread (distributed/independent failure), Partition (large distributed) |

## Load balancing

| Service/term | One-line description |
|---|---|
| **ELB** | Elastic Load Balancing. Umbrella term for load balancers distributing traffic to targets |
| **ALB** | L7 (HTTP) load balancer. Path/host-based routing (web/containers) |
| **NLB** | L4 (TCP/UDP) load balancer. Ultra-high performance, static IP |
| **GWLB** | Gateway LB. Routes traffic through security appliances like firewalls |
| **Target Group** | The set of targets (EC2/IP/Lambda) the LB sends traffic to; where health checks attach |

## Storage

| Service/term | One-line description |
|---|---|
| **S3** | Object storage. Unlimited-scale storage accessed over HTTP (static files, backups, data lakes) |
| **S3 storage classes** | Pricing by access frequency — Standard / Standard-IA / One Zone-IA / Glacier family |
| **S3 Glacier / Deep Archive** | Ultra-cheap archive for rarely-used data (restore takes time) |
| **Intelligent-Tiering** | Auto-moves classes to optimize cost even when you don't know the access pattern |
| **Lifecycle** | Rules automating "after N days to IA, later to Glacier, eventually delete" |
| **Versioning** | Preserve previous versions against overwrite/deletion |
| **Replication (CRR/SRR)** | S3 auto-replication — CRR = cross-region (DR), SRR = same-region (log aggregation) |
| **EBS** | Block disk attached to EC2. gp3 (general), io2 (high-performance), st1/sc1 (HDD) |
| **Instance Store** | Ultra-fast ephemeral disk physically attached to EC2 (lost on stop/terminate) |
| **EFS** | Managed shared file system (NFS) mounted by multiple Linux EC2 at once |
| **FSx** | Managed file systems — Windows (SMB), Lustre (HPC high-performance) |
| **Storage Gateway** | Extend AWS storage to on-prem (File/Volume/Tape) |
| **DataSync** | Repeated bulk data transfer/sync on-prem↔AWS |
| **Transfer Family** | Upload files to S3/EFS via SFTP/FTPS |
| **Snowball / Snow Family** | Offline migration of large data impractical over the network, via a physical device |

## Databases

| Service/term | One-line description |
|---|---|
| **RDS** | Managed relational DB (MySQL, PostgreSQL, etc.) |
| **Multi-AZ** | A synchronously replicated standby in another AZ for automatic failover (for availability) |
| **Read Replica** | An asynchronous replica to distribute read load (for scaling) |
| **Aurora** | AWS cloud-native relational DB (higher performance/availability than RDS). Serverless/Global options |
| **DynamoDB** | Managed NoSQL (key-value). Single-digit ms latency. Global Tables = multi-region active-active |
| **DAX** | In-memory cache in front of DynamoDB (reads in microseconds) |
| **ElastiCache** | Managed in-memory cache — Redis (advanced/persistent), Memcached (simple) |
| **Redshift** | Large-scale analytics (OLAP) data warehouse (not for transactions) |
| **OLTP / OLAP** | OLTP = real-time transaction processing (RDS, DynamoDB), OLAP = large-scale aggregation analysis (Redshift) |

## Networking

| Service/term | One-line description |
|---|---|
| **VPC** | Your private virtual network |
| **Subnet** | A compartment of a VPC — public (direct internet) / private (no direct) |
| **IGW (Internet Gateway)** | Connects a VPC to the internet |
| **NAT Gateway** | Lets a private subnet reach the internet outbound only |
| **Security Group (SG)** | Per-instance firewall. Stateful, Allow only |
| **Network ACL (NACL)** | Per-subnet firewall. Stateless, both Allow and Deny |
| **VPC endpoint** | Access AWS services without the internet — gateway (S3/DynamoDB, free) / interface (PrivateLink, paid) |
| **PrivateLink** | Access a service via a private IP (the basis of interface endpoints) |
| **VPC Peering** | Connect two VPCs 1:1 |
| **Transit Gateway (TGW)** | Bundle many VPCs/on-prem as a hub |
| **Route 53** | Managed DNS. Routing policies (failover/latency/weighted/geolocation) + health checks |
| **CloudFront** | CDN. Caches at the edge to deliver fast worldwide and reduce origin load |
| **Global Accelerator** | Accelerates non-caching TCP/UDP traffic with static anycast IPs |
| **Direct Connect (DX)** | Dedicated physical line on-prem↔AWS (consistent low latency/high bandwidth) |
| **Site-to-Site VPN** | Encrypted tunnel over the internet (connect fast/cheap) |

## Security · identity (IAM)

| Service/term | One-line description |
|---|---|
| **IAM** | Auth/authz system defining who (Principal) can do what (Action) to which (Resource) |
| **Role** | A permission bundle not bound to an identity; borrows temporary credentials (EC2, cross-account) |
| **Policy** | JSON describing permissions (Effect, Action, Resource, Condition) |
| **SCP** | A guardrail in Organizations that caps account/OU permissions (not a grant) |
| **Permission Boundary** | Limits the maximum permission an identity can have |
| **STS** | Issues time-limited temporary credentials (AssumeRole) |
| **Organizations** | Bundle multiple AWS accounts for central management/consolidated billing |
| **IAM Identity Center** | Formerly AWS SSO. Single sign-on across accounts for corporate employees |
| **Cognito** | App-user login (user pool) / temporary AWS credentials (identity pool) |
| **KMS** | Managed encryption-key service (envelope encryption). Key policy, CloudTrail audit |
| **CloudHSM** | Dedicated hardware HSM. Customer fully controls keys (FIPS 140-2 L3) |
| **ACM** | Free issuance/auto-renewal of TLS certs (for ALB/CloudFront, can't install directly on EC2) |
| **Secrets Manager** | Secret storage + automatic rotation (DB passwords, etc.) |
| **Parameter Store (SSM)** | Store config values/secrets (standard tier free, no auto-rotation by default) |
| **WAF** | L7 web-attack filter (SQLi, XSS) |
| **Shield** | DDoS protection (Standard free / Advanced paid) |
| **GuardDuty** | Log-based threat/anomaly detection (no agent) |
| **Inspector** | Vulnerability (CVE) checks for EC2/container images |
| **Macie** | Detect/classify sensitive data (PII) in S3 |
| **Security Hub** | Consolidate results from multiple security services into one dashboard |
| **CloudTrail** | Records all account API calls (who/when/what) |
| **AWS Config** | Records resource config/changes + continuously evaluates compliance |
| **VPC Flow Logs** | Records network traffic metadata |
| **Block Public Access (BPA)** | Blocks S3 public exposure at the source, per account/bucket |
| **Presigned URL** | A temporary URL granting time-limited access to a private object |
| **S3 Access Points** | Separate per-app access points/policies on a shared bucket |
| **AWS RAM** | Share subnets, Transit Gateway, etc. across accounts |
| **Session Manager (SSM)** | Connect to/command EC2 without an SSH port (bastion replacement) |
| **MFA** | Multi-factor authentication. Enforceable via the `aws:MultiFactorAuthPresent` condition |

## Messaging · integration

| Service/term | One-line description |
|---|---|
| **SQS** | Message queue. A buffer that decouples producer/consumer speed (pull). Standard/FIFO |
| **SNS** | Pub/sub. Pushes one event to many subscribers (fan-out) |
| **EventBridge** | Event bus. Routes between services by content-based rules |
| **Step Functions** | A workflow (state machine) bundling steps with order/branching/retries |
| **DLQ (Dead Letter Queue)** | A separate queue isolating repeatedly-failing messages |
| **Visibility Timeout** | Setting for how long a consumer-taken message stays hidden from others |
| **API Gateway** | API front door (auth, throttling, cache). REST/HTTP/WebSocket |
| **AppSync** | Managed GraphQL API |
| **Amazon MQ** | Managed ActiveMQ/RabbitMQ (for migrating existing broker protocols) |

## Operations · governance · cost

| Service/term | One-line description |
|---|---|
| **CloudWatch** | Monitoring of metrics/logs/alarms |
| **CloudFormation** | IaC. Declare resources as code (templates) and deploy repeatably |
| **AWS Backup** | Manage backups of multiple services by central policy |
| **DR strategies** | Backup&Restore→Pilot Light→Warm Standby→Multi-Site (further right = faster and costlier) |
| **RTO / RPO** | RTO = how fast to recover, RPO = tolerable data-loss window |
| **On-Demand / RI / Savings Plans / Spot** | Pricing models — immediate / specific commitment / flexible commitment / discounted-interruptible |
| **Compute Optimizer** | Right-sizing recommendations from usage metrics |
| **Cost Explorer** | Visualize/forecast cost trends |
| **AWS Budgets** | Set budgets + overrun alerts |
| **Cost and Usage Report (CUR)** | The most detailed billing source data |
| **Trusted Advisor** | Checks/recommendations for cost/security/performance/fault tolerance |
| **AWS Artifact** | Download AWS's compliance reports (ISO, SOC, PCI) |
| **Consolidated Billing** | Bundle accounts for volume discounts/reservation sharing |

## Migration

| Service/term | One-line description |
|---|---|
| **DMS** | DB migration (homogeneous/heterogeneous, continuous replication) |
| **SCT** | Heterogeneous DB schema-conversion tool (with DMS) |
| **Application Migration Service (MGN)** | Lift-and-shift servers wholesale to EC2 |

## Other acronyms

| Acronym | Meaning |
|---|---|
| **AZ** | Availability Zone. An isolated data-center cluster within a region |
| **SPOF** | Single Point of Failure |
| **IaC** | Infrastructure as Code |
| **IOPS** | Input/output operations per second (disk performance metric) |
| **CDN** | Content Delivery Network. Edge-caching delivery network |
| **HSM** | Hardware Security Module. Dedicated hardware for crypto keys |
| **TLS / SSL** | In-transit encryption protocol |
| **ETL** | Extract-Transform-Load. Data extraction/transformation/loading |
