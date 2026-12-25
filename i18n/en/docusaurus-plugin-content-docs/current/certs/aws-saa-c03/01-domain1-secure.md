---
title: 01. Designing Secure Architectures (Domain 1)
sidebar_label: 01. Secure Design
sidebar_position: 2
description: SAA-C03 Domain 1 — IAM access control and network/security services explained for direct exam use (Part 1)
---

import YouTube from '@site/src/components/YouTube';

# Domain 1 — Designing Secure Architectures (30%)

:::tip When an unfamiliar service or term appears
Each service, model, or acronym gets a short parenthetical on first use. For the full list and one-line meanings, see the **[one-line glossary](./07-glossary.md)**.
:::

The heaviest-weighted domain. More than memorization, it tests the ability to connect **"which service/configuration fits this requirement."** So the key is understanding **what problem each service solves** and **how it differs from similar services**.

:::note How this page is organized
It covers **1.1 IAM → 1.2 network/security services → 1.3 data protection (encryption) → 1.4 audit/governance and additional access control**, then self-checks with **35 practice questions (with explanations)**. The goal is to cover Domain 1 in this one document.
:::

---

## 1.1 Designing secure access — IAM

This section (IAM) is also available as a video — AWS Certification Explained #2

<YouTube id="hHbAHHAQLi8" title="AWS IAM essentials and exam traps — AWS Certification Explained (SAA-C03) #2" />

### The problem IAM solves

Every AWS request is judged by "**who (Principal)** can do what (Action) to which resource (Resource)." IAM is the **authentication/authorization system** that answers this question. In the exam, over half of security questions ultimately come down to IAM design.

### Components — when to use what

