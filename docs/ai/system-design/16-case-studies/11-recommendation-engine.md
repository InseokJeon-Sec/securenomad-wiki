---
title: "사례 연구: AI 기반 추천 엔진"
sidebar_position: 11
description: 사용자 5,000만 명 스트리밍 플랫폼의 추천 시스템 — 전통적 ML 순위화와 LLM 설명 생성의 분리, 설명 캐싱, 콜드 스타트, 개인화와 프라이버시, 200ms 지연 예산.
---

:::info[출처 · 라이선스]
이 문서는 Om Bharatiya의 [AI System Design Guide](https://github.com/ombharatiya/ai-system-design-guide/blob/main/16-case-studies/11-recommendation-engine.md)(MIT License, © 2026 Om Bharatiya)를 한국어로 옮긴 **비공식 번역본**입니다. 번역·편집 책임은 SecureNomad에 있습니다. 전체 안내는 [소개 · 출처 · 라이선스](../index.md)를 참고하세요. 번역 기준: 원문 커밋 `f0d75cc`(2026-12-23).
:::

:::note[번역 주]
원문은 외부 자료로, 제품명·모델명·버전·가격·수치는 원문 표기를 유지합니다. 코드·머메이드·다이어그램은 원문 그대로 둡니다.
:::

# 사례 연구: AI 기반 추천 엔진

## 문제

**사용자 5,000만 명**의 스트리밍 플랫폼이 협업 필터링과 LLM 생성 설명을 결합한 추천 시스템을 만들어야 한다. "Inception을 재미있게 보셨으니, 시간을 비트는 구조의 Tenet도 좋아하실 것 같습니다" 같은 설명이다.

**면접에서 주어진 제약:**
- 실시간 추천 (p95 200ms 미만)
- 추천마다 이유를 설명해야 함
- 신규 사용자를 위한 콜드 스타트 처리
- 프라이버시: 사용자 간 시청 기록이 새면 안 됨
- 일간 활성: 사용자 500만 명, 각각 추천 세트 10개 이상 조회

---

## 면접 질문

> "영화를 추천하면서 그 이유까지 자연어로 설명하는 시스템을 대규모로 설계하라."

---

## 솔루션 아키텍처

```mermaid
flowchart TB
    subgraph Offline["Offline Pipeline (Daily)"]
        HISTORY[(Watch History)] --> EMBED[User Embedding<br/>Matrix Factorization]
        CATALOG[(Content Catalog)] --> CONTENT_EMBED[Content Embeddings]
        EMBED --> CANDIDATES[Candidate Generation<br/>ANN Index]
    end

    subgraph Online["Online Serving (Real-Time)"]
        USER[User Request] --> FETCH[Fetch User Embedding]
        FETCH --> ANN[ANN Search<br/>Top 100 Candidates]
        ANN --> RERANK[Reranker<br/>Cross-Encoder]
        RERANK --> TOP10[Top 10 Results]
    end

    subgraph Explain["Explanation Generation"]
        TOP10 --> BATCH[Batch Explanation Request]
        BATCH --> LLM[GPT-6 Luna<br/>Cached Explanations]
        LLM --> RESPONSE[Recommendations + Reasons]
    end
```

---

## 핵심 설계 결정

### 1. 왜 전부 LLM으로 하지 않는가?

**답:** 규모의 경제성과 지연 때문이다. LLM으로 순위를 매기면 추천 세트마다 호출이 한 번 필요하다. 일간 활성 사용자 500만 명 × 10세트 = 하루 5,000만 호출이고, 호출마다 사용자 이력과 후보 설명 약 100개(입력 약 15K 토큰)를 싣는다. GPT-6 Luna(1M 토큰당 $0.10/$0.50) 같은 소형 모델이라도 호출당 약 $0.0016, 하루 약 $80K이며, 15K 토큰 프리필은 p95 200ms에 들어가지 않는다. 대신 다음과 같이 나눈다.

| 컴포넌트 | 역할 | 사용자당 하루 비용 |
|-----------|------|-------------------|
| 임베딩 조회 | 미리 계산한 벡터 가져오기 | $0.00001 |
| ANN 검색 | 후보 찾기 | $0.0001 |
| 크로스 인코더 리랭킹 | 상위 100개 채점 | $0.001 |
| LLM 설명 | 하루 설명 100개, 95%는 캐시, 빗나갈 때마다 GPT-6 Luna로 입력 약 500 + 출력 40토큰 | $0.0004 |
| **합계** | | **약 $0.0015** |

LLM은 순위가 아니라 마지막 설명에만 쓴다. 소형 모델에 캐시 적중률 95%면 설명은 더 이상 가장 큰 항목이 아니고, 크로스 인코더가 가장 크다. 일간 활성 사용자 500만 명 전체로 하루 약 $7.5K다.

### 2. 설명 캐싱

**답:** 설명 대부분은 캐시할 수 있다. "Inception을 보셨기 때문에"는 수천 명에게 적용된다. (content_pair, reason_type) 수준에서 설명을 캐시한다.

```python
cache_key = f"{source_movie}:{target_movie}:{reason_type}"
# Example: "inception:tenet:time_mechanics"

explanation = cache.get(cache_key)
if not explanation:
    explanation = generate_explanation(source_movie, target_movie, reason_type)
    cache.set(cache_key, explanation, ttl=86400)
```

캐시 적중률은 워밍업 후 85% 이상이다. 새 콘텐츠 쌍의 설명을 Batch API(GPT-6 Luna 정가의 50% 할인)로 오프라인에서 미리 생성해 두면 지연 예산에 필요한 95%까지 올라간다.

### 3. 콜드 스타트 처리

**답:** 신규 사용자는 협업 필터링에 쓸 이력이 없다. **하이브리드 접근**을 쓴다.

```mermaid
flowchart LR
    NEW_USER[New User] --> CHECK{Has History?}
    CHECK -->|No| CONTENT[Content-Based<br/>Preferences Survey]
    CHECK -->|Yes, <10 items| HYBRID[Hybrid:<br/>Content + Collaborative]
    CHECK -->|Yes, >10 items| COLLAB[Full Collaborative<br/>Filtering]
    
    CONTENT --> RECS[Recommendations]
    HYBRID --> RECS
    COLLAB --> RECS
```

---

## 개인화된 설명의 과제

설명은 일반적이지 않고 개인적으로 느껴져야 한다.

**나쁜 예:** "Tenet은 인기 있는 스릴러입니다."
**좋은 예:** "Inception의 기발한 구성을 재미있게 보셨으니, 같은 감독이 비슷한 시간 조작 퍼즐을 담은 Tenet을 추천합니다."

프롬프트에 사용자 맥락을 넣어 이를 구현한다.

```python
prompt = f"""
Generate a 1-sentence explanation for why this user would enjoy {target_movie}.

User context:
- Recently watched: {recent_movies}
- Preferred genres: {genres}
- Dislikes: {dislikes}

Source movie that triggered this recommendation: {source_movie}
Reason category: {reason_type}

Explanation:
"""
```

콘텐츠 쌍 수준의 캐시와 충돌하는 지점에 주의한다. 캐시된 텍스트는 그 사용자의 다른 작품을 언급할 수 없다. 개인화는 사용자 자신의 최근 이력에서 출발 영화를 고르는 데서 나온다(출발 영화는 캐시 키의 일부다). 위 프롬프트 같은 사용자별 문구는 가치가 높은 화면에만 생성하고 **공유 쌍 캐시에는 절대 쓰지 않는다**. 한 사용자가 최근 본 작품을 언급한 문장이 캐시되면 그 키에 닿는 모든 사람에게 제공되어 프라이버시 제약을 깨뜨린다. 사용자별로 캐시하거나, 아예 캐시하지 않는다.

---

## 지연 예산

| 단계 | 목표 | 실제 p95 |
|-------|--------|------------|
| 사용자 임베딩 조회 | 5ms | 3ms |
| ANN 검색 (상위 100개) | 20ms | 15ms |
| 크로스 인코더 리랭킹 | 50ms | 45ms |
| LLM 설명 (캐시됨) | 10ms | 8ms |
| LLM 설명 (캐시 미스) | 500ms | 450ms |
| **합계 (캐시 적중)** | **85ms** | **71ms** |
| **합계 (캐시 미스)** | **575ms** | **513ms** |

p95 200ms를 맞추기 위해 설명의 캐시 적중률을 95% 이상으로 유지하고, 새 콘텐츠 쌍의 설명은 비동기로 생성한다.

---

## 면접 후속 질문

**Q: LLM이 영화에 관한 사실을 환각하지 않게 하려면?**

A: LLM은 영화마다 구조화된 사실 시트(감독, 출연진, 주제, 수상 이력)를 컨텍스트로 받고, 그 시트의 정보만 쓸 수 있다. 생성 후에는 검증기가 주장을 카탈로그 메타데이터와 대조한다.

**Q: 사용자의 취향이 빠르게 바뀌면?**

A: **최근성 가중 임베딩 갱신**을 쓴다. 최근 시청에 예전 시청보다 3배의 가중치를 준다. 실시간으로 반응하기 위해 현재 세션의 행동을 담는 "세션 임베딩"을 유지하고 과거 임베딩과 섞는다.

**Q: 추천 알고리즘을 어떻게 A/B 테스트하는가?**

A: user_id를 해시해 사용자를 실험 버킷에 일관되게 배정한다. 버킷마다 후보 생성, 순위화, 설명 전략을 다르게 할 수 있다. 버킷별로 참여 지표(클릭률, 시청 시간, 건너뛰기 비율)를 추적한다.

---

## 면접용 핵심 정리

1. **LLM은 순위가 아니라 설명에 쓴다**: 규모에는 전통적 ML, 개인화에는 LLM
2. **적극적으로 캐시한다**: 콘텐츠 쌍의 설명은 사용자 간에 재사용할 수 있다
3. **콜드 스타트는 스펙트럼이다**: 신규 사용자 → 콘텐츠 기반, 이력 일부 → 하이브리드, 이력 충분 → 협업 필터링
4. **지연 예산에는 캐시 적중률 목표가 필요하다**: 지연 SLA에 맞춰 캐시를 설계한다

---

*관련 챕터: [시맨틱 캐싱](../08-memory-and-state/05-semantic-caching.md), [비용 최적화](../04-inference-optimization/07-cost-optimization-playbook.md)*
