---
title: "사례 연구: 실시간 AI 검색 엔진"
sidebar_position: 6
description: 실시간 시장 데이터·뉴스·공시를 자연어로 질의하는 시장 정보 플랫폼 — Kafka 수집, 하이브리드 검색, 소형 모델 합성, 5분 이내 최신성 보장, 답변 포이즈닝 방어, 비용 분석.
---

:::info[출처 · 라이선스]
이 문서는 Om Bharatiya의 [AI System Design Guide](https://github.com/ombharatiya/ai-system-design-guide/blob/main/16-case-studies/06-real-time-search.md)(MIT License, © 2026 Om Bharatiya)를 한국어로 옮긴 **비공식 번역본**입니다. 번역·편집 책임은 SecureNomad에 있습니다. 전체 안내는 [소개 · 출처 · 라이선스](../index.md)를 참고하세요. 번역 기준: 원문 커밋 `f0d75cc`(2026-12-23).
:::

:::note[번역 주]
원문은 외부 자료로, 제품명·모델명·버전·가격·수치는 원문 표기를 유지합니다. 코드·머메이드·다이어그램은 원문 그대로 둡니다.
:::

# 사례 연구: 실시간 AI 검색 엔진

## 문제

핀테크 스타트업이 애널리스트가 실시간 시장 데이터, 뉴스, 기업 공시에 대해 자연어로 질문할 수 있는 **실시간 시장 정보 플랫폼**을 만들어야 한다.

**면접에서 주어진 제약:**
- 데이터 최신성: 질의가 최근 5분 이내 정보를 반영해야 함
- 규모: 동시 사용자 10,000명, 시간당 질의 50,000건
- 정확도: 금융 데이터의 환각은 허용되지 않음
- 지연: p95 응답 시간 3초 미만

---

## 면접 질문

> "사용자가 '지난 한 시간 동안 Tesla에 대한 심리는 어떤가?'라고 물으면 3초 안에 출처가 있는 정확한 답을 주는 시스템을 설계하라."

---

## 솔루션 아키텍처

```mermaid
flowchart TB
    subgraph Ingestion["Real-Time Ingestion Layer"]
        NEWS[News Feeds] --> KAFKA[Kafka Stream]
        FILINGS[SEC Filings] --> KAFKA
        SOCIAL[X/Reddit APIs] --> KAFKA
        KAFKA --> PROCESSOR[Stream Processor]
    end

    subgraph Index["Dual-Index Layer"]
        PROCESSOR --> VECTOR_DB[(Vector DB<br/>Qdrant)]
        PROCESSOR --> SEARCH_IDX[(Full-Text<br/>Elasticsearch)]
    end

    subgraph Query["Query Layer"]
        USER[User Query] --> ROUTER{Query Router}
        ROUTER -->|Semantic| VECTOR_DB
        ROUTER -->|Keyword| SEARCH_IDX
        VECTOR_DB --> FUSION[RRF Fusion]
        SEARCH_IDX --> FUSION
    end

    subgraph Generation["Answer Generation"]
        FUSION --> RERANK[Cross-Encoder Rerank]
        RERANK --> LLM[GPT-6 Luna]
        LLM --> RESPONSE[Sourced Answer]
    end
```

---

## 핵심 설계 결정

### 1. 수집에 왜 Kafka인가?

면접관은 **스트리밍과 배치의 차이**를 이해하는지 알고 싶어 한다.

**답:** Kafka는 독립적인 컨슈머 그룹을 갖춘, 내구성 있고 재생 가능한 스트림을 제공한다. 컨슈머 하나는 벡터 DB에, 다른 하나는 Elasticsearch에 쓴다. 벡터 색인이 밀려도 전문 색인이 계속 질의를 처리한다. 복원력을 위한 **이중 쓰기(dual-write) 패턴**이다. Kafka의 exactly-once 의미론은 Kafka에서 Kafka로의 처리에만 적용되고 외부 저장소 쓰기에는 적용되지 않는다. 그래서 각 싱크 컨슈머는 전달을 at-least-once로 간주하고, 문서 ID를 키로 하는 멱등 upsert로 사실상 exactly-once를 만든다.

### 2. 왜 하이브리드 검색(벡터 + 전문)인가?

**답:** 금융 질의에는 의미 검색("Tesla에 대한 심리")과 키워드 검색("TSLA 10-K 공시")이 섞인다. 순수 벡터 검색은 정확한 티커 일치를 놓친다. **RRF(Reciprocal Rank Fusion)** 방식으로 결과를 결합한다.

### 3. 왜 프런티어 모델이 아니라 소형 모델인가?

**답:** 시간당 5만 질의에서 p95 3초를 맞추려면 빠르고 저렴한 합성이 필요하다. GPT-6 Luna(1M 토큰당 $0.10 / $0.50)로 충분하다. 정확도는 리랭커가 맡고, LLM은 이미 검증된 콘텐츠를 합성하기만 한다. 다른 공급사의 폴백은 Claude Haiku 5.5다. 100K 토큰까지의 프롬프트는 정가가 똑같이 $0.10 / $0.50이고 이 프롬프트는 약 4K이므로, 장애 조치가 일어나도 요금이 바뀌지 않는다. 다른 폴백을 쓰려면 가격부터 계산한다. Gemini 4 Hydrogen 같은 중급 모델($1.50 / $7.50)은 아래 생성 항목을 월 약 $6K에서 약 $91K로 끌어올리며, 이는 출력으로 과금되는 사고 토큰을 뺀 수치다.

주의할 점이 두 가지 있다. 두 모델 모두 답하기 전에 사고 토큰을 쓸 수 있으므로 기본값을 확인하고, 품질을 유지하는 가장 낮은 추론 effort나 사고 수준으로 설정한다. 그러지 않으면 사고 시간이 지연 예산을 잠식한다. 또한 공급사 수치를 인용하지 말고 자체 프롬프트로 첫 토큰까지의 시간과 초당 토큰 수를 측정한다. 피크에 p95가 여전히 밀리면 유료 속도 티어(OpenAI의 Fast 티어는 지원 모델에서 2배 과금)를 대안과 비교해 본다. 모든 질의를 더 큰 모델로 옮기는 것보다 저렴한 경우가 많다.

---

## 최신성 요구사항 처리

이 문제에서 가장 어려운 부분은 색인이 최근 5분 이내 데이터를 반영하도록 보장하는 것이다.

**해법: TTL 기반 색인**

```python
# Each document gets a timestamp field
doc = {
    "content": "Tesla announces new factory...",
    "timestamp": datetime.now(UTC).isoformat(),
    "source": "Reuters",
    "ttl_hours": 24  # A sweeper job deletes points older than this
}

# Query filters to last N minutes (Qdrant Query API; the legacy search
# endpoint is gone from the REST schema as of Qdrant 1.19)
def search_recent(query: str, minutes: int = 60, limit: int = 50):
    cutoff = datetime.now(UTC) - timedelta(minutes=minutes)
    return qdrant.query_points(
        collection_name="market_docs",
        query=embed(query),
        query_filter=models.Filter(must=[
            models.FieldCondition(key="timestamp", range=models.DatetimeRange(gte=cutoff))
        ]),
        limit=limit,
    ).points
```

`timestamp`에 datetime 페이로드 인덱스를 만든다. 인덱스가 없으면 Qdrant가 범위 필터를 평가하려고 페이로드를 읽어야 하므로, 컬렉션이 커질수록 시간 필터 질의가 느려진다.

---

## 비용 분석

장중(하루 약 10시간, 거래일 22일) 시간당 질의 5만 건을 가정한다. 월 약 1,100만 질의이고, 질의마다 입력 약 4K와 출력 약 300토큰을 쓴다.

| 컴포넌트 | 월 비용 (시간당 50K 질의) |
|-----------|-----------------------------------|
| Kafka (MSK) | $2,500 |
| Qdrant (관리형) | $1,800 |
| Elasticsearch | $2,000 |
| GPT-6 Luna (생성): 입력 44B × $0.10/1M + 출력 3.3B × $0.50/1M | $6,050 |
| 크로스 인코더 리랭킹 | $800 |
| **합계** | **월 $13,150** |

생성 항목은 정가와 프롬프트 캐싱 없음을 가정한다. 같은 질의가 24시간 내내 들어온다면(월 3,600만 건) 생성만 약 $19,800이다.

---

## 면접 후속 질문

**Q: 금융 데이터 환각을 어떻게 막는가?**

A: 세 겹이다. (1) LLM은 검색된 콘텐츠를 요약만 하고 사실을 생성하지 않는다. (2) 모든 주장이 출처 문서를 인용해야 한다. (3) 생성 후 검증기가 응답의 모든 숫자가 출처에 그대로 존재하는지 확인한다.

**Q: 뉴스가 몰릴 때 Kafka가 밀리면?**

A: 컨슈머 랙 모니터링으로 백프레셔를 구현한다. 랙이 2분을 넘으면 수집 쪽에서 샘플링으로 부하를 덜어낸다. 실시간 질의는 최근 한 시간 데이터만 담은 "recent" 색인을 조회하고, 배치 작업이 전체 색인을 채운다.

**Q: 누군가 X와 Reddit에 가짜 게시물을 쏟아부어 심리 분석 답변을 움직이려 한다. 무엇이 막는가?**

A: 검색을 공격 표면으로 다룬다. 답변 포이즈닝은 이미 일어나고 있다. 2026년 9월 한 보안 연구자는 게시물, PDF, 가짜 지원 페이지를 웹에 대량으로 뿌려 ChatGPT, Gemini, Google AI Overviews가 항공사와 은행의 사기 전화번호를 보여 주게 만든 피싱 캠페인을 보고했다. 방어책은 세 가지다. (1) 수집 시점에 출처 평판을 채점하고(계정 나이, 팔로워 그래프, 유사 중복 게시물의 급증 탐지) 필터 가능한 필드로 저장한다. (2) 한 답변에서 평판이 낮은 소셜 출처가 차지할 수 있는 비중에 상한을 두고 출처 구성을 보여 준다. (3) 숫자, 공시일, 연락처의 인용 출처로 소셜 게시물을 절대 허용하지 않는다. SEC 공시와 통신사 같은 1차 출처만 이런 정보를 뒷받침할 수 있다.

---

## 면접용 핵심 정리

1. **실시간 AI 검색에는 스트리밍 인프라가 필요하다**. 배치 ETL로는 안 된다
2. **하이브리드 검색(의미 + 키워드)이 순수 벡터보다 낫다**. 구조화된 도메인에서 특히 그렇다
3. **지연 예산이 모델 선택을 결정한다**: 합성에는 빠른 모델을 쓰고, 비싼 모델은 추론에 아껴 둔다
4. **최신성은 기능이 아니라 필터다**: 프롬프트가 아니라 색인 수준에서 구현한다
5. **최신 출처일수록 오염시키기 쉽다**: 출처 평판으로 가중치를 주고, 사실은 1차 출처에 묶어 둔다

---

*관련 챕터: [하이브리드 검색](../06-retrieval-systems/05-hybrid-search.md), [서빙 인프라](../04-inference-optimization/06-serving-infrastructure.md)*