- **User**: a single person, or a target that truly needs long-term credentials. Can hold a console-login password or a programmatic access key. But **never put access keys in code/AMIs** — a leak compromises the whole account.
- **Group**: a bundle of users. Manage permissions by attaching policies to groups like "developers" or "ops," not to each user. When people change, you just adjust group membership. (You can't nest groups or attach roles to groups.)
- **Role**: a bundle of permissions **not bound** to a specific identity. When needed, you get **temporary credentials** and "borrow" it. Used when a service like EC2/Lambda accesses other resources, or when a user from another account enters your account. You can consider **roles the heart of IAM**.
- **Policy**: a JSON document describing permissions. Key elements are `Effect` (Allow/Deny), `Action` (e.g., s3:GetObject), `Resource` (the target ARN), and `Condition` (conditions: specific IP, MFA, tags, etc.).

### Policy types — distinguish the five

Lots of questions come from here. Each differs in whether it **grants permission or draws a limit**.

| Type | Attached to | Nature |
| --- | --- | --- |
| **Identity-based** | User/group/role | **Grants** "what this identity can do" |
| **Resource-based** | S3 bucket, KMS key, SQS, SNS, etc. | "Who can access this resource." Useful for **cross-account allow** |
| **SCP** (Organizations) | Account/OU | A **permission ceiling (guardrail)** for the whole account. **Grants nothing**, only caps the maximum |
| **Permission Boundary** | User/role | Limits the **maximum permission an identity can have** |
| **Session Policy** | Passed at AssumeRole | Narrows further for the duration of that session |

The key: **SCP and Permission Boundary don't "grant" permissions — they "set a ceiling."** The actual allow comes from identity-based (or resource-based) policies; SCP/Boundary set the ceiling that allow cannot exceed. The final permission is the **intersection** of the two.

> Example: even if you attach AdministratorAccess to a developer, if the account has an SCP "no regions except us-east-1," they can do nothing in other regions.

### Policy evaluation logic (order matters)

When a request arrives, AWS judges it as follows.

1. The default is **implicit deny** — if no policy allows it, it's denied.
2. If any applicable policy has an **explicit Allow**, it becomes an allow candidate.
3. But **a single explicit Deny anywhere denies it** — Deny beats Allow.
4. If an SCP/Permission Boundary/Session Policy exists, a request outside its scope is denied.

> In one line: **explicit Deny > explicit Allow > implicit Deny**. "I clearly granted permission but it doesn't work" is usually due to an upstream SCP or a Deny somewhere.

![Effective-permission intersection — the intersection of identity-based policy, Permission Boundary, SCP, with explicit Deny winning](/img/certs/saa-iam-boundary.svg)

*Figure 1. Final effective permission = identity-based policy ∩ Permission Boundary ∩ SCP. An explicit Deny anywhere beats all of them.*

### Roles and STS — how temporary credentials work

- **STS (Security Token Service)** receives an `AssumeRole` request and issues **time-limited temporary keys** (access key + session token). They become invalid automatically on expiry, safer than long-term keys.
- **EC2 → instance profile**: attach a role to EC2, and the app inside the instance automatically gets that role's temporary credentials **without keys** to access S3, DynamoDB, etc. The answer to "the EC2 app must access S3" is almost always a **role**; an option putting in access keys is wrong.
- **Cross-account access**: create a role in the account to be accessed (B), and add the accessing account (A) as trusted in that role's **Trust Policy**. Then A's user can AssumeRole into B's role.
- **Service role**: a role an AWS service uses on your behalf to operate other resources, like a Lambda execution role.

### Federation — bringing in external identities

This section (federation/multi-account) is also available as a video — AWS Certification Explained #3

<YouTube id="0ubYoS2-oFc" title="Federation and multi-account — Organizations, SSO, Cognito | AWS Certification Explained #3 (SAA-C03)" />

A way to log users in via an existing identity system instead of creating them one by one in IAM. The answer varies by scenario.

- **Corporate employees (internal AD/IdP)** → **SAML 2.0 federation** or **IAM Identity Center** (formerly AWS SSO). One login to access multiple accounts/apps.
- **General users of mobile/web apps (millions)** → **Amazon Cognito**. Accepts social logins like Google/Apple (OIDC/Web Identity) and exchanges them for temporary AWS credentials. The answer to "give app users temporary S3 access" type questions.
- **On-prem AD integration** → **AWS Managed Microsoft AD** or **AD Connector**.

![Cognito user pool and identity pool — exchanging external identity for temporary AWS credentials](/img/certs/saa-cognito.svg)

*Figure 2. The Cognito User Pool handles login/membership (authentication); the Identity Pool exchanges the login result for temporary AWS credentials (authorization).*

### Organizations and SCP

When using multiple AWS accounts, manage them together with **AWS Organizations**. Group accounts into **OUs (organizational units)** and use **SCPs** to apply a ceiling like "accounts in this OU can only do up to X." For example, apply governance centrally such as "the ops OU only in specific regions" or "forbid certain root-user actions across all accounts." Consolidated billing and automatic account creation are also Organizations features.

### Credential-protection best practices

- **Root account**: no daily use. **Enable MFA**, delete access keys, and rarely use it after initial setup.
- **Least privilege**: only as much as needed. Rather than grant broadly then trim, grant narrowly and expand when needed.
- **People via roles/federation**: don't proliferate long-term users/keys; where possible use Identity Center or roles for temporary credentials.
- **Review tools**: **IAM Access Analyzer** (detects resources exposed externally/cross-account), **Credential Report** (account credential status), **Access Advisor** (clean up excessive permissions by last-used time).

:::tip 1.1 exam points
- EC2/service accessing other resources → **role**. Hardcoded-key options are wrong.
- **Explicit Deny wins**. SCP/Boundary are ceilings, not grants.
- Cross-account → **role + trust policy**. For resource sharing only, a **resource-based policy** can also work.
- Mass app-user login → **Cognito**. Corporate-employee SSO → **Identity Center/SAML**.
:::

---

## 1.2 Designing secure networks and workloads

This section (network security) is also available as a video — AWS Certification Explained #4

<YouTube id="aF9S9_LhS-Q" title="Network security — security groups, NACLs, VPC endpoints, SSM | AWS Certification Explained #4 (SAA-C03)" />

### VPC basics recap

A **VPC** is your private virtual network. You split it into **subnets**.

- **Public subnet**: routes to an **internet gateway (IGW)**, so it can communicate directly with the internet. Put load balancers, bastions, etc. here.
- **Private subnet**: can't communicate directly with the internet. Put DBs and app servers here.
- **NAT gateway**: lets a private subnet reach the internet **outbound only** (patch downloads, etc.). It doesn't open inbound from the outside.

### Security group vs network ACL — the most frequent topic

| Aspect | Security group (SG) | Network ACL (NACL) |
| --- | --- | --- |
| Applies at | Instance (ENI) | Subnet |
| State | **Stateful** | **Stateless** |
| Rules | **Allow only** | **Allow and Deny** |
| Evaluation | All rules combined | **By rule number**, first match applies |

- **Stateful (SG)**: if you allow an inbound request, its **response is automatically allowed** without a rule. So you usually only worry about inbound.
- **Stateless (NACL)**: you must allow inbound and outbound **separately**. Forget the outbound rule (ephemeral port range) for response traffic and communication breaks.
- To **block a specific IP**, you can't use an SG (Allow only). Use a **NACL Deny rule**. This is a classic trap question.

![Security group vs network ACL — applied unit, statefulness, allow/deny rules](/img/certs/saa-sg-nacl.svg)

*Figure 3. Security groups are per-instance (ENI), stateful, Allow-only; network ACLs are per-subnet, stateless, both Allow and Deny. Blocking an IP is the NACL's job.*

### VPC endpoints — reach AWS services without the internet

Use when you want to reach a service like S3 from a private subnet **without traversing the internet**.

- **Gateway endpoint**: **S3 and DynamoDB only**. Adds a route to the route table. **Free**.
- **Interface endpoint (PrivateLink)**: most other services. Creates an **ENI (private IP)** in the subnet. **Hourly charge**.

> "Access S3 from a private subnet, no NAT cost" → **gateway endpoint**. For other services, interface endpoint.

### Operational access — Session Manager instead of a bastion

Previously you'd put a **bastion host** in a public subnet and SSH through it to reach private servers. Now **SSM Session Manager** is recommended. It connects with IAM permissions **without opening a port (22)** and without key management, and the sessions are logged. The answer to "connect securely without opening the SSH port."

### Security service map — distinguish by what each does

Since the names look alike, memorize by **role**.

- **WAF**: an L7 (HTTP) **web-attack filter**. Blocks SQL injection, XSS, bots, etc. by rules. Attach in front of CloudFront/ALB/API Gateway.
- **Shield**: **DDoS protection**. Standard is automatic and free; **Advanced** is paid, for large-scale attack response, cost protection, and expert support.
- **GuardDuty**: analyzes logs (VPC Flow, CloudTrail, DNS) to **detect anomalies/threats**. Just turn it on — no agent.
- **Inspector**: **vulnerability (CVE)/configuration checks** for EC2, container images, Lambda.
- **Macie**: **detects/classifies sensitive data (PII, etc.) in S3**.
- **Security Hub**: **consolidates** results from multiple security services and standard checks **into one dashboard**.
- **Detective**: **analyzes cause and relationships** of detected incidents (for investigation).
- **Network Firewall**: a VPC-level **stateful firewall/IPS**.
- **Firewall Manager**: **centrally manages** WAF/SG/Shield rules across multiple accounts.

> Rule of thumb: **threat detection = GuardDuty, vulnerabilities = Inspector, sensitive data = Macie, consolidation = Security Hub, investigation = Detective**.

![Security service map — classified by detection, vulnerability, sensitive data, consolidation, defense roles](/img/certs/saa-sec-map.svg)

*Figure 4. Distinguish security services by role — threat detection (GuardDuty), vulnerability (Inspector), sensitive data (Macie), consolidation (Security Hub), investigation (Detective), defense (WAF/Shield).*

### Secret management — Secrets Manager vs Parameter Store

| Aspect | Secrets Manager | Parameter Store (SSM) |
| --- | --- | --- |
| **Automatic rotation** | **Supported** (integrates with RDS, etc.) | Not supported by default |
| Cost | Paid | Standard tier free |
| Use | DB passwords, API keys — **secrets needing rotation** | Config values, general parameters, occasionally secrets |

> "Automatically rotate DB credentials periodically" → **Secrets Manager**. Simple config/environment values → Parameter Store.

:::tip 1.2 exam points
- **Blocking an IP is NACL (Deny)**; fine-grained allow is SG (stateful).
- **S3/DynamoDB use a gateway endpoint** (free); others use interface (PrivateLink).
- **Connect without opening SSH → SSM Session Manager**.
- Service-role distinction: detection GuardDuty / vulnerability Inspector / sensitive data Macie / consolidation Security Hub.
- **Auto-rotating secret → Secrets Manager**.
:::

---

## 1.3 Data protection — encryption

This section (data encryption) is also available as a video — AWS Certification Explained #6

<YouTube id="IymVjJiui7w" title="Data encryption — KMS envelope encryption, S3 options, Secrets Manager | AWS Certification Explained #6 (SAA-C03)" />

### Two axes: in transit vs at rest

- **Encryption in transit**: protect data crossing the network with TLS. Issue and auto-renew certificates with **ACM**.
- **Encryption at rest**: encrypt data stored on disk/storage. Mostly **KMS**-based.

### Envelope encryption

The core KMS concept. Encrypt data with a **data key (DEK)**, then encrypt that data key with the **KMS master key (CMK)** and store them together. You encrypt/decrypt large data quickly locally without sending it to KMS each time, while the master key never leaves KMS. Only for decryption do you ask KMS to "unwrap this encrypted data key."

![Envelope encryption flow — data encrypted with the data key, the data key encrypted with the KMS master key](/img/certs/saa-envelope.svg)

*Figure 5. Envelope encryption — encrypt/decrypt data locally with the data key (DEK), and wrap that data key with the KMS master key. The master key never leaves KMS.*

### KMS key types

| Type | Creation/control | Characteristics |
| --- | --- | --- |
| **AWS managed key** | AWS creates (`aws/s3`, etc.) | User can barely change key policy/rotation. Free |
| **Customer managed key (CMK)** | User creates | **Key-policy control, rotation setting, deletion, audit** possible. Use when fine control is needed |
| **AWS owned key** | AWS owned | Invisible to the user |

- The **Key Policy** is the primary gate for KMS access. IAM policy alone isn't enough; the key policy must allow that principal.
- **Key rotation**: a customer managed key can have **automatic rotation (default 1 year)** enabled. Manual rotation is possible too.
- **Key deletion**: not immediate — deleted after a **7–30 day waiting period** (to prevent mistakes).
- **Multi-region keys**: replicate the same key across regions for cross-region encryption.

### KMS vs CloudHSM

| Aspect | KMS | CloudHSM |
| --- | --- | --- |
| Form | Fully managed (multi-tenant) | **Dedicated hardware HSM** (single-tenant) |
| Key control | Shared responsibility with AWS | **Full customer control** (AWS can't access) |
| Compliance | General | **FIPS 140-2 Level 3**, when a dedicated HSM is required |

> "The customer must **fully control the keys** / a dedicated-HSM requirement" → **CloudHSM**. Other general encryption is KMS.

### S3 encryption options

| Method | Key management | Point |
| --- | --- | --- |
| **SSE-S3** | S3 manages (AES-256) | Simplest. Default |
| **SSE-KMS** | Uses a KMS key | Access **audit/key control** possible. **Bucket keys** cut KMS call cost |
| **SSE-C** | **Customer provides the key** | AWS doesn't store the key. Pass the key per request |
| **DSSE-KMS** | KMS (double encryption) | When regulations require a double layer |

- **Enforce encryption**: deny PUTs without the encryption header via the bucket policy condition `s3:x-amz-server-side-encryption`.
- **Enforce transit encryption**: block HTTP (non-TLS) access by denying `aws:SecureTransport=false` in the bucket policy.

### Encryption at rest in other services

- **EBS**: volume encryption with KMS. Turn on **account default encryption** and new volumes are auto-encrypted. Snapshots/copies of encrypted volumes are also encrypted.
- **RDS**: encryption can be set **only at creation**. To encrypt an existing unencrypted DB, **copy a snapshot with encryption → restore**. (An exam favorite.)
- **DynamoDB**: encrypted at rest by default.

### ACM (Certificate Manager)

- Issues and auto-renews TLS certificates **for free**.
- Attach to integrated services like **ALB, CloudFront, API Gateway**.
- Note: **you can't install an ACM public certificate directly on an EC2 instance** (only usable in integrated services). If you need TLS termination at EC2, put an ALB/CloudFront in front.

:::tip 1.3 exam points
- **Full key control / dedicated HSM → CloudHSM**; general managed → KMS.
- **S3 encryption needing access audit/key control → SSE-KMS**; simplest → SSE-S3.
- **Block unencrypted uploads → bucket policy condition**. Block HTTP → `aws:SecureTransport`.
- **Convert an existing RDS to encrypted → encrypted snapshot copy then restore**.
- **ACM is for ALB/CloudFront**. Can't install directly on EC2.
- **Envelope encryption**: encrypt data with a data key, and the data key with the CMK.
:::

---

## 1.4 Audit, governance, and additional access control

<YouTube id="3p3Mh-9Rnxc" title="Audit and governance — CloudTrail, Config, S3 security and governance | AWS Certification Explained #7 (SAA-C03)" />

The exam often asks "track who did what," "detect non-compliant configuration," and "prevent S3 public exposure." Below are the usual suspects.

### Audit/trace — who did what

- **CloudTrail**: records **all API calls** in the account. The basic tool to trace "who deleted/changed this resource." Store logs in S3 and cover all accounts at once with a **multi-region/organization trail**. For tamper resistance, keep logs in a **separate account/bucket** and enable log-file integrity validation.
- **AWS Config**: records resources' **configuration state and change history**, and with **Config Rules** **continuously evaluates compliance** like "is there an unencrypted EBS" or "is there a public S3." Automatic remediation on violation is possible too.
- Memorize **CloudTrail (who called) and Config (what's configured how) as a pair**.
- **VPC Flow Logs**: records **traffic metadata** for the VPC/subnet/ENI. Used for network investigation and as GuardDuty input.

![CloudTrail vs AWS Config — API-call recording and configuration-state/compliance evaluation](/img/certs/saa-audit.svg)

*Figure 6. CloudTrail records "who called which API"; AWS Config records/evaluates "does the resource configuration meet the rules." Use them as a pair.*

### S3 access control (a favorite)

- **Block Public Access (BPA)**: **blocks public exposure at the source**, per bucket or account. On by default. The first answer to "prevent S3 public exposure."
- **Bucket policy vs ACL**: use **bucket policy (and IAM)** for access control. ACL is legacy; use bucket policy for cross-account and fine control.
- **Presigned URL**: issue a temporary URL to access a private object **for a limited time only**. "Provide a private file to a specific user temporarily" → presigned URL.
- **S3 Access Points**: separate per-application access policies on a shared bucket.

### IAM in depth — condition keys and MFA

- Control finely with **condition keys**: `aws:SourceIp` (only from specific IPs), `aws:MultiFactorAuthPresent` (only when MFA was done), `aws:SecureTransport` (TLS only), `aws:PrincipalOrgID` (only our org's accounts).
- **Enforce MFA on sensitive actions**: add `aws:MultiFactorAuthPresent: true` to the policy condition.
- **Review tools**: IAM Access Analyzer (externally exposed permissions), credential report, Access Advisor (last-used time).

### Resource sharing/identity

- **AWS RAM (Resource Access Manager)**: **shares** subnets, Transit Gateway, private CAs, etc. **across accounts**.
- **Cognito distinction**: **User Pool** = app login/membership (**authentication**); **Identity Pool** = exchanging the login result for **temporary AWS credentials** (**authorization**). Often used together.
- **STS session**: temporary credentials from AssumeRole have an **expiry** (default/max configurable).

:::tip 1.4 exam points
- **Who called → CloudTrail**, **is the config compliant → AWS Config**.
- **Block S3 public → Block Public Access**; access control via **bucket policy** (not ACL).
- **Temporary access to a private object → presigned URL**.
- **Restrict by specific IP/MFA/TLS/org → condition keys** (`aws:SourceIp` / `MultiFactorAuthPresent` / `SecureTransport` / `PrincipalOrgID`).
- **Cross-account resource sharing → RAM**. **Cognito User Pool (authentication) vs Identity Pool (temporary credentials)**.
:::

---

## Practice questions (Domain 1)

Just like the real exam, practice choosing "requirement → fitting configuration." Decide your own answer first, then expand the explanation to check.

<YouTube id="gK99tp9cCWI" title="Security-domain problem solving — 10 exam-style scenarios | AWS Certification Explained #8 (SAA-C03)" />

**Q1.** An application on an EC2 instance must access an S3 bucket. The safest way?

<details>
<summary>Answer & explanation</summary>

**Create an IAM role and attach it as an EC2 instance profile.** Putting access keys in code/env vars/AMIs is wrong due to leak risk. With a role, temporary credentials rotate automatically.
</details>

**Q2.** A company runs multiple AWS accounts with Organizations. You want to fully forbid "using any region except us-east-1" across all accounts in a specific OU. What do you use?

<details>
<summary>Answer & explanation</summary>

Apply an **SCP (service control policy)** to that OU. SCPs grant nothing — they draw a **ceiling**. Even an account's Admin user can't do it if the SCP blocks it.
</details>

**Q3.** You want to give a developer broad permissions but cap the maximum permissions the IAM roles/users they create can have.

<details>
<summary>Answer & explanation</summary>

Use a **Permission Boundary**. It limits the maximum permission that identity can have. The final permission is the **intersection** of granted policy and boundary.
</details>

**Q4.** You must block only traffic from a specific malicious IP range, in front of EC2. How?

<details>
<summary>Answer & explanation</summary>

Use a **network ACL Deny rule**. Security groups are **Allow only**, so they can't express a "block." NACLs are per-subnet and support Deny.
</details>

**Q5.** An EC2 in a private subnet must access **S3**, but you want to avoid NAT gateway cost and not traverse the internet.

<details>
<summary>Answer & explanation</summary>

Create a **gateway VPC endpoint**. It's for S3 and DynamoDB only, free, and adds a route to the route table. (Other services use an interface endpoint/PrivateLink, hourly billed.)
</details>

**Q6.** You want to securely connect to and run commands on a Linux server in a private subnet without opening SSH port (22).

<details>
<summary>Answer & explanation</summary>

Use **AWS Systems Manager Session Manager**. Connect with IAM permissions without opening ports or managing keys, with sessions logged. Preferred over a bastion host.
</details>

**Q7.** You want to automatically detect account-wide threats (abnormal API calls, malicious-IP communication, etc.) based on logs. Avoid installing agents.

<details>
<summary>Answer & explanation</summary>

**GuardDuty.** Analyzes VPC Flow Logs/CloudTrail/DNS logs to detect threats. No agent needed. (Vulnerability scanning is Inspector; sensitive-data detection is Macie.)
</details>

**Q8.** You want to check **software vulnerabilities (CVEs)** in EC2/container images.

<details>
<summary>Answer & explanation</summary>

**Amazon Inspector.** A vulnerability/configuration-check tool. Don't confuse it with threat-behavior detection (GuardDuty).
</details>

**Q9.** You want to automatically detect and classify whether **PII** is stored in S3 buckets.

<details>
<summary>Answer & explanation</summary>

**Amazon Macie.** Detects/classifies sensitive data in S3 with machine learning.
</details>

**Q10.** You want to **automatically rotate** an RDS database **password** periodically and have the app fetch it safely.

<details>
<summary>Answer & explanation</summary>

**AWS Secrets Manager.** Supports automatic rotation and integrates with RDS. Parameter Store works for simple config, but if auto-rotation is the key requirement, Secrets Manager.
</details>

**Q11.** How do you let a user in another AWS account (B) access resources using a role in your account (A)?

<details>
<summary>Answer & explanation</summary>

Create a role in your account (A) and add account B as trusted in its **Trust Policy**. Then B's user assumes the role via `sts:AssumeRole`.
</details>

**Q12.** You want millions of mobile-app users to each access only their own S3 folder, temporarily.

<details>
<summary>Answer & explanation</summary>

**Amazon Cognito.** Accepts social/OIDC login and exchanges it for temporary AWS credentials. Creating an IAM user per user is an un-scalable wrong answer.
</details>

**Q13.** You want corporate employees to SSO into multiple AWS accounts using their existing internal Active Directory accounts.

<details>
<summary>Answer & explanation</summary>

**IAM Identity Center** (formerly AWS SSO), or **SAML 2.0 federation**. A corporate-employee, multi-account SSO scenario. (Distinguish mass app users = Cognito.)
</details>

**Q14.** You want to encrypt stored S3 objects with KMS while **auditing who decrypted them when** and controlling the key directly.

<details>
<summary>Answer & explanation</summary>

**SSE-KMS.** Access is recorded in CloudTrail via KMS (auditable), and you can control it with a customer managed key. SSE-S3 is weak on audit/key control.
</details>

**Q15.** You want to **enforce** that every object uploaded to a bucket is server-side encrypted.

<details>
<summary>Answer & explanation</summary>

In the **bucket policy**, **Deny** PUT requests without the `s3:x-amz-server-side-encryption` header. (Safer combined with a default-encryption setting.)
</details>

**Q16.** Regulations require the **customer to fully own/control the encryption keys** and a FIPS 140-2 Level 3 dedicated HSM.

<details>
<summary>Answer & explanation</summary>

**AWS CloudHSM.** A dedicated hardware HSM where the customer fully controls keys. KMS is shared responsibility with AWS and doesn't meet this.
</details>

**Q17.** You want to make an **existing RDS created without encryption** encrypted.

<details>
<summary>Answer & explanation</summary>

Take a snapshot, then **copy the snapshot with the encryption option** and **restore** from the encrypted snapshot. RDS can only enable encryption at creation, so direct conversion isn't possible.
</details>

**Q18.** You want to block L7 attacks like **SQL injection/XSS** on a web app behind an ALB.

<details>
<summary>Answer & explanation</summary>

Attach **AWS WAF** to the ALB (or CloudFront/API Gateway). It filters L7 HTTP requests by rules. (Large-scale DDoS is Shield.)
</details>

**Q19.** You try to install an ACM public certificate on EC2 to serve HTTPS directly, but it won't work. Why, and what's the alternative?

<details>
<summary>Answer & explanation</summary>

**ACM public certificates can't be installed directly on EC2.** ACM is only used in integrated services like ALB/CloudFront/API Gateway. The alternative is to **put an ALB/CloudFront in front and terminate TLS there**.
</details>

**Q20.** "I clearly Allowed S3 permissions with an IAM policy," yet a specific user can't access. The most likely cause?

<details>
<summary>Answer & explanation</summary>

There's likely an **explicit Deny** somewhere (including SCP/bucket policy/Permission Boundary), or an upstream **SCP blocking the scope**. By the evaluation logic, **an explicit Deny beats any Allow**.
</details>

**Q21.** Someone deleted a production S3 bucket. To find "who, when, via which API"?

<details>
<summary>Answer & explanation</summary>

Look at **AWS CloudTrail**. It records all API calls (who/when/what). Don't confuse it with network traffic (VPC Flow Logs) or configuration state (Config).
</details>

**Q22.** You want to continuously detect **unencrypted EBS volumes** or **public S3 buckets** in the org and auto-remediate where possible.

<details>
<summary>Answer & explanation</summary>

**AWS Config + Config Rules.** Continuously evaluates resource configuration by rules and can auto-remediate on violation. "Who called" is CloudTrail; "is the config compliant" is Config.
</details>

**Q23.** You want to **block accidental S3 public exposure at the source across the whole account**.

<details>
<summary>Answer & explanation</summary>

Turn on **S3 Block Public Access (BPA)** at the account/bucket level. It blocks public access regardless of individual bucket-policy mistakes.
</details>

**Q24.** You want to let a specific unauthenticated user download a private S3 object **for 10 minutes only**.

<details>
<summary>Answer & explanation</summary>

Issue a **presigned URL**. A temporary URL with an expiry that grants time-limited access without making the bucket public.
</details>

**Q25.** You want to allow an IAM user to perform a sensitive action like terminating EC2 **only while MFA is active**.

<details>
<summary>Answer & explanation</summary>

Add **`aws:MultiFactorAuthPresent: true`** to the policy **Condition**. The action is allowed only in an MFA-authenticated session.
</details>

**Q26.** You want to allow a certain action **only when accessed from the company office IP range**.

<details>
<summary>Answer & explanation</summary>

Specify the allowed IP range with **`aws:SourceIp`** in the policy Condition. (For org-accounts only, use `aws:PrincipalOrgID`.)
</details>

**Q27.** You want multiple AWS accounts to **share the same subnet/Transit Gateway**.

<details>
<summary>Answer & explanation</summary>

Share resources across accounts with **AWS RAM (Resource Access Manager)**. Don't duplicate per account.
</details>

**Q28.** In a mobile app you want to **manage members via email/social login** and give logged-in users **temporary AWS credentials** for S3 access. What do you use for each?

<details>
<summary>Answer & explanation</summary>

Login/membership is the **Cognito User Pool (authentication)**; exchanging the login result for temporary AWS credentials is the **Cognito Identity Pool (authorization)**. Use them together.
</details>

**Q29.** You want to set up S3 access control needing cross-account access and fine-grained conditions. Bucket ACL or bucket policy?

<details>
<summary>Answer & explanation</summary>

**Bucket policy (and IAM).** ACL is legacy and unsuitable for fine/cross-account control. AWS also recommends bucket policy/IAM.
</details>

**Q30.** You want to investigate abnormal network flow in a private subnet by logging **traffic metadata (source/destination/port/allow-deny)**.

<details>
<summary>Answer & explanation</summary>

Turn on **VPC Flow Logs**. Records per-ENI/subnet/VPC traffic metadata, also usable as GuardDuty input.
</details>

**Q31.** You want to prevent CloudTrail logs from being **deleted/tampered by an attacker**.

<details>
<summary>Answer & explanation</summary>

Collect logs into an S3 bucket in a **separate (log-only) account**, apply MFA Delete/Object Lock/strict policies, and enable **log-file integrity validation**. The key is isolating them so even the operations-account admin can't delete them.
</details>

**Q32.** You want to clean up which IAM roles hold **excessive permissions** they don't actually use.

<details>
<summary>Answer & explanation</summary>

Find unused permissions with **IAM Access Advisor** (last-used time) and check external/cross-account exposure with **Access Analyzer**. Narrow to least privilege.
</details>

**Q33.** One large shared bucket is used by multiple teams/apps, and you want to apply **different access policies** cleanly for each.

<details>
<summary>Answer & explanation</summary>

Use **S3 Access Points**. Separate per-application access points/policies on one bucket.
</details>

**Q34.** An app assumes a cross-account role to work, and you want the credentials to **not be permanent but expire after a while**.

<details>
<summary>Answer & explanation</summary>

**Temporary credentials from STS AssumeRole** inherently have an expiry (session duration configurable). Using this instead of long-term access keys is safer.
</details>

**Q35.** You want to enforce "all S3 buckets allow only in-transit encryption (TLS)" across the whole account. In the bucket policy?

<details>
<summary>Answer & explanation</summary>

In the bucket policy, **Deny requests where `aws:SecureTransport` is `false`** (i.e., block HTTP access). To apply across many accounts, combine with an org-level guardrail (SCP).
</details>

> If you can explain all 35 questions without hesitation, Domain 1 is well prepared. For any you missed, return to the relevant section above and review.
