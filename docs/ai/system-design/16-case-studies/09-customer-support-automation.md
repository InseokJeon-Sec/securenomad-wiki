---
title: "사례 연구: AI 기반 고객 지원"
sidebar_position: 9
description: 월 200만 건의 문의를 처리하는 이커머스 고객 지원 AI — 자동·혼합·에스컬레이션 3단계 라우팅, 도구 기반 해결, 발송 전 안전 검사, 다국어 처리, 상담원 인계, 비용 분석.
---

:::info[출처 · 라이선스]
이 문서는 Om Bharatiya의 [AI System Design Guide](https://github.com/ombharatiya/ai-system-design-guide/blob/main/16-case-studies/09-customer-support-automation.md)(MIT License, © 2026 Om Bharatiya)를 한국어로 옮긴 **비공식 번역본**입니다. 번역·편집 책임은 SecureNomad에 있습니다. 전체 안내는 [소개 · 출처 · 라이선스](../index.md)를 참고하세요. 번역 기준: 원문 커밋 `f0d75cc`(2026-12-23).
:::

:::note[번역 주]
원문은 외부 자료로, 제품명·모델명·버전·가격·수치는 원문 표기를 유지합니다. 코드·머메이드·다이어그램은 원문 그대로 둡니다.
:::

# 사례 연구: AI 기반 고객 지원

## 문제

이커머스 회사가 **월 200만 건의 지원 티켓**을 처리한다. 티켓의 60%를 사람 개입 없이 자동으로 해결하고, 복잡한 문제는 전체 맥락과 함께 사람에게 넘기는 AI 시스템을 원한다.

**면접에서 주어진 제약:**
- 12개 언어로 24시간 운영
- 기존 Zendesk, Salesforce와 통합 필수
- 거짓 약속(환불, 배송일)을 하면 안 됨
- 상담원이 대화 중간에 이어받을 수 있어야 함
- 비용 목표: 해결된 티켓당 $0.05
- EU 고객에게는 AI와 대화 중임을 알려야 함 (EU AI Act 제50조, 2026년 8월 2일부터 적용)

---

## 면접 질문

> "'내 주문 어디 있나요?'는 자동으로 처리하지만 '사기로 고소하겠다'는 사람에게 올려야 한다는 것을 아는 고객 지원 AI를 설계하라."

---

## 솔루션 아키텍처

```mermaid
flowchart TB
    subgraph Intake["Ticket Intake"]
        TICKET[New Ticket] --> CLASSIFY[Intent Classifier<br/>GPT-6 Luna]
        CLASSIFY --> INTENT{Intent Type}
    end

    subgraph Routing["Smart Routing"]
        INTENT -->|Simple| AUTO[Auto-Resolution Path]
        INTENT -->|Complex| HYBRID[Hybrid Path]
        INTENT -->|Escalate| HUMAN[Immediate Escalation]
    end

    subgraph AutoResolve["Auto-Resolution"]
        AUTO --> TOOLS[Tool Calls<br/>Order API, FAQ DB]
        TOOLS --> DRAFT[Draft Response]
        DRAFT --> SAFETY[Safety Check]
        SAFETY -->|Pass| SEND[Send to Customer]
        SAFETY -->|Fail| HUMAN
    end

    subgraph HybridPath["Hybrid Resolution"]
        HYBRID --> AGENT_DRAFT[AI Drafts Response]
        AGENT_DRAFT --> QUEUE[Human Review Queue]
        QUEUE --> APPROVE{Approve?}
        APPROVE -->|Yes| SEND
        APPROVE -->|Edit| EDIT[Human Edits]
        EDIT --> SEND
    end
```

---

## 핵심 설계 결정

### 1. 3단계 라우팅 (자동 / 혼합 / 에스컬레이션)

**답:** 모든 티켓이 같지는 않다. 세 경로로 분류한다.

| 경로 | 기준 | 예 | 사람 개입 |
|------|----------|---------|-------------------|
| **자동** | 높은 신뢰도, 낮은 위험 | "내 주문 어디 있나요?" | 없음 |
| **혼합** | 중간 신뢰도 또는 중간 위험 | "환불받고 싶어요" | AI 초안 검토 |
| **에스컬레이션** | 법적 문제, 위협, VIP, 낮은 신뢰도 | "이건 사기야" | 사람이 전부 처리 |

### 2. 순수 생성이 아닌 도구 기반 해결

**답:** AI는 주문이 어디 있는지 "알지" 못한다. Order API 도구를 호출한다. 정확도에 결정적인 부분이다.

```python
@tool
def get_order_status(order_id: str) -> dict:
    """Retrieve real-time order status from OMS."""
    order = oms_client.get_order(order_id)
    return {
        "status": order.status,
        "shipped_date": order.shipped_at,
        "estimated_delivery": order.eta,
        "tracking_url": order.tracking_url
    }
```

LLM은 도구를 조율할 뿐 데이터를 지어내지 않는다.

### 3. 왜 발송 전에 안전 검사를 하는가?

**답:** 자동으로 해결된 티켓도 안전 필터를 거친다.

1. **약속 탐지**: "보장합니다", "지급하겠습니다" 같은 문장을 플래그한다
2. **감정 불일치**: 고객은 화가 났는데 AI가 즐거운 말투인 경우를 잡는다
3. **PII 유출**: 내부 메모나 다른 고객의 데이터가 나오지 않게 한다
4. **경쟁사 언급**: AI가 경쟁사를 추천하면 플래그한다
5. **연락처 허용 목록**: 초안의 모든 전화번호, URL, 결제 링크는 검증된 허용 목록과 일치해야 한다. 2026년 9월 한 보안 연구자는 가짜 지원 페이지와 PDF를 심어 ChatGPT, Gemini, Google AI Overviews가 항공사와 은행의 사기 고객센터 번호를 보여 주게 만든 피싱 캠페인을 보고했다. 공개 웹이나 고객이 제공한 텍스트를 검색하는 지원 봇도 같은 미끼를 그대로 옮길 수 있다

---

## 에스컬레이션 판단

가장 어려운 부분은 **언제** 에스컬레이션할지 아는 것이다. 여러 신호를 합친 신뢰도 점수를 쓴다.

```mermaid
flowchart LR
    subgraph Signals["Confidence Signals"]
        S1[Intent Confidence<br/>0.92] --> COMBINE
        S2[Sentiment Score<br/>Negative] --> COMBINE
        S3[Customer Tier<br/>VIP] --> COMBINE
        S4[Topic Risk<br/>Legal = High] --> COMBINE
    end

    COMBINE[Weighted Aggregation] --> SCORE{Final Score}
    SCORE -->|> 0.85| AUTO[Auto-Resolve]
    SCORE -->|0.5 - 0.85| HYBRID[Human Review]
    SCORE -->|< 0.5| ESCALATE[Immediate Escalate]
```

**의도 신뢰도를 어디서 얻는지가 중요하다.** LLM이 스스로 적는 숫자는 확률이 아니다. 결정 모델은 GPT-6 Luna의 입력 가격 수준에 출력 요금 없이 선택지마다 확률을 반환한다. 다만 여기에 맡기기 전에 "해당 없음" 답변을 시험해야 한다. 컨택센터 작업을 다룬 2026년 11월 프리프린트(arXiv 2611.22949)에서 결정 모델 9개 중 8개는 유효한 의도가 없는 요청의 6~27%만 잡아냈다. 라우터에서 놓친 "해당 없음"은 곧 잘못된 자동 답변이므로, 별도 지표로 측정하고 의도별로 임계값을 정한다. [결정 모델과 결정 API](https://github.com/ombharatiya/ai-system-design-guide/blob/main/02-model-landscape/05-decision-models-and-decision-apis.md)(영문) 참고.

**핵심 통찰:** VIP 고객은 간단한 질문을 해도 혼합 경로로 간다. 실수의 비용이 더 크기 때문이다.

---

## 다국어 지원

모델 12개를 따로 두지 않고, 번역 중간 단계도 없이 12개 언어를 처리한다.

```mermaid
flowchart LR
    INPUT[Customer Message<br/>Spanish] --> DETECT[Language Detection]
    DETECT --> PROCESS[Process natively<br/>multilingual LLM + tools]
    KB[(English knowledge base<br/>multilingual embeddings)] --> PROCESS
    PROCESS --> RESPONSE[Response in Spanish]
    PROCESS --> HANDOFF[Handoff summary<br/>for the human agent]
```

**왜 영어로 번역했다가 되돌리지 않는가?**

이 설계의 이전 버전은 프롬프트와 지식 베이스를 하나로 유지하려고 영어를 거쳤다. 현재의 소형 모델(GPT-6 Luna, Gemini 3.8 Flash, Claude Haiku 5.5)은 주요 언어를 직접 처리하므로, 이제 중간 번역은 아끼는 것보다 더 많은 비용이 든다. 턴마다 모델 호출이 두 번 늘고, 지연이 커지며, 에스컬레이션 로직의 감정 신호에 필요한 어조가 사라진다. 지식 베이스는 영어로 두고 다국어 임베딩 모델(Cohere Embed 5는 100개 이상 언어 지원)로 언어를 넘나들며 검색한다. 번역은 사람에게 필요한 곳에만 쓴다. 고객의 언어를 읽지 못하는 상담원을 위한 인계 요약이 그런 예다. 사용량이 적은 언어는 자체 평가 세트로 검증한다. 12개 언어의 품질이 고르지 않기 때문이다.

---

## 상담원 인계 (대화 중간)

사람이 이어받을 때는 전체 맥락이 필요하다.

```python
def handoff_to_human(conversation_id: str, agent_id: str):
    conversation = get_conversation(conversation_id)
    
    # Generate summary for human agent
    summary = llm.generate(f"""
    Summarize this conversation for a human agent:
    - Customer issue
    - What AI already tried
    - Why escalation happened
    
    Conversation:
    {conversation.messages}
    """)
    
    # Create handoff package
    return {
        "summary": summary,
        "customer_sentiment": conversation.sentiment,
        "attempted_solutions": conversation.tool_calls,
        "full_transcript": conversation.messages,
        "customer_tier": conversation.customer.tier
    }
```

에스컬레이션 사유는 라우팅 데이터일 뿐 아니라 제품 데이터로 다룬다. Anthropic이 자사 인바운드 영업 에이전트를 정리한 글(2026년 9월 30일, 공급사 발표)이 좋은 참고 자료다. 모든 대화는 세 가지 중 하나로 끝난다. 바로 결제, 전체 대화와 사유 설명을 붙인 영업 담당자 인계, 짧은 정보성 답변이다. Anthropic은 사람이 필요한 대화의 비율이 약 절반으로 줄었다고 보고한다. 인계 시점에 사유를 기록해야 에스컬레이션을 분석할 수 있다. 그 글의 실천법 두 가지는 그대로 적용할 수 있다. 목표 중심 지시가 세세한 규칙의 긴 목록보다 나은 결과를 냈고, 에이전트를 바꿀 때마다 버전으로 저장해 새 세션을 이전 버전으로 되돌릴 수 있게 했다.

---

## 비용 분석

2026년 12월 정가. 티켓당 약 3턴, 턴당 입력 약 4K 토큰을 가정한다.

| 컴포넌트 | 티켓당 비용 |
|-----------|-----------------|
| 의도 분류 (GPT-6 Luna, 1M당 $0.10 / $0.50) | $0.0001 |
| 도구 호출 (Order API, FAQ 검색) | $0.001 |
| 응답 생성 (GPT-6 Luna: 입력 3 × 4K, 추론 포함 턴당 출력 약 750) | $0.0023 |
| 안전 검사 (분류기와 GPT-6 Luna 1회) | $0.0005 |
| 인계 요약 번역 (상담원에게 필요할 때) | $0.0005 |
| **평균 합계** | **약 $0.0044** |

자동 해결률 60% 기준으로 **해결된 티켓당 약 $0.007**, 목표 $0.05를 크게 밑돈다. 월 200만 티켓에서도 모델 비용은 더 이상 제약이 아니다(토큰 비용 $10,000 미만). 돈은 에스컬레이션과 틀린 답변에서 나간다. 잘못된 환불 약속 한 번이 한 달 치 의도 분류 비용(약 $200)보다 클 수 있다. 남는 예산은 자동 경로를 더 쥐어짜는 대신 혼합 경로의 초안을 더 강한 모델(GPT-6.2 Sol이나 Claude Sonnet 5.5 같은 $2 / $10 모델)로 만드는 데 쓴다.

---

## 면접 후속 질문

**Q: AI가 계속 사과만 하고 실제로는 도움이 되지 않으면?**

A: "응답 발송"이 아니라 "해결 효과"를 추적한다. 고객이 같은 문제로 24시간 안에 다시 답하면 그 티켓은 "미해결"로 표시하고 해당 AI 패턴을 검토 대상으로 올린다. "어떤 표현이 고객의 재문의와 상관관계가 있는가?"도 매주 분석한다.

**Q: 사람과 통화하겠다고 고집하는 고객은 어떻게 처리하는가?**

A: 명시적 에스컬레이션 표현("사람과 얘기하고 싶다", "책임자 바꿔 달라")은 신뢰도 점수와 무관하게 즉시 인계한다. 에스컬레이션 요청에는 절대 반박하지 않는다.

**Q: 지원 AI를 탈옥시키려는 고객은?**

A: 입력 정제와 함께, 도구 범위로 좁힌 설계를 쓴다. 도구 출력을 요약하는 것도 자유 형식 생성이므로 시스템 프롬프트는 유출된다고 가정하고 비밀을 넣지 않는다. 실제 보호 장치는 도구가 인증된 고객 범위로 제한된다는 점(주문 도구는 그 고객의 주문만 읽을 수 있음)과 환불·계정 변경이 혼합 경로를 거친다는 점이다. 그래서 탈옥에 성공해도 나오는 것은 말이지 행동이 아니다. 시스템 프롬프트는 답변 품질을 위해 좁게 유지한다. "You help with order issues for [Company]. You cannot discuss other topics."

---

## 면접용 핵심 정리

1. **단계별 라우팅이 자동화와 위험의 균형을 맞춘다**: 모든 티켓을 자동으로 해결해서는 안 된다
2. **도구 기반 그라운딩이 환각을 막는다**: AI는 사실을 조회하지 생성하지 않는다
3. **신뢰도는 다차원이다**: 의도의 명확성 + 감정 + 고객 등급 + 주제 위험
4. **상담원 인계에는 맥락이 필요하다**: 대화 기록을 그대로 던지지 말고 요약한다
5. **에스컬레이션 사유는 제품 피드백이다**: 모든 인계의 이유를 기록하고 상위 사유부터 줄여 나간다

---

*관련 챕터: [인간 참여 패턴](../07-agentic-systems/08-human-in-the-loop-patterns.md), [가드레일 구현](../13-reliability-and-safety/01-guardrails.md)*
