---
title: "사례 연구: AI 코드 어시스턴트"
sidebar_position: 4
description: 실시간 자동 완성·코드 생성·디버깅을 제공하는 프로덕션 코드 어시스턴트 — 지연 요구사항, 서비스 계층 분리, 컨텍스트 조립, 자체 호스팅 FIM 모델, 모델 공급사 중립성, 다단계 검증, 비용 분석.
---

:::info[출처 · 라이선스]
이 문서는 Om Bharatiya의 [AI System Design Guide](https://github.com/ombharatiya/ai-system-design-guide/blob/main/16-case-studies/04-code-assistant.md)(MIT License, © 2026 Om Bharatiya)를 한국어로 옮긴 **비공식 번역본**입니다. 번역·편집 책임은 SecureNomad에 있습니다. 전체 안내는 [소개 · 출처 · 라이선스](../index.md)를 참고하세요. 번역 기준: 원문 커밋 `f0d75cc`(2026-12-23).
:::

:::note[번역 주]
원문은 외부 자료로, 제품명·모델명·버전·가격·수치는 원문 표기를 유지합니다. 코드·머메이드·다이어그램은 원문 그대로 둡니다.
:::

# 사례 연구: AI 코드 어시스턴트

이 사례 연구는 실시간 제안, 코드 생성, 디버깅 지원을 제공하는 프로덕션 코드 어시스턴트 설계를 다룬다.

## 문제 정의

**회사:** IDE 확장을 만드는 개발자 도구 회사

**목표:**
- 개발자가 입력하는 동안 실시간 코드 완성
- 자연어로 여러 줄 코드 생성
- 코드 설명과 디버깅 지원
- 20개 이상 프로그래밍 언어 지원

**제약:**
- 완성 지연 &lt; 200ms (타이핑 흐름 유지)
- 생성 지연 &lt; 3초 (허용 가능한 멈춤)
- 보안: 코드가 고객 인프라 밖으로 나가지 않음 (엔터프라이즈 옵션)
- 비용: 대규모(개발자 수백만 명)에서도 지속 가능

---

## 요구사항 분석

### 기능 요구사항

| 기능 | 설명 | 지연 목표 |
|---------|-------------|----------------|
| 인라인 완성 | 현재 줄·블록 완성 | &lt; 200ms |
| 여러 줄 생성 | 주석에서 함수·클래스 생성 | &lt; 3초 |
| 코드 설명 | 선택한 코드 설명 | &lt; 5초 |
| 오류 수정 | 오류 수정안 제안 | &lt; 2초 |
| 리팩터링 | 개선안 제안 | &lt; 5초 |
| 문서화 | docstring 생성 | &lt; 2초 |

### 품질 요구사항

| 차원 | 목표 | 측정 방법 |
|-----------|--------|-------------|
| 수락률 | > 30% | 수락된 제안 / 표시된 제안 |
| 구문 정확성 | > 99% | 컴파일·파싱 성공 |
| 보안 | 취약점 0건 | SAST 스캔 통과율 |
| 관련성 | > 85% | 사용자 평가 |

---

## 아키텍처 설계

### 하이레벨 아키텍처

```
┌─────────────────────────────────────────────────────────────────┐
│                    CODE ASSISTANT ARCHITECTURE                   │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  ┌─────────────┐                                                │
│  │     IDE     │                                                │
│  │  Extension  │                                                │
│  └──────┬──────┘                                                │
│         │                                                        │
│         ▼                                                        │
│  ┌─────────────────────────────────────────────────────────┐    │
│  │                    GATEWAY / ROUTER                      │    │
│  │  ┌──────────┐  ┌──────────┐  ┌──────────┐              │    │
│  │  │ Debounce │  │  Auth    │  │ Feature  │              │    │
│  │  │          │  │          │  │  Flags   │              │    │
│  │  └──────────┘  └──────────┘  └──────────┘              │    │
│  └─────────────────────────┬───────────────────────────────┘    │
│                            │                                     │
│         ┌──────────────────┼──────────────────┐                 │
│         ▼                  ▼                  ▼                 │
│  ┌─────────────┐    ┌─────────────┐    ┌─────────────┐         │
│  │  Completion │    │ Generation  │    │ Explanation │         │
│  │   Service   │    │  Service    │    │  Service    │         │
│  │  (fast)     │    │ (quality)   │    │ (quality)   │         │
│  └──────┬──────┘    └──────┬──────┘    └──────┬──────┘         │
│         │                  │                  │                  │
│         └──────────────────┼──────────────────┘                 │
│                            ▼                                     │
│                    ┌─────────────┐                              │
│                    │   Model     │                              │
│                    │   Layer     │                              │
│                    └─────────────┘                              │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

아키텍처를 흐름으로 나타내면 다음과 같다. 서비스를 지연과 품질 기준으로 세 계층으로 나누고(완성은 200ms 미만, 생성과 설명은 품질 우선) 모두 하나의 모델 계층을 공유한다.

```mermaid
flowchart TD
    IDE[IDE Extension<br/>VS Code / JetBrains]
    IDE --> GW

    subgraph GW[Gateway / Router]
        DB[Debounce]
        AU[Auth]
        FF[Feature Flags]
    end

    GW --> CS[Completion Service<br/>fast: under 200ms]
    GW --> GS[Generation Service<br/>quality: 1-5s]
    GW --> ES[Explanation Service<br/>quality: 1-5s]

    CS --> ML[Model Layer]
    GS --> ML
    ES --> ML
```

### 컨텍스트 조립

```python
class CodeContextAssembler:
    """
    Assemble context for code completion.
    Challenge: Balance context richness with latency.
    """
    
    def __init__(self, max_tokens: int = 4000):
        self.max_tokens = max_tokens
    
    def assemble(
        self,
        cursor_position: dict,
        file_content: str,
        open_files: list[dict],
        project_context: dict
    ) -> str:
        context_parts = []
        remaining_tokens = self.max_tokens
        
        # Priority 1: Immediate context (before and after cursor)
        immediate = self.get_immediate_context(
            file_content, cursor_position, tokens=2000
        )
        context_parts.append(immediate)
        remaining_tokens -= count_tokens(immediate)
        
        # Priority 2: Related imports and definitions
        if remaining_tokens > 500:
            related = self.get_related_definitions(
                file_content, cursor_position, tokens=min(1000, remaining_tokens)
            )
            context_parts.append(related)
            remaining_tokens -= count_tokens(related)
        
        # Priority 3: Other open files (same module/package)
        if remaining_tokens > 500:
            other_files = self.get_relevant_open_files(
                open_files, cursor_position, tokens=remaining_tokens
            )
            context_parts.append(other_files)
        
        return self.format_context(context_parts)
    
    def get_immediate_context(
        self,
        content: str,
        cursor: dict,
        tokens: int
    ) -> str:
        lines = content.split("\n")
        cursor_line = cursor["line"]
        
        # Get lines before cursor (more important)
        before_ratio = 0.7
        before_tokens = int(tokens * before_ratio)
        after_tokens = tokens - before_tokens
        
        # Expand outward from cursor
        before_lines = lines[:cursor_line]
        after_lines = lines[cursor_line:]
        
        # Truncate to fit
        before_text = self.truncate_to_tokens(
            "\n".join(before_lines), before_tokens, from_end=True
        )
        after_text = self.truncate_to_tokens(
            "\n".join(after_lines), after_tokens, from_end=False
        )
        
        return f"{before_text}\n<CURSOR>\n{after_text}"
```

컨텍스트 조립은 우선순위에 따른 예산 배분이다. 모델은 4,000토큰 상한 안에 남은 것만 보므로 순서가 중요하다. 커서 주변 코드가 먼저이고(항상 들어감), 그다음이 관련 정의이며, 열려 있는 다른 파일은 예산이 남을 때만 넣는다.

```mermaid
flowchart TD
    Start[Cursor event<br/>budget = 4000 tokens]
    Start --> P1[P1: Immediate context<br/>2000 tokens before+after cursor<br/>70/30 split toward before]
    P1 --> R1{Remaining<br/>over 500}
    R1 -->|no| Final[Format context<br/>send to model]
    R1 -->|yes| P2[P2: Related definitions<br/>imports, types, callees<br/>up to 1000 tokens]
    P2 --> R2{Remaining<br/>over 500}
    R2 -->|no| Final
    R2 -->|yes| P3[P3: Other open files<br/>same module / package<br/>fill remaining budget]
    P3 --> Final
```

---

## 코드 생성 파이프라인

### 완성 서비스

키 입력 단위의 완성에 추론 모델은 맞지 않는다. 사고 토큰만으로 200ms 예산을 넘긴다. 인라인 완성은 직접 호스팅하는 소형 FIM(fill-in-the-middle, 중간 채우기) 모델로 처리하며, 이 방식은 "코드가 고객 인프라 밖으로 나가지 않는다"는 옵션도 충족한다.

```python
class InlineCompletion:
    """
    Sub-200ms FIM completions from a small self-hosted model inside the
    customer VPC. Served by vLLM (pin >= 0.35.0) with speculative decoding
    set at server start, e.g.
    vllm serve <checkpoint> --speculative-config '{"method": "eagle3", ...}'
    """
    def __init__(self, client):
        self.client = client   # OpenAI-compatible client for the in-VPC server
        self.model = "fim-8b"  # your FIM-tuned checkpoint of an Apache 2.0 base

    async def complete(self, prefix: str, suffix: str) -> str:
        resp = await self.client.completions.create(
            model=self.model,
            prompt=self.build_fim_prompt(prefix, suffix),  # sentinel tokens are model-specific
            max_tokens=64,
            temperature=0.0,
            stop=["\n\n"],
        )
        return resp.choices[0].text
```

**기반 모델과 라이선스.** 후보는 허용적 라이선스의 소형 모델이다. IBM Granite 4.2(3B·8B dense, Apache 2.0)나 Qwen4-35B-A3B(2026년 12월, Apache 2.0, 활성 파라미터 약 3B에 20B n-gram 테이블이 추가되며 이 테이블은 FP8에서 호스트 RAM 20.5GB를 쓴다. vLLM 레시피는 0.36 nightly 또는 전용 이미지를 요구한다)가 있다. 두 모델 카드 모두 FIM 품질을 보장하지 않으므로 FIM 튜닝 예산을 잡아야 한다. 호스팅형 FIM은 줄어드는 추세다. Mistral은 한 달 전 통지로 2026년 12월 31일 Codestral 25.08을 종료하며 대체 모델을 지정하지 않았다. 다만 Google Cloud에는 아직 `codestral-2`가 올라 있다.

벤치마크보다 라이선스를 먼저 읽어야 한다. Qwen3.8-Flash-Next는 Qwen Community License 1.0으로 배포되는데, 매출과 무관하게 모든 코딩 어시스턴트 사업에 별도 라이선스를 요구한다. 바로 이 제품이 여기에 해당한다.

서빙 쪽에서는 추측 디코딩이 Medusa 이후로 넘어갔다. vLLM은 v0.33.0(2026년 11월)에서 Medusa와 MLP speculator를 완전히 제거했으므로 예전 `medusa` 설정은 업그레이드 시 실패한다. 현재 vLLM은 EAGLE-3, MTP, 드래프트 모델, DFlash 방식을 지원하며, Inco AI는 Qwen3.8-27B에서 DFlash 2로 2.7~3.4배 속도 향상을 보고했다(공급사 발표). 고정 버전 0.35.0은 현재의 보안 하한선이다. 이 릴리스조차 치명적 취약점이 있고 업스트림 수정 버전이 없는 `orjson`을 설치하므로, 고객 VPC에 이미지를 배포하기 전에 [AI 스택 패치](https://github.com/ombharatiya/ai-system-design-guide/blob/main/12-security-and-access/03-patching-and-secure-defaults.md)(영문)를 확인한다.

### 생성 서비스 (에이전트형 리팩터링)

```python
class AgenticGeneration:
    """
    GPT-6.2 Sol for multi-file refactors, run as a tool-using agent
    (Responses API: the GPT-6.2 models do not call tools on Chat Completions).
    """
    async def refactor_module(self, folder_path: str):
        agent = CodingAgent(
            model="gpt-6.2-sol",
            effort="medium",  # start here and sweep; there is no "none" setting
            tools=["ls", "read_file", "write_file", "test_runner"],
        )
        
        # Agent explores codebase, understands dependencies, and applies fix
        return await agent.run(f"Refactor {folder_path} to use async/await.")
```

:::tip[프로덕션 선택 (2026년 12월)]
IDE 안의 에이전트형 리팩터링 기본값은 GPT-6.2 Sol($2 / $10)이다. 작업을 저렴하게 끝내기 때문이다. tbench.ai Terminal-Bench 4.1 리더보드(2026년 12월 16일 확인, 모두 max effort, 330회 시행)에서 61.52%를 기록했고 실행 비용은 $349였다. Claude Sonnet 5.5는 63.94%에 $7,334, Claude Opus 5.5는 65.76%에 $4,719, GPT-6.3 Astra는 68.18%에 $1,653이다. 95% 신뢰구간의 반폭이 2~3점이므로 상위권의 점수 차이는 작지만 비용 차이는 작지 않다. 어려운 작업은 effort를 명시해 GPT-6.3 Astra로 올린다. Claude 스택으로 만든다면 Opus 5.5에서 시작한다. max effort에서 Sonnet 5.5는 점수가 약간 낮은데 실행 비용은 더 들기 때문에, 자체 평가를 통과하는 더 낮은 effort에서만 쓴다.
:::

### 모델 공급사 전략

이제 엔터프라이즈 구매자는 어시스턴트 뒤의 모델이 누구 소유인지 묻고, 모델 공급사는 어시스턴트가 누구 소유인지 묻는다. Cursor(2026년 11월 30일 Grok Build로 이름 변경)는 2026년 8월 14일 SpaceX에 편입됐다. 2주 뒤 OpenAI는 이 제품에 모델 공급을 중단하겠다고 밝히며 차단 시점으로 11월 12일을 제시했다. 차단은 실제로 일어나지 않았다. OpenAI는 마감 당일 접근을 연장했고, 12월 2일 합의로 OpenAI 모델은 제품에 남으며 Astra 모델까지 접근이 확대될 예정이다. 그러나 석 달 동안 대표적인 코딩 제품이 특정 프런티어 모델 계열을 다음 분기에도 쓸 수 있을지 고객에게 답하지 못했다. 그래서 **모델 중립성은 제품 요구사항**이 되며, 이는 양방향으로 적용된다.

- 모든 모델 호출을 테넌트별 모델 허용 목록이 있는 게이트웨이로 보낸다. 그러면 엔터프라이즈가 코드 변경 없이 특정 공급사를 제외할 수 있고, 공급사를 잃어도 재작성이 아니라 라우팅 변경으로 끝난다. 평가 스위트는 최소 두 모델 계열에서 실행 가능하게 유지해, 강제로 교체하더라도 측정된 품질에서 출발하게 한다. 같은 게이트웨이가 코드를 VPC 안에 두는 테넌트도 처리한다. 이들의 생성·리팩터링 트래픽은 테넌트 소유의 Bedrock·Google Cloud·Foundry 계정에 있는 모델이나 자체 호스팅 오픈웨이트 모델로 보내고, 공급사의 공용 엔드포인트로는 보내지 않는다.
- 공급사별 데이터 사용·보존 조건을 테넌트 단위로 추적한다. 공급사가 트래픽을 활용하는 대가로 주는 할인은 반드시 명시적 동의(opt-in)여야 하고, 비용 구조가 그 할인에 의존해서는 안 된다. Meta는 2026년 12월 16일 종량제에서 Muse Spark `-contributor` ID를 제거했고, 해당 트래픽은 1M 토큰당 $0.10 / $0.20에서 $1.25 / $4.25로 올랐다. Google은 Gemini 4 Carbon과 Neon을 50% 할인하는 초대 전용 Contributor Tier를 운영한다.
- SOC 2 이상의 보증 질문을 예상한다. 새로 떠오르는 답 중 하나가 AIUC-1이다. 에이전트 전용 보안·안전·신뢰성 인증으로, 적대적 테스트로 심사하며 최소 분기별 테스트와 연간 심사를 거쳐야 유지된다(당시 이름의 Cursor가 2026년 8월 13일 인증 취득을 발표했다).

---

## 품질 보증

### 다단계 검증

검증기는 빠르게 실패하는 관문의 연속이다. 저렴한 검사(구문)를 먼저 실행해 강하게 차단하고, 비싼 검사(테스트 실행)는 마지막에, 컨텍스트가 허용할 때만 실행한다. 차단 단계에서 하나라도 실패하면 나머지는 건너뛴다.

```mermaid
flowchart TD
    G[Generated Code] --> SY[Stage 1: Syntax Check<br/>fast, blocking]
    SY -->|fail| RJ[Reject: syntax_error]
    SY -->|ok| SEC[Stage 2: Security Scan<br/>medium, blocking]
    SEC -->|critical| RJV[Reject: vulnerability]
    SEC -->|ok or warnings| TY[Stage 3: Type Check<br/>medium, advisory<br/>typescript / python]
    TY --> TST{Test context<br/>available}
    TST -->|yes| TR[Stage 4: Test Execution<br/>slow, optional]
    TST -->|no| PASS[Present to user<br/>with warnings]
    TR -->|pass| PASS
    TR -->|fail| WARN[Present to user<br/>with test-fail label]
```

```python
class CodeVerifier:
    """
    Verify generated code before presenting to user.
    """
    
    async def verify(self, code: str, language: str, context: str) -> VerificationResult:
        results = {}
        
        # Stage 1: Syntax check (fast, blocking)
        syntax_ok = self.check_syntax(code, language)
        if not syntax_ok:
            return VerificationResult(passed=False, reason="syntax_error")
        
        # Stage 2: Security scan (medium, blocking)
        security = await self.security_scan(code, language)
        if security.has_critical:
            return VerificationResult(passed=False, reason="security_vulnerability")
        results["security"] = security
        
        # Stage 3: Type check if applicable (medium)
        if language in ["typescript", "python"]:
            type_result = await self.type_check(code, context, language)
            results["types"] = type_result
        
        # Stage 4: Test execution if available (slow, optional)
        if self.has_test_context(context):
            test_result = await self.run_tests(code, context)
            results["tests"] = test_result
        
        return VerificationResult(
            passed=True,
            details=results,
            warnings=security.warnings if security else []
        )
    
    def check_syntax(self, code: str, language: str) -> bool:
        parsers = {
            "python": self.parse_python,
            "javascript": self.parse_javascript,
            "typescript": self.parse_typescript,
            # ... other languages
        }
        
        parser = parsers.get(language)
        if not parser:
            return True  # Cannot verify, assume OK
        
        try:
            parser(code)
            return True
        except SyntaxError:
            return False
    
    async def security_scan(self, code: str, language: str) -> SecurityResult:
        # Run static analysis
        if language == "python":
            result = await self.run_bandit(code)
        elif language in ["javascript", "typescript"]:
            result = await self.run_eslint_security(code)
        else:
            result = await self.run_semgrep(code, language)
        
        return result
```

### 수락률 최적화

```python
class AcceptanceOptimizer:
    """
    Learn from user acceptance patterns to improve suggestions.
    """
    
    def __init__(self):
        self.feedback_store = FeedbackStore()
    
    async def record_feedback(
        self,
        suggestion_id: str,
        accepted: bool,
        edited: bool,
        context_hash: str
    ):
        await self.feedback_store.record({
            "suggestion_id": suggestion_id,
            "accepted": accepted,
            "edited": edited,
            "context_hash": context_hash,
            "timestamp": datetime.now()
        })
    
    async def should_show_suggestion(
        self,
        suggestion: str,
        confidence: float,
        user_context: dict
    ) -> bool:
        # Historical acceptance rate for similar suggestions
        historical_rate = await self.get_historical_rate(
            user_context["user_id"],
            user_context["language"],
            confidence
        )
        
        # Threshold based on user preferences
        threshold = user_context.get("suggestion_threshold", 0.3)
        
        # Only show if likely to be accepted
        return (confidence * historical_rate) > threshold
```

---

## 성능 최적화

### 지연 최적화

| 기법 | 효과 | 구현 |
|-----------|--------|----------------|
| 요청 디바운싱 | -50ms | IDE에서 150ms 디바운스 |
| 연결 풀링 | -30ms | 지속 HTTP/2 연결 |
| 모델 워밍업 | -100ms | 모델 사전 적재 |
| 추측 디코딩 | -40% | 드래프트 모델 + 검증 |
| 엣지 캐싱 | -80ms | 흔한 패턴을 CDN에 저장 |

### 캐싱 전략

```python
class CompletionCache:
    """
    Multi-level cache for completions.
    """
    
    def __init__(self):
        self.local_cache = LRUCache(max_size=10000)  # In-memory
        self.redis_cache = Redis()  # Distributed
    
    def get_cache_key(self, context: str) -> str:
        # Hash context for cache key
        # Include language and cursor position
        return hashlib.sha256(context.encode()).hexdigest()[:16]
    
    async def get(self, context: str) -> str | None:
        key = self.get_cache_key(context)
        
        # Check local first
        local = self.local_cache.get(key)
        if local:
            return local
        
        # Check distributed
        remote = await self.redis_cache.get(f"completion:{key}")
        if remote:
            self.local_cache.set(key, remote)
            return remote
        
        return None
    
    async def set(self, context: str, completion: str):
        key = self.get_cache_key(context)
        
        # Set in both caches
        self.local_cache.set(key, completion)
        await self.redis_cache.setex(
            f"completion:{key}",
            3600,  # 1 hour TTL
            completion
        )
```

---

## 결과와 지표

### 성능 결과

| 지표 | 목표 | 달성 |
|--------|--------|----------|
| 완성 지연 (p50) | &lt; 200ms | 145ms |
| 완성 지연 (p99) | &lt; 500ms | 380ms |
| 생성 지연 (p50) | &lt; 3초 | 2.1초 |
| 구문 정확성 | > 99% | 99.5% |
| 보안 (고위험 0건) | 100% | 99.8% |
| 수락률 | > 30% | 34% |

### 비용 분석 (2026년 12월)

| 요청 유형 | 가정 | 100만 요청당 비용 | 비고 |
|--------------|------------|----------------------|-------|
| **인라인 완성, 자체 호스팅 8B 모델** | 입력 약 2K / 출력 30, 200ms SLO 안에서 H100당 초당 약 15건 완성 | 약 $60 | H100은 GPU 시간당 $3.20(Silicon Data 지수, 2026년 12월 15일). 처리량은 직접 측정할 것. 키 입력 간 프리픽스 캐싱으로 높아진다 |
| **API 인라인 완성 (GPT-6 Luna)** | 같은 토큰, 1M당 $0.10 / $0.50 | 약 $215 | 자체 호스팅 풀이 포화될 때의 우회 경로. 코드를 VPC 안에 두는 테넌트는 사용 불가 |
| **여러 줄 생성 (Claude Sonnet 5.5)** | 입력 8K / 출력 500, 3초 예산을 지키려고 선행 사고 끔(`between_tools`) | 약 $21,000 | 요청당 $0.021. 약 1K 토큰을 사고하게 하면 약 $0.01와 수 초의 지연이 추가된다 |
| **에이전트형 리팩터링 (GPT-6.2 Sol)** | 입력 약 750K(캐시 적중 90%), 출력 약 6K | 약 $330,000 | 작업당 $0.33. 산출 근거는 [자율 코딩 에이전트의 비용 분해](07-autonomous-coding-agent.md) |

*혼합 비용(완성 98%, 에이전트형 리팩터링 2%)은 100만 요청당 약 $6,660이며 99% 이상이 에이전트 작업이다. 완성용 서버 비용은 반올림 오차 수준이고, 에이전트의 프롬프트 캐시 적중률이 곧 예산이다. 적중률이 50%면 같은 리팩터링이 약 $1.05로 세 배를 넘는다.*

---

## 면접 워크스루

**면접관:** "IDE용 AI 코드 어시스턴트를 설계하라."

**좋은 응답:**

1. **요구사항 명확화** (1분)
   - "완성과 생성의 지연 목표가 각각 얼마인가?"
   - "온프레미스 옵션이 있는 엔터프라이즈 배포인가?"
   - "엔터프라이즈 고객이 특정 모델 공급사를 제외하거나 특정 데이터 사용 조건을 요구하는가?"
   - "어떤 언어를 지원해야 하는가?"

2. **핵심 과제 파악** (1분)
   - "핵심 긴장은 지연 대 품질이다. 완성은 타이핑 흐름을 위해 200ms 미만이어야 하지만, 좋은 코드에는 풍부한 컨텍스트와 검증이 필요하다."

3. **2계층 아키텍처** (3분)
   - "완성(속도)과 생성(품질)을 분리하겠다."
   - "완성: 소형 모델, 최소 컨텍스트, 추측 디코딩"
   - "생성: 프런티어 모델, best-of-N, 구문·보안 검증"

4. **컨텍스트 조립** (2분)
   - "컨텍스트가 결정적이다. 우선순위는 커서 주변 코드 > import·정의 > 열린 파일이다."
   - "완성은 속도를 위해 2K 토큰으로 제한한다."
   - "생성은 이해도를 높이기 위해 8K 이상을 쓸 수 있다."

5. **품질 보증** (2분)
   - "모든 제안은 구문 검사, 보안 스캔, 선택적으로 타입 검사를 거친다."
   - "생성에는 후보 8개의 best-of-N을 쓴다. 유효하지 않은 것을 거르고 채점해 선택한다."
   - "보안 취약점이 개발자에게 닿기 전에 잡는다."

6. **지연 최적화** (2분)
   - "IDE의 요청 디바운싱, 연결 풀링, 모델 워밍업"
   - "추측 디코딩으로 지연 40% 감소"
   - "흔한 패턴(import, 보일러플레이트) 캐싱"

---

## 참고 문헌

- GitHub Copilot Architecture: https://github.blog/
- Codestral (25.08은 2026년 12월 31일 종료): https://mistral.ai/news/codestral/
- CodeLlama: https://ai.meta.com/blog/code-llama-large-language-model-coding/
- OpenAI, "Our decision on Cursor following its acquisition by SpaceX" (2026년 8월 28일, 11월 12일·12월 2일 갱신): https://openai.com/index/our-decision-on-cursor-following-its-acquisition-by-spacex
- Cursor, "Cursor is now a part of SpaceX" (2026년 8월 14일): https://cursor.com/blog/joining-spacex

---

*다음: [콘텐츠 모더레이션 사례 연구](05-content-moderation.md)*
