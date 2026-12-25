---
title: "사례 연구: 엔터프라이즈 지식 관리"
sidebar_position: 15
description: 직원 1만 명 컨설팅 회사의 사내 지식 어시스턴트 — 권한 인식 검색, 최근성 가중 순위, 지식 공백 탐지, 다중 소스 동기화, 상충 정보 처리, 비용 분석.
---

:::info[출처 · 라이선스]
이 문서는 Om Bharatiya의 [AI System Design Guide](https://github.com/ombharatiya/ai-system-design-guide/blob/main/16-case-studies/15-knowledge-management.md)(MIT License, © 2026 Om Bharatiya)를 한국어로 옮긴 **비공식 번역본**입니다. 번역·편집 책임은 SecureNomad에 있습니다. 전체 안내는 [소개 · 출처 · 라이선스](../index.md)를 참고하세요. 번역 기준: 원문 커밋 `f0d75cc`(2026-12-23).
:::

:::note[번역 주]
원문은 외부 자료로, 제품명·모델명·버전·가격·수치는 원문 표기를 유지합니다. 코드·머메이드·다이어그램은 원문 그대로 둡니다.
:::

# 사례 연구: 엔터프라이즈 지식 관리

## 문제

**직원 10,000명**의 컨설팅 회사에 수십 년 치 프로젝트 보고서, 방법론 문서, 전문 지식이 SharePoint, Confluence, 파일 공유에 흩어져 있다. 컨설턴트가 "자동차 고객의 공급망 최적화를 어떻게 접근했는가?"라고 물으면 내부 지식을 종합해 답하는 AI 시스템을 원한다.

**면접에서 주어진 제약:**
- 데이터 소스 15곳에 문서 200만 건
- 접근 제어: 어소시에이트는 파트너급 콘텐츠를 볼 수 없음
- 모든 주장에 출처를 인용해야 함
- 오래된 데이터 처리: 옛 방법론이 새 방법론을 덮어쓰면 안 됨
- 지식 공백은 환각이 아니라 공백으로 식별해야 함

---

## 면접 질문

> "주니어 컨설턴트가 질문하면 볼 권한이 있는 문서만 근거로 답하는 사내 지식 어시스턴트를 설계하라."

---

## 솔루션 아키텍처

```mermaid
flowchart TB
    subgraph Ingest["Multi-Source Ingestion"]
        SP[SharePoint] --> SYNC[Incremental Sync]
        CONF[Confluence] --> SYNC
        FS[File Shares] --> SYNC
        SYNC --> PROCESS[Document Processor]
    end

    subgraph Index["Secure Index"]
        PROCESS --> CHUNK[Chunk + Embed]
        CHUNK --> PERMISSIONS[Attach Permission Tags]
        PERMISSIONS --> VECTOR[(Vector DB<br/>Per-Org Namespace)]
    end

    subgraph Query["Query with Access Control"]
        USER[User Query] --> AUTH[Get User Permissions]
        AUTH --> FILTER[Filter: docs user can access]
        FILTER --> SEARCH[Vector Search]
        SEARCH --> RERANK[Rerank by Recency]
    end

    subgraph Generate["Answer Generation"]
        RERANK --> LLM[Claude Sonnet 5.5]
        LLM --> CITE[Add Citations]
        CITE --> GAP{Knowledge Gap?}
        GAP -->|Yes| ADMIT[Admit: 'No info found']
        GAP -->|No| ANSWER[Answer + Sources]
    end
```

---

## 핵심 설계 결정

### 1. 권한 인식 검색

**답:** 모든 청크가 원본 시스템의 권한 메타데이터를 지닌다.

```python
chunk = {
    "content": "Our approach to automotive supply chain...",
    "source": "sharepoint://projects/acme-motors/final-report.docx",
    "permissions": {
        "read_groups": ["partners", "managers", "automotive-team"],
        "classification": "confidential"
    },
    "last_modified": "2024-03-15",
    "author": "jane.doe@firm.com"
}
```

질의 시점에는 검색 전에 필터링한다.

```python
def search(query: str, user: User):
    user_groups = get_user_groups(user.id)
    
    return vector_db.search(
        query=query,
        filter={
            "permissions.read_groups": {"$in": user_groups}
        }
    )
```

### 2. 최근성 가중 순위

**답:** 같은 주제라면 2024년 방법론 문서가 2019년 문서보다 위에 있어야 한다. **감쇠 함수**를 쓴다.

```python
def recency_boost(doc_date):
    age_days = (today - doc_date).days
    # Half-life of 365 days
    return 0.5 ** (age_days / 365)

final_score = semantic_score * 0.7 + recency_boost(doc.date) * 0.3
```

낡은 관행이 현재 지침을 묻어 버리는 것을 막는다.

### 3. 지식 공백 탐지

**답:** "아무것도 찾지 못했다"와 "지어내고 있다"를 구분해야 한다.

```python
def generate_answer(query: str, retrieved_docs: list):
    if len(retrieved_docs) == 0 or max_relevance_score < 0.5:
        return {
            "answer": "I could not find relevant information in our knowledge base for this query.",
            "confidence": "low",
            "suggestion": "Try contacting the Automotive Practice lead directly."
        }
    
    # Generate from retrieved content
    answer = llm.generate(query, context=retrieved_docs)
    return {"answer": answer, "confidence": "high", "sources": [d.source for d in retrieved_docs]}
```

관련성 임계값은 빈 검색 결과는 잡지만, 주제는 맞는데 질문에 답하지 않는 문서는 잡지 못한다. 검색된 구절에 답이 들어 있는지 묻는 두 번째 검사를 추가하고, 항상 "근거 불충분" 선택지를 명시적으로 준다. 개방형 결정 모델 3개를 다룬 2026년 12월 프리프린트(arXiv 2612.16699)에서, 필요한 컨텍스트를 제거하자 33~39%의 경우에 확신에 찬 오답이 나왔다. 그 선택지 하나를 더하자 2~4%로 줄었고, 컨텍스트가 충분할 때의 정확도 차이는 1점 이내였다.

---

## 다중 소스 동기화

```mermaid
flowchart LR
    subgraph Connectors["Source Connectors"]
        C1[SharePoint Connector<br/>Graph API]
        C2[Confluence Connector<br/>REST API]
        C3[File Share Connector<br/>SMB/CIFS]
    end

    subgraph Sync["Sync Strategy"]
        C1 --> DELTA[Delta Sync<br/>Graph Change Tokens]
        C2 --> CQL[CQL lastmodified Watermark<br/>or Webhooks, plus Full Pass]
        C3 --> HASH[Hash-Based<br/>Change Detection]
    end

    subgraph Queue["Processing Queue"]
        DELTA --> Q[Message Queue]
        CQL --> Q
        HASH --> Q
        Q --> WORKER[Processing Workers]
    end
```

**핵심 통찰:** SharePoint는 변경 토큰(Microsoft Graph 델타 쿼리)을 지원한다. Confluence는 지원하지 않으므로 저장해 둔 워터마크 이후의 `lastmodified`를 CQL로 폴링하거나 웹훅을 구독하고, 삭제와 권한 변경을 잡기 위해 주기적으로 전체를 훑는다. 파일 공유는 해시 비교가 필요하다. 세 가지 모두 하나의 통합 처리 큐로 들어간다.

---

## 상충하는 정보 처리

문서마다 지침이 상충할 수 있다. 이를 드러내 보여 준다.

```python
def detect_conflicts(retrieved_docs):
    # Group by topic
    topics = cluster_by_topic(retrieved_docs)
    
    for topic, docs in topics.items():
        if has_contradictions(docs):
            return {
                "warning": "Found conflicting guidance",
                "perspectives": [
                    {"source": d.source, "date": d.date, "view": summarize(d)}
                    for d in docs
                ],
                "recommendation": "Defer to most recent document or consult practice lead."
            }
```

---

## 비용 분석

| 컴포넌트 | 월 비용 |
|-----------|--------------|
| 임베딩 (문서 200만 건 × 갱신) | $500 |
| 벡터 DB (Pinecone Enterprise) | $2,000 |
| LLM 생성 (질의 50K건) | $3,000 |
| 동기화 인프라 (커넥터) | $500 |
| **합계** | **월 $6,000** |

ROI: 컨설턴트는 정보 검색 시간을 주당 평균 2시간 줄인다. 컨설턴트 10,000명 × 시간당 $100 × 2시간 × 4주 = 월 $8M의 생산성이다. 시스템 비용의 1,300배가 넘는다.

---

## 면접 후속 질문

**Q: 권한이 섞인 문서는 어떻게 처리하는가?**

A: 절 단위로 청킹하고, 각 절은 상위 요소 중 가장 엄격한 권한을 상속한다. 전체가 "internal"인 문서라도 "confidential" 절 안의 단락은 "confidential"로 태그한다.

**Q: 실시간 협업 문서(Google Docs, 편집 중인 Confluence 페이지)는?**

A: 더 자주 동기화하는 별도의 "라이브 문서" 파이프라인을 둔다(정적 파일은 매일, 라이브 문서는 5분마다). 이런 문서는 확정될 때까지 검색 결과에 "초안"으로 표시한다.

**Q: 시스템이 권한 없는 데이터를 간접적으로 흘리지 않게 하려면?**

A: "이것은 보여 드릴 수 없습니다"라고 말하기 위해서라도 권한 없는 콘텐츠를 LLM 컨텍스트에 절대 넣지 않는다. 시스템은 권한 없는 문서가 존재하지 않는 것처럼 동작한다. 사용자가 "X에 관한 정보가 있나요?"라고 떠보며 기밀 프로젝트의 존재를 알아내는 추론 공격을 막는다.

---

## 면접용 핵심 정리

1. **권한은 생성이 아니라 검색에서 강제한다**: LLM이 콘텐츠를 보기 전에 필터링한다
2. **최근성 가중치가 낡은 지식을 막는다**: 오래된 문서는 관련성이 감쇠한다
3. **환각 대신 공백을 인정한다**: 신뢰도 임계값과 폴백 메시지를 쓴다
4. **다중 소스 동기화는 복잡하다**: API마다 다른 전략이 필요하다

---

*관련 챕터: [RAG 기초](../06-retrieval-systems/01-rag-fundamentals.md), [멀티테넌트 격리](../12-security-and-access/02-access-control.md)*
