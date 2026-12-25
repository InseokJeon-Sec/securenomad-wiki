---
title: "사례 연구: 대규모 콘텐츠 모더레이션"
sidebar_position: 5
description: 하루 1,000만 게시물을 처리하는 소셜 플랫폼의 AI 콘텐츠 모더레이션 — 4계층 분류 파이프라인, 인간 검토 큐, 회피 기법 방어, 출처 증명(provenance) 규제 대응, 비용 분석.
---

:::info[출처 · 라이선스]
이 문서는 Om Bharatiya의 [AI System Design Guide](https://github.com/ombharatiya/ai-system-design-guide/blob/main/16-case-studies/05-content-moderation.md)(MIT License, © 2026 Om Bharatiya)를 한국어로 옮긴 **비공식 번역본**입니다. 번역·편집 책임은 SecureNomad에 있습니다. 전체 안내는 [소개 · 출처 · 라이선스](../index.md)를 참고하세요. 번역 기준: 원문 커밋 `f0d75cc`(2026-12-23).
:::

:::note[번역 주]
원문은 외부 자료로, 제품명·모델명·버전·가격·수치는 원문 표기를 유지합니다. 코드·머메이드·다이어그램은 원문 그대로 둡니다.
:::

# 사례 연구: 대규모 콘텐츠 모더레이션

이 사례 연구는 매일 수백만 건의 게시물을 처리하는 소셜 플랫폼의 AI 기반 콘텐츠 모더레이션 시스템 설계를 다룬다.

## 문제 정의

**회사:** 일간 활성 사용자 5,000만 명의 소셜 미디어 플랫폼

**현재 상태:**
- 하루 게시물 1,000만 건
- 인간 모더레이터 500명
- 평균 검토 시간: 4시간
- 오탐률: 15%
- 사용자에게 도달하는 유해 콘텐츠: 2%

**목표:**
- 유해 콘텐츠 노출을 0.1% 미만으로 감소
- 우선순위 콘텐츠를 15분 안에 검토
- 오탐률을 5% 미만으로 감소
- 모더레이터를 선형으로 늘리지 않고 확장

---

## 요구사항 분석

### 콘텐츠 범주

| 범주 | 심각도 | 조치 | 지연 |
|----------|----------|--------|---------|
| CSAM(아동 성착취물) | 치명적 | 차단 + 신고 | 즉시 |
| 폭력·고어 | 높음 | 차단 + 검토 | &lt; 1분 |
| 혐오 발언 | 높음 | 차단 + 검토 | &lt; 5분 |
| 괴롭힘 | 중간 | 검토 + 경고 | &lt; 15분 |
| 스팸 | 중간 | 노출 순위 하향 | &lt; 1시간 |
| 허위 정보 | 중간 | 라벨 + 검토 | &lt; 1시간 |
| 성인 콘텐츠 | 낮음 | 연령 제한 | &lt; 1시간 |

### 정확도 요구사항

| 지표 | 목표 | 근거 |
|--------|--------|-----------|
| 재현율 (유해) | > 99% | 유해 노출 최소화 |
| 정밀도 | > 95% | 오탐 최소화 |
| 지연 (치명적) | &lt; 1분 | 확산 방지 |
| 지연 (일반) | &lt; 15분 | 자원 균형 |

---

## 아키텍처 설계

### 하이레벨 아키텍처

```
┌─────────────────────────────────────────────────────────────────┐
│                  CONTENT MODERATION PIPELINE                     │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  ┌─────────────┐                                                │
│  │   Content   │                                                │
│  │   Ingestion │                                                │
│  └──────┬──────┘                                                │
│         │                                                        │
│         ▼                                                        │
│  ┌─────────────────────────────────────────────────────────┐    │
│  │                   TIER 1: FAST FILTERS                   │    │
│  │  ┌──────────┐  ┌──────────┐  ┌──────────┐              │    │
│  │  │  Hash    │  │ Keyword  │  │  Known   │              │    │
│  │  │ Matching │  │ Blocklist│  │ Patterns │              │    │
│  │  └──────────┘  └──────────┘  └──────────┘              │    │
│  └──────────────────────────┬──────────────────────────────┘    │
│                             │                                    │
│         ┌───────────────────┼───────────────────┐               │
│         │ Blocked           │ Pass              │ Elevated      │
│         ▼                   ▼                   ▼               │
│  ┌─────────────┐    ┌─────────────────────────────────────┐    │
│  │   Block +   │    │          TIER 2: ML MODELS          │    │
│  │   Report    │    │  ┌────────┐  ┌────────┐  ┌────────┐│    │
│  └─────────────┘    │  │ Vision │  │  Text  │  │ Multi- ││    │
│                     │  │ Model  │  │ Model  │  │ modal  ││    │
│                     │  └────────┘  └────────┘  └────────┘│    │
│                     └──────────────────┬──────────────────┘    │
│                                        │                        │
│         ┌──────────────────────────────┼──────────────────┐    │
│         │ High Confidence              │ Low Confidence   │    │
│         ▼                              ▼                   │    │
│  ┌─────────────┐              ┌─────────────────────────┐ │    │
│  │ Auto Action │              │    TIER 3: LLM REVIEW   │ │    │
│  └─────────────┘              │  (nuanced cases)        │ │    │
│                               └────────────┬────────────┘ │    │
│                                            │               │    │
│                        ┌───────────────────┼──────────────┐│    │
│                        │ Confident         │ Uncertain    ││    │
│                        ▼                   ▼              ││    │
│                 ┌─────────────┐    ┌─────────────┐       ││    │
│                 │ Auto Action │    │   Human     │       ││    │
│                 └─────────────┘    │   Review    │       ││    │
│                                    └─────────────┘       ││    │
│                                                          ││    │
└──────────────────────────────────────────────────────────┘│    │
```

계층형 파이프라인을 의사결정 트리로 나타내면 다음과 같다. 각 계층은 저렴하게 결정할 수 없는 것만 위로 올린다. 백분율은 전체 게시물 대비 비중이다. 결정당 비용은 Tier 1에서 Tier 4까지 대략 1:50,000으로 벌어지므로, 라우팅을 제대로 하는 것이 단위 경제성을 좌우한다.

```mermaid
flowchart TD
    IN[Content Ingestion] --> T1{Tier 1: Fast Filters<br/>hash + keyword + pattern<br/>under 10ms, ~$0.00001}
    T1 -->|blocked: 5%| B1[Block + Report]
    T1 -->|pass or elevated: 95%| T2
    T2{Tier 2: Safety Classifiers<br/>self-hosted, text + image<br/>under 100ms, ~$0.0002}
    T2 -->|high confidence: 85%| AA1[Auto Action]
    T2 -->|low confidence: 10%| T3
    T3{Tier 3: LLM Review<br/>Gemini 4 Hydrogen<br/>under 3s, ~$0.005}
    T3 -->|confident: 9%| AA2[Auto Action]
    T3 -->|uncertain: 1%| HR[Human Review<br/>minutes, $0.50]
```

### 처리 계층

| 계층 | 방법 | 지연 | 결정당 비용 | 처리 범위 (전체 게시물 대비) |
|------|--------|---------|-------------------|-------------------------------|
| 1 | 해시·키워드·패턴 | &lt; 10ms | 약 $0.00001 | 5% 차단 |
| 2 | 자체 호스팅 안전 분류기 | &lt; 100ms | 약 $0.0002 | 85% 자동 결정 |
| 3 | LLM 검토 (Gemini 4 Hydrogen) | &lt; 3초 | 약 $0.005 | 10% 검토, 9% 결정 |
| 4 | 인간 검토 | 수 분 | $0.50 | 1% 에스컬레이션 |

---

## 분류 파이프라인

### Tier 1: 빠른 필터

```python
class FastFilters:
    """
    Immediate blocking for known harmful content.
    No false positives for matches.
    """
    
    def __init__(self):
        self.hash_db = PhotoDNADatabase()  # CSAM detection
        self.keyword_filter = KeywordBlocklist()
        self.pattern_matcher = RegexPatterns()
    
    async def filter(self, content: Content) -> FilterResult:
        # CSAM hash matching (highest priority)
        if content.has_media:
            hash_match = await self.hash_db.check(content.media_hashes)
            if hash_match:
                return FilterResult(
                    action="block_report",
                    reason="csam_hash_match",
                    confidence=1.0,
                    tier=1
                )
        
        # Keyword blocklist
        if content.text:
            keyword_match = self.keyword_filter.check(content.text)
            if keyword_match and keyword_match.severity == "critical":
                return FilterResult(
                    action="block_review",
                    reason=f"keyword_{keyword_match.category}",
                    confidence=0.99,
                    tier=1
                )
        
        # Pattern matching (phone numbers in suspicious context, etc)
        pattern_match = self.pattern_matcher.check(content.text)
        if pattern_match:
            return FilterResult(
                action="elevate",
                reason=f"pattern_{pattern_match.type}",
                confidence=pattern_match.confidence,
                tier=1
            )
        
        return FilterResult(action="continue", tier=1)
```

해시 매칭은 이미 알려진 이미지만 찾는다. 새로 만들어졌거나 AI로 생성된 CSAM에는 인간 검토 앞단의 분류기가 필요하다. `/v1/moderations`의 OpenAI `omni-moderation-csam-latest`(2026년 11월 16일, 무료, 승인된 조직 전용)는 CSAM 의심 신호와 AI 생성 CSAM 의심 신호를 따로 반환하며, 요청당 정지 이미지 한 장을 처리한다. 결정이 아니라 치명적 등급 큐의 순서를 정하는 데 쓴다. 이미 CSAM으로 알고 있는 자료는 절대 제출하지 않고 곧바로 신고 경로로 보낸다.

### Tier 2: 자체 호스팅 안전 분류기

```python
class SafetyClassifiers:
    """
    Cheap, fast, high volume: every post that clears Tier 1 lands here.
    An open multimodal safety model (for example Llama Guard 4 12B) plus
    in-house classifiers fine-tuned on your own policy labels, served on
    your GPUs. Escalate to Tier 3 only on low confidence.
    """
    async def classify(self, content: Content) -> dict:
        scores = await asyncio.gather(
            self.policy_model.score(text=content.text, images=content.images),
            self.spam_model.score(content),
            self.nsfw_vision_model.score(content.images),
        )
        verdict = self.combine(scores)  # per-category thresholds tuned on human labels
        return {"verdict": verdict.label, "confidence": verdict.confidence, "tier": 2}
```

### Tier 3: 뉘앙스를 보는 LLM 검토 (Gemini 4 Hydrogen)

```python
from google.genai import types

class NuanceReviewer:
    """
    Native multimodal review for the ~10% of posts the classifiers are unsure
    about: sarcasm, regional slang, text on a protest sign, meme context.
    The model reads text inside images, so no separate OCR call here.
    """
    async def review(self, content: Content, context: dict) -> dict:
        parts = [
            POLICY_PROMPT,
            content.text,
            *[types.Part.from_bytes(data=img, mime_type="image/jpeg") for img in content.images],
        ]
        response = await self.client.aio.models.generate_content(
            model="gemini-4-hydrogen",
            contents=parts,
            config=types.GenerateContentConfig(
                response_mime_type="application/json",
                response_schema=ReviewResult,
                thinking_config=types.ThinkingConfig(thinking_level="low"),
            ),
        )
        return json.loads(response.text)
```

**Tier 2와 3 사이에 시범 적용할 만한 더 저렴한 단계.** 결정 모델이 이제 텍스트뿐 아니라 미디어도 받는다. Gemini Decision 2(2026년 12월 15일, Gemini API의 `v1beta`)는 텍스트·이미지·오디오·비디오·PDF에 대한 예/아니요, 선택, 점수형 질문에 답하며, 입력 1M 토큰당 $0.10이고 출력 요금은 없다. 이 파이프라인의 입력 약 2.5K 토큰 기준으로 게시물당 약 $0.00025, Tier 3보다 약 20배 저렴하다. 따라서 요청 하나로 정책 범주마다 별도 질문을 던지고 불확실한 게시물만 LLM으로 보낼 수 있다.

모더레이션에만 해당하는 함정이 두 가지 있다. 첫째, Google 자체 입력 안전 필터가 요청 전체를 HTTP 400으로 거부하므로 가장 나쁜 콘텐츠가 바로 답 없이 돌아온다. 400은 통과가 아니라 에스컬레이션으로 처리한다. 둘째, 근거를 반환하지 않으므로 모더레이터나 이의 제기 담당자가 읽어야 하는 건은 여전히 Tier 3이 필요하다. 임계값은 인간 라벨에 맞춰 범주별로 정한다. [결정 모델과 결정 API](https://github.com/ombharatiya/ai-system-design-guide/blob/main/02-model-landscape/05-decision-models-and-decision-apis.md)(영문) 참고.

---

## 인간 참여 (Human-in-the-Loop)

### 검토 큐 관리

모든 콘텐츠는 제출부터 최종 상태까지 생애주기를 거친다. 이를 상태 기계로 표현하면 SLO가 구체화된다. 우선순위 레인마다 최종 상태까지의 목표 시간이 다르고, 이의 제기가 들어오면 다시 대기 상태로 돌아갈 수 있다.

```mermaid
stateDiagram-v2
    [*] --> Submitted : new post
    Submitted --> Tier1 : enter pipeline
    Tier1 --> Blocked : hash or keyword hit
    Tier1 --> Tier2 : pass or elevate
    Tier2 --> AutoAction : high confidence
    Tier2 --> Tier3 : low confidence
    Tier3 --> AutoAction : confident
    Tier3 --> CriticalQueue : CSAM or violence
    Tier3 --> HighQueue : hate speech
    Tier3 --> StandardQueue : other violation
    CriticalQueue --> HumanReview : SLO 15 min
    HighQueue --> HumanReview : SLO 1 hr
    StandardQueue --> HumanReview : SLO 24 hr
    HumanReview --> AutoAction : decision logged
    AutoAction --> [*]
    Blocked --> Appealed : user appeals
    AutoAction --> Appealed : user appeals
    Appealed --> AppealQueue
    AppealQueue --> HumanReview : SLO 7 days
```

```python
class ReviewQueueManager:
    """
    Prioritize and route content to human moderators.
    """
    
    def __init__(self):
        self.queues = {
            "critical": PriorityQueue(),  # CSAM, violence - human SLO 15 min
            "high": PriorityQueue(),      # Hate speech - human SLO 1 hour
            "standard": PriorityQueue(),  # Other violations - human SLO 24 hours
            "appeals": PriorityQueue()    # User appeals - SLO 7 days
        }
    
    async def enqueue(self, content: Content, result: ReviewResult):
        priority = self.calculate_priority(content, result)
        
        item = ReviewItem(
            content_id=content.id,
            content=content,
            ai_analysis=result,
            priority=priority,
            enqueued_at=datetime.now()
        )
        
        queue_name = self.get_queue(result.severity)
        await self.queues[queue_name].put(item)
        
        # Alert if critical
        if queue_name == "critical":
            await self.alert_moderators(item)
    
    def calculate_priority(self, content: Content, result: ReviewResult) -> float:
        priority = 0.0
        
        # Severity weight
        severity_weights = {"critical": 100, "high": 50, "medium": 20, "low": 5}
        priority += severity_weights.get(result.severity, 0)
        
        # Reach weight (viral content prioritized)
        priority += min(content.reach_score * 10, 50)
        
        # Confidence inverse (less confident = higher priority)
        priority += (1 - result.confidence) * 30
        
        return priority
```

### 모더레이터 인터페이스

```python
class ModeratorDecision:
    async def submit(
        self,
        moderator_id: str,
        content_id: str,
        decision: str,
        reason: str,
        notes: str = None
    ):
        # Record decision
        await self.store_decision({
            "content_id": content_id,
            "moderator_id": moderator_id,
            "decision": decision,
            "reason": reason,
            "notes": notes,
            "ai_recommendation": await self.get_ai_result(content_id),
            "decided_at": datetime.now()
        })
        
        # Execute action
        await self.execute_action(content_id, decision)
        
        # Update ML models with feedback
        await self.feedback_loop.record(
            content_id=content_id,
            ai_prediction=await self.get_ai_result(content_id),
            human_decision=decision
        )
```

---

## 적대적 견고성

### 회피 기법과 방어

| 회피 기법 | 방어 |
|-------------------|---------|
| 문자 치환 (h@te) | 정규화 + 유사 문자(homoglyph) 매핑 |
| 이미지 속 텍스트 | OCR 파이프라인 |
| 보이지 않는 문자 | 유니코드 정규화 |
| 맥락 조작 | 멀티턴 분석 |
| 인코딩된 콘텐츠 | 디코딩 파이프라인 |
| 적대적 이미지 | 견고한 비전 모델 |
| 진짜로 가장한 AI 생성 이미지 | 출처 메타데이터와 워터마크 탐지기 판독, 정책에 따라 라벨 |

### 방어 파이프라인

```python
class AdversarialDefense:
    def __init__(self):
        self.normalizer = TextNormalizer()
        self.ocr = OCRPipeline()
        self.decoder = ContentDecoder()
    
    def preprocess(self, content: Content) -> Content:
        processed = content.copy()
        
        # Normalize text
        if processed.text:
            processed.text = self.normalizer.normalize(processed.text)
            processed.text = self.decoder.decode_obfuscation(processed.text)
        
        # Extract text from images
        if processed.has_images:
            for image in processed.images:
                extracted_text = self.ocr.extract(image)
                if extracted_text:
                    processed.text = f"{processed.text}\n[IMAGE TEXT]: {extracted_text}"
        
        return processed
    
    def normalize(self, text: str) -> str:
        # Homoglyph normalization
        text = self.homoglyph_map(text)
        
        # Unicode normalization
        text = unicodedata.normalize("NFKC", text)
        
        # Remove zero-width characters
        text = re.sub(r"[\u200b-\u200f\u2028-\u202f]", "", text)
        
        # Leetspeak normalization
        text = self.leetspeak_decode(text)
        
        return text
```

### 출처 증명과 AI 생성 콘텐츠

2026년의 두 규제로 이 규모의 플랫폼에서는 콘텐츠 출처 증명(provenance)이 파이프라인 요구사항이 됐다.

| 규제 | 시점 | 파이프라인에 주는 의미 |
|------|--------|--------------------------------|
| 캘리포니아 AI 투명성법 (AB 2713으로 개정, 2026년 9월 30일 서명) | 대형 플랫폼 의무는 2027년 1월 1일부터 적용 | 출처 데이터와 디지털 서명을 탐지한다. 존재 여부와 콘텐츠를 만든 생성형 AI 시스템 또는 촬영 기기를 사용자에게 표시하고, 해당 데이터를 조회하거나 내려받게 한다. 업로드·배포·다운로드 과정에서 표준을 따르는 출처 데이터를 알면서 제거하지 않는다 |
| EU AI Act 제50조와 표시 실천강령(Code of Practice) | 2026년 8월 2일 시행. 이미 출시된 시스템의 유예 기간은 2026년 12월 2일 종료 | 생성기는 출력에 기계 판독 가능한 표시를 해야 한다. 자발적 강령은 서명 기관에 서명된 메타데이터와 눈에 띄지 않는 워터마크, 무료 탐지 도구를 요구한다(서명 기관의 경우 200토큰 미만 텍스트는 워터마크만 면제되고 표시 의무는 면제되지 않는다). 워터마크 탐지 상호운용성 기한은 2027년 2월 2일이다. 파이프라인이 읽을 수 있는 표시가 달린 업로드가 늘어날 것으로 예상된다 |

엔지니어링 측면의 결과는 이렇다. 수집 경로의 이미지·비디오 트랜스코더는 보통 메타데이터를 버리는데, 이제 출처 정보를 끝까지 전달해야 한다. 모더레이션 기록에는 탐지한 출처 정보를 분류기 판정과 나란히 저장한다. 출처 정보는 판정이 아니라 신호로 다룬다. 대부분의 콘텐츠는 애초에 표시된 적이 없으므로 메타데이터가 없다는 사실은 아무것도 증명하지 않는다.

플랫폼이 자체 이미지 생성기도 제공한다면, 동의 없는 사적 이미지와 CSAM 생성을 금지하는 AI Act 제5조가 2026년 12월 2일부터 적용된다. 적절한 안전장치가 없는 범용 생성기도 포함되며, 과징금은 최대 3,500만 유로 또는 전 세계 매출의 7%다. 집행위원회 지침은 아직 초안이고 2027년 1월 8일까지 의견을 받는다. 시행 첫날 앱 스토어와 검색 서비스에도 정보 요청이 발송됐으므로 생성뿐 아니라 배포도 적용 범위에 든다.

---

## 결과와 지표

### 성능 비교

| 지표 | 이전 | 이후 | 개선 |
|--------|--------|-------|-------------|
| 유해 콘텐츠 노출 | 2% | 0.08% | 96% 감소 |
| 검토 지연 (치명적) | 4시간 | 8분 | 30배 빠름 |
| 오탐률 | 15% | 4.2% | 72% 감소 |
| 모더레이터 효율 | 하루 50건 | 하루 200건 | 4배 증가 |

### 비용 분석 (2026년 12월, 게시물 1,000만 건 기준 1일)

| 컴포넌트 | 계산 | 일일 비용 | 비고 |
|-----------|-------------|------------|-------|
| Tier 1 필터 | 1,000만 × 약 $0.00001 | 약 $100 | CPU 해시·패턴 매칭 |
| Tier 2 분류기 | 950만 × 약 $0.00023 | 약 $2,150 | 피크 부하에 맞춘 자체 호스팅 H100 약 28대 상시 운영, GPU 시간당 $3.20(Silicon Data 지수, 2026년 12월 15일) |
| Tier 3 LLM 검토 | 100만 × 약 $0.005 | 약 $5,000 | Gemini 4 Hydrogen $1.50 / $7.50, 입력 약 2.5K(정책 프롬프트와 이미지) / 출력 약 150. 이 정도로 짧은 프롬프트는 Gemini 4의 캐싱 최소치 4,096토큰보다 작아 2027년 1월 12일 시작되는 캐시 쓰기 요금이 적용되지 않는다 |
| 인간 검토 | 10만 × $0.50 | 약 $50,000 | 모더레이터 500명 × 하루 200건 결정 |
| **합계** | | **하루 약 $57,000** | 인간 검토가 약 88% |

**왜 전부 LLM으로 보내지 않는가?** 게시물당 약 $0.005이면 1,000만 건 전체의 LLM 검토는 하루 약 $50,000로 인간 검토 예산 전체와 맞먹고, 모든 게시물에 수 초의 지연이 붙는다. Tier 2 분류기는 게시물당 비용이 약 20배 낮고 밀리초 단위로 답한다. 양쪽 가격이 모두 움직이므로 바뀔 때마다 비교를 다시 한다. H100 임대료는 2026년 11월 초부터 12월 중순 사이 약 8% 올랐고, Gemini 3.8 Flash는 2027년 1월 1일 두 배가 된다.

:::tip[프로덕션 관점]
네이티브 멀티모달 LLM은 이미지 속 텍스트를 직접 읽으므로 Tier 3에서 별도 OCR 단계가 필요 없다. Tier 1과 2 앞의 정규화와 OCR은 유지한다. 해시 목록, 키워드 필터, 소형 분류기는 이미지를 읽지 못하고, 이미지 속 텍스트를 이용한 회피는 바로 그 저렴한 계층을 노린다.
:::

---

## 면접 워크스루

**면접관:** "소셜 미디어 플랫폼의 콘텐츠 모더레이션 시스템을 설계하라."

**좋은 응답:**

1. **규모와 요구사항 명확화** (1분)
   - "물량은 얼마인가? 콘텐츠 유형은? 허용 가능한 오탐률은?"
   - "규제 요구사항이 있는가(CSAM 신고, GDPR, 2027년 1월부터 캘리포니아 AI 투명성법의 출처 표시)?"

2. **다계층 아키텍처** (3분)
   - "점점 정교해지는 캐스케이드를 쓰겠다."
   - "Tier 1: 해시 매칭, 키워드 필터 - 즉시, 확실"
   - "Tier 2: ML 분류기 - 빠르고 특화됨"
   - "Tier 3: LLM 검토 - 뉘앙스와 맥락 인식"
   - "Tier 4: 인간 검토 - 최종 판정"
   - "각 계층은 앞 계층이 처리하지 못한 것을 맡는다."

3. **우선순위가 핵심** (2분)
   - "유해 콘텐츠가 모두 같지는 않다. CSAM과 폭력은 즉시 조치가 필요하다. 혐오 발언은 우선 처리하되 즉시는 아니다. 스팸은 기다릴 수 있다."
   - "심각도, 도달 범위, 신뢰도에 기반한 우선순위 큐"

4. **인간 참여 설계** (2분)
   - "신뢰도가 낮은 결정과 이의 제기는 사람이 맡는다."
   - "AI가 약 99%를 자동 결정하므로 인간 검토량이 모더레이터 500명으로 감당 가능한 규모로 유지된다."
   - "피드백 루프: 사람의 결정이 ML 모델을 개선한다."

5. **적대적 견고성** (2분)
   - "사용자는 탐지를 피하려 한다. 방어책은 다음과 같다."
   - "난독화에 대한 텍스트 정규화"
   - "이미지 속 텍스트에 대한 OCR"
   - "회피가 진화함에 따른 지속적 모델 갱신"

6. **지표** (1분)
   - "1차: 유해 콘텐츠 노출률(목표 &lt; 0.1%)"
   - "2차: 오탐률(사용자 경험)"
   - "운영: 검토 지연, 모더레이터 처리량"

---

## 참고 문헌

- Meta Content Moderation: https://transparency.meta.com/
- Google Perspective API (종료 예정. 2026년 12월 31일 서비스가 끝나므로 새 의존성을 만들지 말 것): https://perspectiveapi.com/
- OpenAI Moderation: https://developers.openai.com/api/docs/guides/moderation

---

*다음: [실시간 AI 검색 사례 연구](06-real-time-search.md). 최신 모델 가격은 [LLM 가격 레퍼런스](../02-model-landscape/03-pricing-and-costs.md)를 참고한다.*
