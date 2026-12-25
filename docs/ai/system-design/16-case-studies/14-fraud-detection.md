---
title: "사례 연구: 실시간 사기 탐지"
sidebar_position: 14
description: 하루 1,000만 건 결제를 100ms 안에 판정하는 사기 탐지 시스템 — ML 점수와 규칙의 결합, 승인·에스컬레이션·거부 3방향 결정, LLM 설명 생성, 피처 사전 계산, 진화하는 사기 패턴 대응.
---

:::info[출처 · 라이선스]
이 문서는 Om Bharatiya의 [AI System Design Guide](https://github.com/ombharatiya/ai-system-design-guide/blob/main/16-case-studies/14-fraud-detection.md)(MIT License, © 2026 Om Bharatiya)를 한국어로 옮긴 **비공식 번역본**입니다. 번역·편집 책임은 SecureNomad에 있습니다. 전체 안내는 [소개 · 출처 · 라이선스](../index.md)를 참고하세요. 번역 기준: 원문 커밋 `f0d75cc`(2026-12-23).
:::

:::note[번역 주]
원문은 외부 자료로, 제품명·모델명·버전·가격·수치는 원문 표기를 유지합니다. 코드·머메이드·다이어그램은 원문 그대로 둡니다.
:::

# 사례 연구: 실시간 사기 탐지

## 문제

결제 처리 회사가 **하루 1,000만 건의 거래**를 처리한다. 사기 거래를 실시간으로 탐지해 완료되기 전에 차단하면서, 정상 고객을 불편하게 하는 오탐은 최소화해야 한다.

**면접에서 주어진 제약:**
- 결정 지연: 100ms 미만
- 오탐률: 0.1% 미만 (1,000건 중 1건)
- 거래가 플래그된 이유를 설명해야 함
- 규제상 7년간의 감사 추적 필요
- 사기 패턴이 끊임없이 진화함

---

## 면접 질문

> "신용카드 거래를 승인할지, 거부할지, 에스컬레이션할지 100ms 안에 결정하고 그 결정을 설명할 수 있는 시스템을 설계하라."

---

## 솔루션 아키텍처

```mermaid
flowchart TB
    subgraph Realtime["Real-Time Decision (< 100ms)"]
        TXN[Transaction] --> FEATURES[Feature Extraction]
        FEATURES --> ML[ML Ensemble<br/>XGBoost + Neural Net]
        ML --> SCORE{Fraud Score}
        SCORE -->|< 0.3| APPROVE[Approve]
        SCORE -->|0.3 - 0.7| ESCALATE[Escalate to Rules]
        SCORE -->|> 0.7| REJECT[Reject + Alert]
    end

    subgraph Rules["Rule-Based Escalation"]
        ESCALATE --> RULES[Business Rules<br/>Velocity, Geography]
        RULES --> DECISION[Final Decision]
    end

    subgraph Explain["Explanation Layer (async, off the 100ms path)"]
        REJECT --> LLM[GPT-6 Luna<br/>Explain Decision]
        LLM --> REASON[Human-Readable Reason]
    end

    subgraph Learn["Continuous Learning"]
        DECISION --> FEEDBACK[(Feedback DB)]
        FEEDBACK --> RETRAIN[Weekly Model Retrain]
        RETRAIN --> ML
    end
```

---

## 핵심 설계 결정

### 1. 왜 ML만이 아니라 ML + 규칙인가?

**답:** 순수 ML 모델은 블랙박스다. 규제 기관은 분쟁에 대비해 설명 가능한 결정을 요구한다. ML로 점수를 매긴 뒤 투명한 규칙으로 최종 결정을 내린다.

| 계층 | 역할 | 속도 | 설명 가능성 |
|-------|------|-------|----------------|
| ML 앙상블 | 복잡한 패턴 포착 | 10ms | 낮음 |
| 비즈니스 규칙 | 알려진 사기 유형 코드화 | 5ms | 높음 |
| 결합 | 양쪽의 장점 | 15ms | 중간~높음 |

규칙의 예로 "1시간 안에 서로 다른 국가에서 5건 이상 거래하면 차단"은 규제 기관에 설명할 수 있다.

### 2. 3방향 결정: 승인 / 에스컬레이션 / 거부

**답:** 승인과 거부의 이분법은 너무 거칠다. "회색 지대"(점수 0.3-0.7)는 규칙 기반 에스컬레이션으로 보내고, 고액 거래는 사람이 검토한다.

```python
def decide(transaction, fraud_score):
    if fraud_score < 0.3:
        return "APPROVE", None
    elif fraud_score > 0.7:
        # Return the decision now; the narrative is generated off the hot path
        enqueue_explanation(transaction, fraud_score)
        return "REJECT", "Model score above threshold"
    else:
        # Gray zone: apply business rules
        if check_velocity_rules(transaction):
            return "REJECT", "Velocity limit exceeded"
        if check_geography_rules(transaction):
            return "ESCALATE", "Unusual location"
        return "APPROVE", None
```

### 3. 설명에 왜 SHAP/LIME이 아니라 LLM인가?

**답:** SHAP 값은 "피처 X가 점수에 0.3만큼 기여했다"고 알려 준다. 고객과 규제 기관이 원하는 것은 "이 거래는 방문한 적 없는 국가의 새 기기에서 평소 구매액의 10배로 이루어져 플래그됐습니다"이다.

피처 중요도를 입력으로 자연어 설명을 생성한다. LLM 호출은 절대 100ms 결정 안에 넣지 않는다. 결정은 사유 코드와 함께 반환하고, 카드 소지자용 설명은 기록된 피처로 비동기 생성한다(1M 토큰당 $0.10/$0.50인 GPT-6 Luna 같은 소형 모델이면 모든 거절 건에 쓸 만큼 빠르고 저렴하다).

```python
prompt = f"""
Explain why this transaction was flagged as potentially fraudulent.

Transaction details:
- Amount: ${amount}
- Merchant: {merchant}
- Location: {location}
- Device: {device}

Top contributing factors:
1. {factors[0]['feature']}: {factors[0]['contribution']}
2. {factors[1]['feature']}: {factors[1]['contribution']}
3. {factors[2]['feature']}: {factors[2]['contribution']}

Write a 2-sentence explanation for the cardholder.
"""
```

사후 검사는 제공된 목록에 없는 요인을 언급하는 설명을 거부하고 템플릿 사유로 대체한다. 분쟁에서는 지어낸 사유가 일반적인 사유보다 나쁘기 때문이다.

---

## 속도를 위한 피처 엔지니어링

100ms 예산에서는 피처를 미리 계산해 두어야 한다.

```mermaid
flowchart LR
    subgraph Precomputed["Pre-Computed (Daily/Hourly)"]
        BATCH[Batch Pipeline] --> PROFILE[User Profiles]
        BATCH --> MERCHANT[Merchant Risk Scores]
        BATCH --> PATTERNS[Spending Patterns]
    end

    subgraph Realtime["Real-Time (Per Transaction)"]
        TXN[Transaction] --> VELOCITY[Velocity Features<br/>Redis Counter]
        TXN --> DEVICE[Device Fingerprint<br/>Cache Lookup]
        TXN --> GEO[Geolocation<br/>IP → Country]
    end

    PROFILE --> COMBINE[Combine Features]
    VELOCITY --> COMBINE
    DEVICE --> COMBINE
    GEO --> COMBINE
    COMBINE --> MODEL[ML Model]
```

**핵심 통찰:** 사용자 프로필(평균 지출, 자주 쓰는 가맹점, 주 활동 지역)은 오프라인에서 계산한다. 실시간으로는 거래별 피처만 더한다.

---

## 진화하는 사기 패턴 대응

사기범은 적응한다. 지난달의 모델은 이번 달의 공격을 놓친다.

```mermaid
flowchart TB
    subgraph Monitor["Continuous Monitoring"]
        LIVE[Live Transactions] --> COMPARE[Compare Predictions<br/>vs Actual Fraud Reports]
        COMPARE --> DRIFT{Drift Detected?}
    end

    subgraph Respond["Response"]
        DRIFT -->|Yes| ALERT[Alert Team]
        DRIFT -->|Yes| FALLBACK[Increase Rule Weight]
        ALERT --> INVESTIGATE[Investigate Pattern]
        INVESTIGATE --> NEW_RULE[Deploy Emergency Rule]
        INVESTIGATE --> RETRAIN[Trigger Model Retrain]
    end
```

**긴급 규칙**은 몇 분 안에 배포할 수 있다(설정 업데이트만 하면 된다). 모델 재학습은 며칠이 걸리지만 더 미묘한 패턴을 잡는다.

---

## 면접 후속 질문

**Q: 모델 지연이 급증하면 어떻게 하는가?**

A: **폴백 스택**이 있다. ML 모델이 50ms 안에 응답하지 않으면 규칙 기반 점수만 쓴다. 규칙은 가장 흔한 사기 패턴을 다룬다. 모든 시스템이 느리면 $10 미만 거래는 "기본 승인"한다.

**Q: 조직적인 사기 공격은?**

A: 사용자별뿐 아니라 전역 속도 카운터를 유지한다. 서로 다른 카드로 1분 안에 같은 무명 가맹점에 거래 100건이 몰리면, 개별 거래가 깨끗해 보여도 가맹점 단위 차단을 발동한다.

**Q: 사기 방지와 고객 경험의 균형은 어떻게 맞추는가?**

A: 차단된 정상 고객의 비율인 "insult rate"를 추적한다. 제품 팀마다 insult 예산이 있다. 사기 모델의 insult rate가 예산을 넘으면 임계값을 자동으로 완화하고 팀에 알린다. 충성 고객을 화나게 하는 것보다 사기를 조금 더 받아들이는 편이 낫다.

---

## 면접용 핵심 정리

1. **점수는 ML, 설명 가능성은 규칙**: 규제 도메인에서는 둘을 결합한다
2. **3방향 결정이 오탐을 줄인다**: 회색 지대는 추가로 살핀다
3. **가능한 것은 모두 미리 계산한다**: 실시간 예산은 결합에만 쓴다
4. **지속적 재학습이 필수다**: 사기 패턴은 매주 진화한다

---

*관련 챕터: [평가와 관측성](https://github.com/ombharatiya/ai-system-design-guide/tree/main/14-evaluation-and-observability)(영문), [신뢰성 패턴](../13-reliability-and-safety/03-reliability-patterns.md)*
