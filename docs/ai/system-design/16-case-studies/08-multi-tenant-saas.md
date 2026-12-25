---
title: "사례 연구: 멀티테넌트 AI SaaS 플랫폼"
sidebar_position: 8
description: 경쟁사가 함께 쓰는 문서 분석 SaaS의 테넌트 격리 — 네임스페이스·물리 격리의 계층형 조합, 7계층 심층 방어, 수집 파이프라인, SOC 2·GDPR·데이터 레지던시, 비용 분석.
---

:::info[출처 · 라이선스]
이 문서는 Om Bharatiya의 [AI System Design Guide](https://github.com/ombharatiya/ai-system-design-guide/blob/main/16-case-studies/08-multi-tenant-saas.md)(MIT License, © 2026 Om Bharatiya)를 한국어로 옮긴 **비공식 번역본**입니다. 번역·편집 책임은 SecureNomad에 있습니다. 전체 안내는 [소개 · 출처 · 라이선스](../index.md)를 참고하세요. 번역 기준: 원문 커밋 `f0d75cc`(2026-12-23).
:::

:::note[번역 주]
원문은 외부 자료로, 제품명·모델명·버전·가격·수치는 원문 표기를 유지합니다. 코드·머메이드·다이어그램은 원문 그대로 둡니다.
:::

# 사례 연구: 멀티테넌트 AI SaaS 플랫폼

## 문제

B2B 스타트업이 **AI 기반 문서 분석 플랫폼**을 만들고 있다. 고객마다 자사 계약서를 올리면 AI가 그에 대한 질문에 답한다. 고객 중에는 서로의 데이터를 절대 봐서는 안 되는 경쟁사도 있다.

**면접에서 주어진 제약:**
- 엔터프라이즈 고객 500곳, 각 문서 10,000~100,000건
- 절대적 데이터 격리: 고객 A의 데이터가 고객 B로 새면 안 됨
- 비용 효율을 위한 공유 인프라
- 컴플라이언스: SOC 2 Type II, GDPR
- 질의 지연 2초 미만

---

## 면접 질문

> "Coca-Cola와 Pepsi가 모두 고객일 수 있고 테넌트 간 데이터 유출 위험이 전혀 없는 멀티테넌트 RAG 시스템을 설계하라."

---

## 솔루션 아키텍처

```mermaid
flowchart TB
    subgraph Gateway["API Gateway Layer"]
        REQ[User Request] --> AUTH[Auth Service]
        AUTH --> TENANT_ID[Extract Tenant ID]
        TENANT_ID --> VALIDATE[Validate Tenant Access]
    end

    subgraph Isolation["Tenant Isolation Layer"]
        VALIDATE --> ROUTER{Isolation Strategy}
        ROUTER -->|Small Tenant| SHARED[(Shared Vector DB<br/>Namespace Isolation)]
        ROUTER -->|Large Tenant| DEDICATED[(Dedicated Pod<br/>Physical Isolation)]
    end

    subgraph Query["Query Execution"]
        SHARED --> FILTER[Tenant Filter<br/>WHERE tenant_id = X]
        DEDICATED --> DIRECT[Direct Query]
        FILTER --> LLM[LLM with Tenant Context]
        DIRECT --> LLM
    end

    subgraph Audit["Audit Layer"]
        LLM --> RESPONSE[Response]
        LLM --> LOG[(Audit Log<br/>Immutable)]
    end
```

---

## 핵심 설계 결정

### 1. 하이브리드 격리: 네임스페이스 대 물리

**답:** 순수 물리 격리(테넌트마다 데이터베이스 하나)는 비싸다. 순수 네임스페이스 격리(tenant_id 필터를 쓰는 공유 데이터베이스)는 필터 버그가 생기면 유출 위험이 있다. 그래서 **계층형 접근**을 쓴다.

| 티어 | 테넌트 규모 | 격리 방법 | 이유 |
|------|-------------|------------------|-----|
| Standard | &lt;50K 문서 | 공유 Qdrant의 네임스페이스 | 비용 효율 |
| Premium | 50K-500K 문서 | 전용 Qdrant 컬렉션 | 성능 격리 |
| Enterprise | >500K 문서 | 전용 Qdrant 파드, 또는 고객 클라우드 안의 데이터 플레인 | 물리적 격리 + 규제 |

공유 티어에서는 두 가지 세부 사항이 중요하다. 키워드 검색은 말뭉치 통계로 점수를 매기므로, 공유 컬렉션에서는 한 테넌트의 문서가 다른 테넌트의 BM25 순위를 바꾼다. Qdrant 1.19는 바로 이 문제를 고치려고 희소·BM25 검색에 테넌트별 IDF 통계를 추가했다. 그리고 고객 클라우드 옵션은 이제 맞춤 프로젝트가 아니라 제품이다. Pinecone의 BYOC는 2026년 9월 23일 AWS, Google Cloud, Azure에서 정식 출시됐고, 벡터·문서·요청 페이로드가 고객 계정 안에 남는다.

네임스페이스 격리는 필터 누락뿐 아니라 인코딩 버그로도 열린 채 실패한다. LangGraph의 Postgres·SQLite 저장소에서는 점이 들어간 레이블이 다른 테넌트의 네임스페이스와 겹칠 수 있었다(CVE-2026-115883, 2026년 10월 21일. 원리와 수정 버전은 [LangGraph 오케스트레이션](../09-frameworks-and-tools/02-langgraph-orchestration.md) 참고). 필터 인젝션은 같은 실패의 다른 면이다. LangChain4j에서는 문자열이 아닌 필터 값을 제어할 수 있는 호출자가 pgvector, Milvus, MongoDB Atlas, Chroma, MariaDB 저장소에서 다른 테넌트의 벡터를 읽을 수 있었다(CVE-2026-145153, 2026년 12월 4일). 테넌트 구분값은 호출자가 넘긴 값이 아니라 인증된 신원에서 도출하고, 그 아래에 RLS를 유지한다.

### 2. 데이터 격리를 위한 심층 방어

**답:** 어느 한 계층도 단독으로 신뢰하지 않는다. 격리 스택은 다음과 같다.

1. **API 게이트웨이**: JWT의 tenant_id를 검증하고 테넌트 간 요청을 거부한다
2. **데이터베이스 계층**: 행 수준 보안(RLS)이 DB 수준에서 tenant_id 필터를 강제한다
3. **애플리케이션 계층**: ORM 래퍼가 테넌트 필터를 자동으로 주입한다
4. **LLM 계층**: 시스템 프롬프트에 "You are answering for Tenant X only"라고 명시한다. 답변의 틀을 잡을 뿐 통제가 아니며, 격리가 여기에 의존해서는 안 된다
5. **출력 계층**: 생성 후 필터가 해당 테넌트에 속하지 않는 문서 ID를 검사한다
6. **추론 계층**: 모델을 자체 호스팅하면 프리픽스 캐시가 공유 상태가 된다. vLLM은 요청별 `cache_salt`로 테넌트를 격리하는데, 2026년 9월 salt를 빠뜨린 코드 경로 하나 때문에 0.30.0에서 고쳐질 때까지 테넌트 간 프리픽스 캐시 존재 여부를 추정할 수 있는 오라클이 다시 열렸다(GHSA-935w-9g4m-p28p). vLLM을 0.35.0 이상(2026년 12월 16일 기준 보안 하한선)으로 고정하고, 노출하는 모든 엔드포인트에서 salt를 시험한다. 캐시 격리의 세부 내용은 [접근 제어](../12-security-and-access/02-access-control.md) 참고
7. **공급사 계정 계층**: 모든 테넌트의 트래픽이 하나의 조직 이름으로 모델 공급사에 도달하므로, 악용하는 테넌트 하나 때문에 500곳 전부가 제한될 수 있다. 2026년 10월 20일부터 Anthropic은 플랫폼이 최종 고객을 각각 등록하고(`POST /v1/user_profiles`) 요청마다 프로필 ID를 보낼 수 있게 한다(`anthropic-user-profile-id` 헤더, Bedrock에서는 본문의 `user_profile_id` 필드). 그러면 안전 제한이나 차단이 조직이 아니라 해당 고객에게 적용된다. 프로필이 없으면 최종 고객 하나가 조직 전체에 대한 제재를 유발할 수 있다고 Anthropic 문서는 경고한다. 게이트웨이에서 테넌트마다 프로필을 붙이고, 제한의 시작과 종료를 알려 주는 조직 웹훅(베타, 요청 시 제공)에 알림을 건다. 프로필은 Anthropic이 운영하는 플랫폼(Claude API, Claude Platform on AWS, Anthropic 호스팅 Foundry, Anthropic 관리형 Claude on Google Cloud)에서만 생성되며, Bedrock과 Google 관리형 Vertex에서는 형식만 검사한다

### 3. 왜 테넌트마다 벡터 DB를 하나씩 두지 않는가?

**답:** 테넌트 500곳 × 관리형 인스턴스당 월 $100이면 데이터베이스만 월 $50K다. 테넌트의 80%에 네임스페이스 격리를 쓰면 월 $8K로 줄어든다. 전용 인프라를 쓰는 나머지 20%는 프리미엄 티어 요금을 낸다.

---

## 데이터 수집 파이프라인

```mermaid
flowchart LR
    subgraph Upload["Document Upload"]
        DOC[Customer Document] --> VALIDATE[Validate Format]
        VALIDATE --> TAG[Tag with Tenant ID]
    end

    subgraph Process["Processing Pipeline"]
        TAG --> PARSE[Parse Document]
        PARSE --> CHUNK[Chunk + Embed]
        CHUNK --> ENCRYPT[Encrypt Metadata]
    end

    subgraph Store["Storage"]
        ENCRYPT --> VECTOR[(Vector DB)]
        ENCRYPT --> BLOB[(Blob Storage)]
        ENCRYPT --> AUDIT[(Audit Log)]
    end
```

**중요:** tenant_id는 **가능한 가장 이른 시점**(업로드 검증)에 붙여 모든 단계를 문서와 함께 이동한다. 나중에 도출하거나 조회하지 않는다.

---

## 컴플라이언스 요구사항 처리

### SOC 2 Type II

| 통제 | 구현 |
|---------|----------------|
| 접근 로깅 | 모든 질의를 tenant_id, user_id, 타임스탬프와 함께 기록 |
| 저장 시 암호화 | Blob 저장소는 AES-256, 벡터 DB는 데이터베이스 기본 기능 |
| 전송 중 암호화 | 전 구간 TLS 1.3 |
| 접근 권한 검토 | 감사 로그 기반 분기별 자동 보고서 |

### GDPR 삭제권

```python
async def delete_tenant_data(tenant_id: str):
    # 1. Delete from vector DB
    await vector_db.delete(filter={"tenant_id": tenant_id})
    
    # 2. Delete from blob storage
    await blob_storage.delete_prefix(f"tenants/{tenant_id}/")
    
    # 3. Anonymize audit logs (cannot delete for compliance)
    await audit_log.anonymize(tenant_id=tenant_id)
    
    # 4. Generate deletion certificate
    return generate_deletion_certificate(tenant_id)
```

### 데이터 레지던시

EU 테넌트는 역내 처리를 계약 조건으로 거는 경우가 많고, 모델 공급사는 이제 이를 토큰당 약 +10%의 별도 항목으로 책정한다. Bedrock과 Google Cloud의 리전 Claude 엔드포인트, OpenAI의 데이터 레지던시 엔드포인트, Mistral의 EU 추론이 모두 대략 그만큼의 할증을 받으며, Anthropic의 미국 전용 `inference_geo` 설정은 1.1배로 과금된다.

"리전"의 의미는 모델과 플랫폼마다 확인해야 한다. Google 관리형 Vertex에서 리전 엔드포인트는 Claude Sonnet 4.6 이하만 제공한다. Opus 5.5, Sonnet 5.5, Haiku 5.5, Fable 5.2는 글로벌 엔드포인트나 `us` 또는 `eu` 멀티 리전 엔드포인트(단일 리전이 아니라 지역권 수준의 레지던시)가 필요하고, 글로벌 대비 할증은 똑같이 10%다. 그 플랫폼의 프로비저닝 처리량에는 리전 엔드포인트가 필요하다. 지역은 게이트웨이에서 테넌트별로 고정하고, 모든 테넌트의 트래픽에 10%를 내는 대신 필요한 티어에 비용을 청구한다. Gemini 4도 같은 방식으로, Google Cloud의 비글로벌 엔드포인트가 10% 더 비싸다.

보존 기간은 테넌트별로 정해야 하는 두 번째 설정이다. Claude Fable 5.2는 30일 보존을 요구하므로, 계약상 무보존을 요구하는 테넌트는 기본적으로 이 모델로 라우팅할 수 없다. Enterprise Frontier Safeguards(2026년 11월 23일부터 베타)가 예외 경로지만, Messages API만 대상이고 워크스페이스 전체에 적용되며 HIPAA 업무 제휴 계약(BAA)을 맺은 조직은 쓸 수 없다.

---

## 비용 분석 (테넌트 500곳)

| 컴포넌트 | 월 비용 |
|-----------|--------------|
| 공유 벡터 DB (Qdrant Cloud) | $2,500 |
| 전용 파드 (엔터프라이즈 테넌트 20곳) | $4,000 |
| LLM 비용 (공동 사용, 기본은 GPT-6 Luna, 어려운 질문은 $2 / $10 모델, 물량에 따라 변동) | $8,000 |
| Blob 저장소 (S3) | $1,500 |
| 감사 로깅 (CloudWatch) | $500 |
| **합계** | **월 $16,500** |
| **테넌트당 평균** | **월 $33** |

---

## 면접 후속 질문

**Q: ORM의 버그가 테넌트 필터를 우회하면?**

A: 심층 방어로 대응한다. ORM이 실패해도 데이터베이스가 RLS(행 수준 보안)를 강제한다. `SELECT * FROM documents` 질의는 내부적으로 `SELECT * FROM documents WHERE tenant_id = current_tenant()`가 된다. 애플리케이션이 아니라 Postgres 수준에서 강제된다.

**Q: 자기 데이터를 전부 내보내려는 테넌트는 어떻게 처리하는가?**

A: 모든 문서를 임베딩, 메타데이터와 함께 스트리밍하는 데이터 이동권 API를 제공한다. 내보내기는 관리자가 시작하고, 감사 추적에 기록되며, 우리 인프라가 아니라 고객이 통제하는 S3 버킷으로 전달된다.

**Q: LLM이 학습 데이터에서 경쟁사의 기밀과 일치하는 정보를 환각으로 만들어 내면?**

A: 실재하는 위험이다. 완화책은 세 가지다. (1) 검색에 근거한 생성만 쓴다(LLM은 검색된 문서 없이 답할 수 없다). (2) 해당 테넌트가 올린 문서로 거슬러 올라가지 않는 내용을 출력에서 걸러낸다. (3) 해당 테넌트의 데이터로만 파인튜닝한 전용 모델을 쓰는 "프라이빗 모델" 티어를 제공한다. 이 티어는 오픈웨이트(공유 기반 모델에 테넌트별 LoRA 어댑터 하나)나 클라우드 공급사의 튜닝 서비스로 만든다. OpenAI의 셀프서비스 파인튜닝은 2026년 12월 15일부터 새 작업을 받지 않으므로 쓰지 않는다.

**Q: 고객이 자기 사용자가 본인의 ChatGPT 요금제로 AI 사용료를 낼 수 있는지 묻는다. 지원하는가?**

A: OpenAI는 2026년 9월 29일 DevDay에서 Sign in with ChatGPT를 일부 파트너 대상의 제한적 시범으로 발표했다. PKCE를 쓰는 OAuth 2.0과 OpenID Connect 기반이며, 선택적 스코프를 쓰면 자격이 되는 ChatGPT Plus·Pro 사용자가 자기 요금제로 대상 Responses API 요청을 실행할 수 있다. 이 스코프는 오픈소스 앱과 선별된 비공개 클라이언트용으로 문서화돼 있어 호스팅형 SaaS는 따로 신청해야 한다. 추론 비용이 우리 장부에서 빠지지만, 이 제품에서는 기본값으로 삼지 않겠다. 테넌트의 계약 데이터가 테넌트 관리자가 통제하지 못하는 개인 사용자의 ChatGPT 관계 아래 처리되고, 속도 제한이 테넌트가 아니라 사용자 요금제 단위가 되며, 요청이 한 공급사의 모델에 묶인다. 제공하더라도 테넌트별로, 기본은 꺼진 상태로, 테넌트 관리자가 켜고, 다른 모델 경로와 똑같이 기록한다. B2B 제품에는 Anthropic의 Linked billing(2026년 11월 17일부터 베타, Claude API 전용)이 더 맞는다. 고객 자신의 Claude 조직이 우리 앱 안의 사용료를 내고, 고객이 월 한도를 정한다.

---

## 면접용 핵심 정리

1. **멀티테넌시는 계층의 문제다**: 단일 격리 장치에 의존하지 않는다
2. **계층형 격리가 비용과 보안의 균형을 맞춘다**: 모든 테넌트에 전용 인프라가 필요하지는 않다
3. **테넌트 ID는 불변이고 일찍 정해져야 한다**: 질의 시점이 아니라 업로드 시점에 태그한다
4. **컴플라이언스는 아키텍처 문제다**: 첫날부터 감사, 삭제, 이동을 고려해 설계한다
5. **공유 추론은 공유 상태다**: 프리픽스 캐시와 순위 통계는 테넌트별로 나누지 않으면 테넌트 사이로 샌다

---

*관련 챕터: [LLM 보안](../12-security-and-access/01-llm-security.md), [접근 제어와 멀티테넌트 격리](../12-security-and-access/02-access-control.md)*
