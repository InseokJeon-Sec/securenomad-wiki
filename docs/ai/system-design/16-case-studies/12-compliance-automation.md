---
title: "사례 연구: 규제 컴플라이언스 자동화"
sidebar_position: 12
description: 제약사 마케팅 자료를 FDA 규정에 비춰 사전 심사하는 시스템 — 주장 추출, 규정 RAG, 보수적 플래그 전략, 경고장 선례 데이터베이스, 감사 추적, 이미지·비디오 처리, 비용 분석.
---

:::info[출처 · 라이선스]
이 문서는 Om Bharatiya의 [AI System Design Guide](https://github.com/ombharatiya/ai-system-design-guide/blob/main/16-case-studies/12-compliance-automation.md)(MIT License, © 2026 Om Bharatiya)를 한국어로 옮긴 **비공식 번역본**입니다. 번역·편집 책임은 SecureNomad에 있습니다. 전체 안내는 [소개 · 출처 · 라이선스](../index.md)를 참고하세요. 번역 기준: 원문 커밋 `f0d75cc`(2026-12-23).
:::

:::note[번역 주]
원문은 외부 자료로, 제품명·모델명·버전·가격·수치는 원문 표기를 유지합니다. 코드·머메이드·다이어그램은 원문 그대로 둡니다.
:::

# 사례 연구: 규제 컴플라이언스 자동화

## 문제

제약 회사는 모든 마케팅 자료가 **FDA 규정**을 준수하도록 해야 한다. 현재 법무 검토에는 자료당 2주가 걸린다. AI가 자료를 사전 심사해 문제를 플래그하고 법무 검토를 2일로 줄이기를 원한다.

**면접에서 주어진 제약:**
- "뭔가 잘못된 것 같다"가 아니라 구체적인 규정 조항을 인용해야 함
- 미탐(위반을 놓치는 것)은 허용되지 않음
- 오탐(과도한 플래그)은 20% 미만이어야 함
- 월 마케팅 자료 500건
- 규제 기관 점검을 위한 감사 추적 필수

---

## 면접 질문

> "제약 마케팅 자료를 검토하고 구체적인 규정 위반을 인용과 함께 식별하는 시스템을 설계하라."

---

## 솔루션 아키텍처

```mermaid
flowchart TB
    subgraph Intake["Document Intake"]
        DOC[Marketing Asset] --> PARSE[Parse Document<br/>Text + Images]
        PARSE --> CLAIMS[Claim Extraction]
    end

    subgraph Regulations["Regulation Knowledge Base"]
        FDA[(FDA Guidelines<br/>CFR Title 21)]
        PRECEDENT[(Previous Violations<br/>Warning Letters)]
        INTERNAL[(Internal Policy)]
    end

    subgraph Analysis["Compliance Analysis"]
        CLAIMS --> CHECK{For Each Claim}
        CHECK --> RETRIEVE[Retrieve Relevant<br/>Regulations]
        FDA --> RETRIEVE
        PRECEDENT --> RETRIEVE
        INTERNAL --> RETRIEVE
        RETRIEVE --> EVALUATE[Evaluate Compliance<br/>Claude Sonnet 5.5]
    end

    subgraph Output["Compliance Report"]
        EVALUATE --> ISSUES[Flag Issues]
        ISSUES --> CITE[Add Citations]
        CITE --> SEVERITY[Assign Severity]
        SEVERITY --> REPORT[Compliance Report]
    end
```

---

## 핵심 설계 결정

### 1. 컴플라이언스 검사 전에 주장 추출

**답:** 마케팅 자료는 내용이 빽빽하다. 문서 전체를 규정과 대조하는 것은 비효율적이다. 먼저 개별 **주장**을 추출한다.

```python
claims = extract_claims(document)
# Example output:
# [
#   {"text": "Reduces symptoms by 80%", "type": "efficacy", "location": "page 2, para 3"},
#   {"text": "No side effects reported", "type": "safety", "location": "page 3, header"},
#   {"text": "Recommended by doctors", "type": "endorsement", "location": "page 1, image"}
# ]
```

그런 다음 주장마다 관련 규정과 독립적으로 대조한다.

주장 목록은 도구 호출을 강제하지 말고 구조화된 출력(JSON 스키마)으로 생성한다. Opus 5.5, Sonnet 5.5, 그리고 Fable·Mythos 5.1과 5.2 모델에서는 `tool_choice`를 `any`나 특정 도구로 설정하면 HTTP 400이 반환되어, 이전 모델용으로 작성한 추출 코드가 깨진다(Haiku 5.5는 받아들이지만 사고를 건너뛴다).

### 2. 규정에는 왜 파인튜닝이 아니라 RAG인가?

**답:** 규정은 바뀐다. FDA는 매달 가이던스 문서를 갱신한다. 파인튜닝은 갱신할 때마다 재학습해야 한다. RAG를 쓰면 다음이 가능하다.
- 새 가이던스가 나오면 규정 색인을 즉시 갱신한다
- 검토마다 어떤 버전의 규정을 썼는지 추적한다(감사 추적)
- 법무 검토자에게 정확한 원문 구절을 보여 준다

### 3. 보수적 플래그 전략

**답:** 미탐(놓친 위반)은 재앙이고, 오탐(추가 검토)은 시간이 들 뿐이다. **임계값 계층**을 쓴다.

| 신뢰도 | 조치 |
|------------|--------|
| >90% 위반 | HIGH 심각도로 플래그 |
| 70-90% 가능성 | MEDIUM으로 플래그, 우려 사항 인용 |
| 50-70% 불명확 | LOW로 플래그, 모호함을 기록 |
| &lt;50% 준수 가능성 높음 | 플래그 없음, 감사용으로 기록 |

근거를 기록하지 않고 "준수"를 출력하는 일은 없다.

백분율은 모델이 스스로 적는 숫자가 아니라 라벨이 붙은 검토 사례로 보정한 값이어야 한다. 결정 모델은 확률을 저렴하게 제공할 수 있고, 검색된 규칙에 주장을 대조하는 이런 작업에서 가장 잘한다. 기준 자료가 없으면 관대한 심판이 된다. 2026년 12월 프리프린트(arXiv 2612.12159)에서 호스팅형 결정 모델 두 개는 틀린 답의 약 63%만 거부했고, 소형 추론 모델은 94%를 거부했다. 놓친 위반이 비싼 오류이므로, 결정 모델은 플래그를 추가하는 데 쓰고 단독으로 주장을 통과시키는 데는 쓰지 않는다.

---

## 선례 데이터베이스

규정은 모호한 경우가 많다. 과거의 FDA 경고장은 규칙이 실제로 어떻게 집행되는지 분명히 보여 준다.

```mermaid
flowchart LR
    subgraph Build["Precedent Index (Monthly)"]
        LETTERS[FDA Warning Letters] --> PARSE_V[Parse Violations]
        PARSE_V --> EMBED_V[Embed Violation Patterns]
        EMBED_V --> INDEX[(Precedent Vector DB)]
    end

    subgraph Query["At Review Time"]
        CLAIM[Marketing Claim] --> SEARCH[Search Precedent]
        INDEX --> SEARCH
        SEARCH --> SIMILAR[Similar Past Violations]
        SIMILAR --> CONTEXT[Add to LLM Context]
    end
```

**이것이 중요한 이유:** "임상적으로 입증된" 같은 주장은 규정만 보면 괜찮아 보일 수 있다. 그러나 구체적 임상 데이터 없이 이 표현을 쓴 회사를 FDA가 지적한 경고장이 5건 나온다면 위험 신호다.

---

## 감사 추적 요구사항

모든 결정은 추적할 수 있어야 한다.

```python
compliance_decision = {
    "claim_id": "claim_003",
    "claim_text": "No side effects reported",
    "decision": "VIOLATION",
    "severity": "HIGH",
    "regulation_cited": "21 CFR 202.1(e)(5)",
    "regulation_text": "Advertisements shall not contain claims that...",
    "precedent_cited": "Warning Letter 2023-FDA-04521",
    "reasoning": "Claim implies absolute safety, which contradicts...",
    "model_used": "claude-sonnet-5-5",
    "effort": "high",  # Record it: effort defaults change between model versions
    "timestamp": "2026-10-01T10:30:00Z",
    "reviewer_id": null,  # Filled when human reviews
    "final_decision": null  # Filled after legal review
}
```

---

## 이미지와 비디오 처리

제약 마케팅에는 시각적 주장(행복한 환자, 전후 비교 이미지)이 들어간다.

```mermaid
flowchart LR
    IMAGE[Marketing Image] --> VISION[Vision-LLM<br/>Claude Sonnet 5.5]
    VISION --> DESCRIBE[Image Description]
    DESCRIBE --> CLAIMS_V[Visual Claims Extraction]
    CLAIMS_V --> CHECK_V[Compliance Check]
```

**예:** 달리는 환자의 이미지는 효능을 암시한다. 관절염 약이라면 "이동성 개선" 주장을 임상시험이 뒷받침하는지 확인한다.

---

## 비용 분석

Claude Sonnet 5.5 정가(1M 토큰당 $2/$10) 기준이며, 출력으로 과금되는 `high` effort의 사고 토큰을 포함한다.

| 단계 | 자료당 비용 |
|-------|----------------|
| 문서 파싱 | $0.05 |
| 주장 추출 | $0.10 |
| 규정 검색 | $0.02 |
| 컴플라이언스 평가 (주장별, 평균 12개) | $1.44 |
| 이미지 분석 (평균 5장) | $0.50 |
| 보고서 생성 | $0.07 |
| **합계** | **$2.18** |

월 500건이면 **월 약 $1,090**이다(같은 분량의 법무 시간은 월 $50K 이상). 검토 SLA가 2일이므로 실시간 추론이 필요한 부분은 없다. 평가를 Batch API(Sonnet 5.5 기준 $1/$5)로 돌리면 모델 항목이 대략 절반이 된다. 이 규모에서는 가격이 아니라 라벨이 붙은 위반 세트에 대한 재현율로 모델을 고른다. 모든 모델 항목을 Claude Opus 5.5($4/$20)로 옮겨도 월 최대 약 $1,100가 늘 뿐이므로, Opus 5.5와 GPT-6.2 Sol을 비교 평가에 포함한다.

---

## 면접 후속 질문

**Q: 사람의 판단이 필요한 규정은 어떻게 처리하는가?**

A: 사람을 대체하지 않고 분류한다. 시스템은 신뢰도 점수와 함께 문제를 플래그한다. 신뢰도가 낮은 플래그는 선임 변호사에게 가고, 높은 신뢰도로 문제가 없는 항목은 상세 검토를 건너뛴다. 사람의 주의를 엣지 케이스에 집중시켜 2주 걸리던 검토를 2일로 줄인다.

**Q: FDA가 월중에 규정을 갱신하면?**

A: FDA RSS 피드와 연방 관보(Federal Register) 갱신을 감시하는 "Regulation Watch" 서비스를 둔다. 관련 갱신이 탐지되면 다시 색인하고, 영향을 받을 수 있는 최근 검토를 플래그한다.

**Q: 감사 때 AI의 추론을 규제 기관에 어떻게 설명하는가?**

A: 모든 결정에는 전체 추론 사슬이 들어 있다. 추출한 주장, 검색한 규정, 인용한 선례, 모델의 평가다. 모든 컴포넌트의 버전 번호와 함께 왜 그 결정이 내려졌는지 규제 기관에 정확히 보여 줄 수 있다.

---

## 면접용 핵심 정리

1. **주장 추출이 먼저다**: 복잡한 문서를 검토 가능한 단위로 나눈다
2. **선례 데이터베이스가 규정 본문만 쓰는 것보다 낫다**: 규칙이 어떻게 집행되는지가 중요하다
3. **고위험 도메인에는 보수적 임계값을 쓴다**: 정밀도가 아니라 재현율을 최적화한다
4. **감사 추적은 아키텍처다**: 첫날부터 설명 가능성을 고려해 설계한다

---

*관련 챕터: [RAG 기초](../06-retrieval-systems/01-rag-fundamentals.md), [가드레일 구현](../13-reliability-and-safety/01-guardrails.md)*
