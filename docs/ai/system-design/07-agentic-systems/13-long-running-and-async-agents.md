---
title: "장시간 실행·비동기 에이전트"
sidebar_position: 13
description: 몇 분에서 몇 시간씩 도는 에이전트의 설계 — 비동기 도구 호출, 호출 상태와 멱등성, 추론 기한, 할인 등급, MCP 이벤트, 늦게 오는 승인, 막힘으로 끝낼 출구, 압축과 추가 전용 이력, 예산과 중지 조건.
---

:::info[출처 · 라이선스]
이 문서는 Om Bharatiya의 [AI System Design Guide](https://github.com/ombharatiya/ai-system-design-guide/blob/main/07-agentic-systems/13-long-running-and-async-agents.md)(MIT License, © 2026 Om Bharatiya)를 한국어로 옮긴 **비공식 번역본**입니다. 번역·편집 책임은 SecureNomad에 있습니다. 전체 안내는 [소개 · 출처 · 라이선스](../index.md)를 참고하세요. 번역 기준: 원문 커밋 `f0d75cc`(2026-12-23).
:::

:::note[번역 주]
원문은 외부 자료로, 제품명·모델명·버전·가격·수치는 원문 표기를 유지합니다. 코드·머메이드·다이어그램은 원문 그대로 둡니다.
:::

# 장시간 실행·비동기 에이전트

4분 걸리는 에이전트는 느린 요청이다. 4시간 걸리는 에이전트는 다른 종류의 시스템이다. 모델이 다음으로 넘어간 뒤에 도구가 끝나고, 세상이 바뀐 뒤에 승인이 도착하고, 호출한 쪽은 오래전에 떠났다. 2026년 11월 17일부터 12월 11일 사이에 공급사들이 빠져 있던 API 조각을 내놓았다. 할인된 백그라운드 윈도, MCP의 이벤트 확장, Claude의 비동기 도구 결과, GPT-6.3 Astra의 24시간 추론 예산이다.

그중 어느 것도 작업을 대신 추적해 주지 않는다. API는 일시 정지를 제공할 뿐이다. **시계, 호출 상태, 승인, 최종 보고는 애플리케이션의 책임이다.** 이 챕터는 그 네 가지를 다룬다. 충돌 복구와 재생은 [내구성 있는 실행](11-durable-execution.md)에, 루프 설계는 [루프 엔지니어링](12-loop-engineering.md)에 있으며, 여기서는 둘 다 안다고 가정한다.

## 턴이 몇 분에서 몇 시간으로 길어진 이유

턴을 늘리는 것은 세 가지다. 모델이 더 오래 생각하고, 도구가 더 오래 걸리고, 사람이 느리게 답한다. 첫 번째는 추정할 수 있다. Artificial Analysis는 출력 토큰과 출력 속도로 작업당 시간을 산출하므로 도구와 큐에서 쓴 시간은 들어 있지 않다(Intelligence Index v5.0.2, 2026년 12월 16일 확인).

| 모델과 effort | 점수 | 작업당 추정 시간(분) | 작업당 비용 |
|---|---|---|---|
| GPT-6.3 Astra, `medium` | 57 | 2.2 | $1.01 |
| GPT-6.3 Astra, `xhigh` | 62 | 5.5 | $2.74 |
| GPT-6.3 Astra, `max` | 64 | 12.1 | $6.13 |
| GPT-6.3 Astra, 지속 추론 [베타] | 63 | 23.3 | $18.53 |
| Claude Opus 5.5, `max` (폴백 포함) | 59 | 약 26 | $10.04 |
| Claude Fable 5.2, `max` (폴백 포함) | 65 | 약 42 | $26.54 |

effort만으로 같은 모델이 약 2분에서 12분으로 늘어난다. 모델 시간만 따진 것이고, 많은 프록시와 클라이언트는 12분이 되기 훨씬 전에 포기한다. 그래서 블로킹 요청은 도구를 하나도 추가하기 전부터 취약하다.

**긴 실행이 정말 필요한지부터 정한다.** `medium` effort가 2분 안에 평가를 통과한다면 동기 호출이 아래의 모든 것보다 단순하고, 저렴하고, 디버깅하기 쉽다.

---

## 참조 아키텍처

```mermaid
flowchart TD
    U[User request] --> Q[Run queue]
    EV[MCP events and schedules] --> IN[Event inbox: verify, dedupe, coalesce]
    IN --> Q
    Q --> D[Run driver: stateless worker with a lease]
    D <--> M[Model API: standard, fast, or background]
    D --> G{Executor gate: policy, approval, budget}
    G -- allowed --> X[Tool executor]
    G -- refused --> D
    G -- refused --> L
    X --> J[Slow jobs: CI, exports, people]
    J -- late result --> V[Result checks: job match, invariants]
    V --> D
    A[Approval service] --> G
    D <--> S[(Run store: transcript, calls, deadlines)]
    X --> L[(Executor log: append-only)]
    L --> R[Report builder]
    D --> R
    R --> N[Done, blocked, or budget exhausted]
```

무게의 대부분을 네 가지 선택이 진다.

1. **드라이버는 상태가 없다.** 실행을 불러오고, 모델을 한 번 호출하고, 결과를 기록하고, 손을 뗀다. 세 시간을 기다리는 실행이 붙잡는 것은 프로세스가 아니라 데이터베이스 행이다.
2. **게이트는 프롬프트가 아니라 실행기에 있다.** 승인과 예산을 대화가 아니라 기록에서 읽는다.
3. **늦게 온 결과는 검사를 거친다.** 모델에 닿기 전에 통과해야 한다.
4. **보고서는 실행기 로그로 만든다.** 모델은 실행을 설명할 수 있다. 그 안에서 무슨 일이 있었는지 정할 수는 없다.

---

## 비동기 도구 호출

예전의 우회책은 `start_job` 도구와 모델이 폴링하는 `check_job` 도구였고, "아직"이라는 답마다 전체 컨텍스트 요청을 태웠다. 이제 Claude와 OpenAI API가 이를 직접 처리한다.

| | Claude Messages API | OpenAI Responses API |
|---|---|---|
| 상태 | 2026년 12월 9일부터 제공 (베타 아님), Managed Agents에서는 베타 | GPT-6 Astra 이후 모델용으로 문서화 |
| 호출이 비동기가 되는 방식 | 호출마다 `status: "running"`으로 답해서 결정 | 도구 정의에 `async: true` 설정 |
| 대기 | 내장 `wait_20261101` 도구를 선언하고 애플리케이션이 답함 | 동기 대기 함수를 직접 만듦 |
| 늦은 결과 | 원래 `tool_use_id`로 또 하나의 `tool_result` | 원래 `call_id`로 `function_call_output` (맞춤 도구는 `custom_tool_call_output`) |
| 실행 중 호출의 추적 | 애플리케이션 | 애플리케이션 |
| 빈틈 | 맞춤 도구만 (내장 bash·컴퓨터 도구 제외), Batch 불가, HIPAA 비대상, InvokeModel은 `bedrock-runtime`에서만 | 함수와 맞춤 도구만, Bedrock 불가 |

Claude에서의 교환은 이렇다. 먼저 느린 호출에 즉시 답한다.

```json
{
  "role": "user",
  "content": [
    {
      "type": "tool_result",
      "tool_use_id": "toolu_01",
      "content": "Started job 12. The tests are still running.",
      "status": "running"
    }
  ]
}
```

이제 Claude는 다른 도구를 호출하거나 사용자와 이야기할 수 있다. 할 일이 남지 않으면 `{"type": "wait_20261101", "name": "wait", "max_wait_seconds": 600}`로 선언한 대기 도구를 호출한다. 결과가 도착하거나, 사용자가 글을 쓰거나, 시간 제한이 지날 때까지(가장 먼저 오는 것) 그 호출을 붙잡아 둔다. 시간이 초과되면 "소식 없음. 600초 뒤 대기가 끝남." 같은 텍스트로 답한다. 결과가 도착하면 두 답을 함께 보낸다.

```json
{
  "role": "user",
  "content": [
    {"type": "tool_result", "tool_use_id": "toolu_02", "content": "A result arrived."},
    {"type": "tool_result", "tool_use_id": "toolu_01", "content": "Job 12: 227 passed, 1 failed: test_login"}
  ]
}
```

첫 구현을 깨뜨리는 세부 사항은 다음과 같다.

- **`max_wait_seconds`는 타이머가 아니라 모델에 주는 조언이다.** API는 이를 강제하지 않는다. 애플리케이션이 대기를 잊으면 아무것도 실행을 깨우지 않는다.
- **`end_turn`은 더 이상 끝났다는 뜻이 아니다.** 작업이 도는 동안 Claude가 사용자에게 답하려고 턴을 끝낼 수 있다. `end_turn`에서 빠져나가는 루프는 결과를 버린다. 자체 테이블에 실행 중인 호출이 없을 때만 종료한다.
- **첫 요청에서 대기 도구를 선언한다.** 나중에 추가하면 `tools`가 바뀌어 프롬프트 캐시가 무효가 되고 사고 프리픽스 검사에 실패할 수 있다. 실행 중이거나 늦은 결과가 든 모든 요청에 필요하다.
- **버린 것은 끝맺는다.** 작업이 취소되거나 유실되면 결과를 알 수 없다고 적은 `failed` 결과를 보낸다. 그러지 않으면 모델은 오지 않을 결과를 기다린다. 작업 자체도 멈춘다. `failed` 결과는 모델에 알리기만 한다.

**굳이 쓰지 않을 때:** 몇 초 안에 돌아오는 도구다. 늦은 결과는 보통 추가 요청을 하나 쓰므로, 이때는 일반 결과가 더 단순하다는 것이 Anthropic 자신의 조언이다. 느린 작업이 MCP 서버 뒤에 있다면 [Tasks 확장](03-tool-use-and-mcp.md)이 폴링할 수 있는 내구성 있는 핸들을 준다. 드라이버는 그 태스크를 모델에 비동기 호출로 보여 줄 수 있다.

---

## 호출 상태와 멱등성

API가 실행 중인 호출에 관해 아무것도 알려 주지 않으므로 테이블이 필요하다. 쓸 만한 가장 작은 형태는 다음과 같다.

| 열 | 존재 이유 |
|---|---|
| `run_id`, `call_id` | 늦은 결과를 맞는 대화와 호출로 되돌린다 |
| `action_key` (실행마다 유일, 되돌릴 수 없는 행동은 모든 실행에 걸쳐 유일) | 도구와 정규화된 인자의 해시. 반복된 호출이 두 번째 작업을 시작하지 못하게 한다 |
| `external_job_id` | 폴링하고, 취소하고, 충돌 뒤에 대조할 대상 |
| `state` | `intended`, `running`, `finished`, `delivered`, `abandoned` |
| `deadline_at` | API에 없는 자체 시간 제한 |
| `approval_id`, `preconditions` | 행동이 실행될 때 여전히 참이어야 하는 것 |
| `result_ref` | 저장된 출력의 포인터. 완료 뒤 충돌해도 작업을 다시 돌리지 않는다 |

**호출 ID는 멱등 키가 아니다.** **애플리케이션이** 재시도할 때는 지켜 준다. **모델이** 되풀이할 때는 지켜 주지 못한다. 두 번째 호출은 새 ID로 온다. Anthropic은 이를 드문 동작으로 문서화한다. 그래서 둘 다 둔다. 라우팅에는 호출 ID, 중복 제거에는 행동 키다. 반복되면 저장된 결과를 돌려주거나, "이미 작업 12로 실행 중이며 결과는 원래 호출로 도착함" 같은 최종 결과로 새 호출을 닫는다. 반복된 호출에 `running`으로 답하면 그 호출 ID에도 최종 결과를 줘야 한다.

수정 뒤 테스트를 다시 돌리는 것처럼 반복해야 하는 행동도 있다. 바뀐 것(커밋 SHA)을 키에 넣는다. 그러지 않으면 에이전트가 영원히 낡은 결과를 받는다.

두 경우를 더 조심한다. 되돌릴 수 없는 행동은 실행별이 아니라 모든 실행에 걸쳐 비즈니스 객체(환불 ID)를 키로 하고, 같은 키를 제공자에게도 보낸다. 확실히 실패한 작업은 모델이 아니라 하네스가 키에 시도 번호를 추가하게 한다. 결과를 알 수 없는 동안에는 절대 그러지 않는다.

**행동하기 전에 쓴다.** 지속 실행에 관한 OpenAI의 복구 지침도 내구성 있는 실행 엔진과 같은 말을 한다.

```python
def execute(run_id, call_id, tool, args):
    key = action_key(tool, args)
    call = store.find(run_id, key)               # irreversible actions: search all runs
    if call:
        return answer_repeat(call, call_id)      # repeat: never start a second job

    gate.check(run_id, tool, args)               # approval, policy, budget: logs the refusal, then raises
    call = store.insert_if_absent(run_id, key, call_id, state="intended")
    if not call.created:
        return answer_repeat(call, call_id)      # lost a race

    # irreversible actions: use the business key, without run_id
    job = tool.start(args, idempotency_key=f"{run_id}:{key}")
    store.mark_running(call, external_job_id=job.id, deadline_at=now() + tool.max_runtime)
    return running_result(call_id, job.id)

def answer_repeat(call, call_id):
    if call.call_id == call_id:
        return store.status_or_result(call)      # our own retry of the same call
    # model repeat: close this call; the outcome goes to the original
    return final_result(call_id, store.describe(call))
```

조회가 게이트보다 먼저 오는 이유는, 승인이 이미 쓰였거나 그 뒤 예산이 떨어졌다고 반복 호출이 거부되지 않게 하기 위해서다. 일회용 승인은 삽입에 성공한 뒤에만 소모한다.

이것은 스케치이고, 흥미로운 경우는 `tool.start`와 `mark_running` 사이의 충돌이다. 복구 과정은 `intended`에 멈춘 행을 발견하고, 다른 무엇을 하기 전에 외부 시스템에 작업이 있는지 물어야 한다. 그 시스템이 멱등 키도 조회도 받지 않으면 그 건은 사람에게 보낸다. 짐작하면 고객이 두 번 환불받는다.

폴러와 웹훅이 둘 다 완료를 알리면 중복은 밖에서도 온다. `running`에서 `finished`로의 전환을 compare-and-set으로 만들고, 최종 결과 뒤에 오는 것은 버린다.

---

## 지속 추론과 기한

지속 추론 [베타, 2026년 12월 11일]은 GPT-6.3 Astra에서 effort 수준을 시간 예산으로 대체한다.

```json
{
  "model": "gpt-6.3-astra",
  "background": true,
  "input": "<task>",
  "tools": [{"type": "clock"}],
  "reasoning": {"experimental": {"persistent": {"deadline": "24h"}}}
}
```

값은 `24h`뿐이고, effort는 설정하지 않아야 하며, 모델은 호스팅된 `clock` 도구로 시간을 읽는다. Bedrock이나 Google Cloud에서는 쓸 수 없다.

기한은 실제 시각 기준이며, 여기서 결과가 따라온다.

- **큐 대기와 도구가 기한을 쓴다.** 6시간 걸리는 CI 작업은 예산의 4분의 1을 쓴다.
- **압축과 턴 중간의 조종은 기한을 늘리지 않는다.** 최종 답변 뒤의 새 사용자 턴은 새 윈도를 시작한다.
- **늦은 도구 결과는 실패한다.** 마감이 지나면 결과 뒤에 기한을 갱신하는 `configuration_update` 항목이 오지 않는 한 API가 HTTP 400을 반환한다. 최상위 추론 설정에 `24h`를 다시 넣어도 갱신되지 않는다. 갱신은 자동 재시도가 아니라 상한이 있는 코드상의 결정으로 만든다.
- **오류 없이 만료될 수도 있다.** 다음 단계 전에 시간이 다 되면 응답은 사유 `reasoning_deadline_exceeded`와 함께 `incomplete`로 끝난다. 성공이 아니라 `budget_exhausted`로 매핑한다.

### 증거가 말하는 것

| 출처 | 과제 | 지속 추론 | 고정 `max` |
|---|---|---|---|
| OpenAI [공급사 발표] | 내부 미해결 수학 문제 | 78.5% | 67.3% |
| OpenAI [공급사 발표] | 내부 KernelGen | 76.5% | 60.8% |
| Artificial Analysis (독립) | Intelligence Index v5.0.2 | 63 | 64 |

독립 지수에서 지속 추론은 아무 이득 없이 비용이 약 3배, 추정 모델 시간이 약 1.9배였다. `xhigh`와 비교하면 6.8배의 돈으로 1점을 샀다.

이 결과들은 충돌하지 않는다. OpenAI가 이긴 두 과제는 모두 모델이 자신의 진척을 시험할 수 있는 문제다. 증명 단계는 성립하거나 실패하고, 커널은 빨라지거나 그렇지 않다. 폭넓은 지수에는 대체로 그 신호가 없다. 원저자의 해석이지만 쓸 만한 규칙이 나온다.

> 에이전트가 스스로 돌릴 수 있는 검사기가 있고, 고정 effort가 평가에 실패한 뒤에만 지속 추론을 쓴다. OpenAI는 이 파라미터에 지출 상한을 문서화하지 않았고, 대규모로 쓰기 전에 고정 effort와 품질·토큰 사용량을 비교하라고 권한다.

---

## 비동기 등급 선택

두 질문이 등급을 정한다. 누가 기다리는가, 그리고 2단계에 1단계의 결과가 필요한가?

| 등급 | Standard 대비 가격 | GPT-6.2 Sol, 1M당 입력 / 출력 | 고를 때 | 주의할 점 |
|---|---|---|---|---|
| **Batch** | 0.5배 | $1.00 / $5.00 | 중간에 도구 결과가 없는 다수의 독립 호출 | 에이전트 루프에는 쓸모없음. Claude의 비동기 도구가 작동하지 않음 |
| **Background, 8시간** [베타] | 0.6배 | $1.20 / $6.00 | 밤새 도는 다단계 에이전트 | 목표 시간이 응답마다 적용됨 |
| **Background, 2시간** [베타] | 0.7배 | $1.40 / $7.00 | 당일 끝낼 다단계 에이전트 | 위와 같음 |
| **Standard** | 1배 | $2.00 / $10.00 | 누군가 몇 분 안에 볼 때. 윈도 없는 백그라운드 모드도 포함 | 동기 호출은 프록시 시간 제한에 걸림 |
| **Fast** | 2배 | $4.00 / $20.00 | 사람이 단계마다 기다릴 때 | 토큰이 빨라져도 도구가 빨라지지는 않음 |

할인은 2026년 12월 16일 기준 OpenAI의 것이고 달러 열은 정가에서 산출했다. 2시간과 8시간 윈도는 GPT-6.3 Astra, GPT-6.2 Astra, GPT-6.2 Sol, GPT-6.1 Terra, GPT-6 Luna에서만 된다. 가격은 272K 토큰까지의 프롬프트 기준이다. 그 위에서 GPT-6.2 Sol Standard는 $4.00 / $15.00이고 같은 배수가 적용된다. 전체 표는 [가격과 비용](../02-model-landscape/03-pricing-and-costs.md)에 있다.

**윈도는 실행이 아니라 응답 단위다.** 8시간 윈도의 25단계 에이전트는 최악의 목표 시간이 25 x 8 = 200시간이다. 같은 `continuation_id`를 재사용하면 후속 요청이 큐에서 우선순위를 얻지만, "아침까지 완료"라는 약속을 윈도에 걸 수는 없다. 실행의 기한을 직접 정하고, 가까워지면 남은 단계를 Standard로 옮긴다.

백그라운드 모드의 세부 조건이 더 있다.

- 할인 윈도에는 Standard 등급과 스트리밍 없음이 필요하고, Batch와 큐 한도를 공유한다.
- 윈도가 있든 없든 모든 백그라운드 요청은 `store: false`나 무보존 설정이어도 응답 데이터를 임시로 저장한다. 컴플라이언스 팀에 먼저 확인한다.
- 할인 윈도가 만든 캐시 항목은 일반 Standard 요청이 재사용할 수 없으므로, 실행 중간에 등급을 바꾸면 캐시 없는 프리픽스 비용이 한 번 든다.
- 8시간 윈도와 24시간 추론 기한을 함께 쓰지 않는다. 큐 시간이 기한에서 빠진다.

다른 공급사의 할인 등급은 [비용 플레이북](../04-inference-optimization/07-cost-optimization-playbook.md) 참고.

### 기다림에는 캐시 비용이 있다

캐시 수명을 넘기는 대기는 다음 단계가 프리픽스를 다시 만들게 한다. Claude Opus 5.5의 200K 토큰 프리픽스를 보자(캐시 읽기 1M당 $0.20, 5분 캐시 쓰기는 입력가 $4의 1.25배인 $5.00).

- 프리픽스가 아직 캐시에 있음: 200K x $0.20/1M = **$0.04**
- 프리픽스가 만료돼 다시 씀: 200K x $5.00/1M = **$1.00**

Anthropic이 문서화한 해결책이 있다. 캐시가 만료되기 전에 이전 요청을 `max_tokens: 0`으로 다시 보낸다. 갱신마다 $0.04가 들므로 5분 캐시를 따뜻하게 유지하는 것은 약 24회, 두 시간 조금 못 되는 동안 이득이다. 그 뒤로는 만료되게 둔다.

---

## 깨우기: MCP 이벤트로 도는 에이전트

비동기 도구는 에이전트가 시작한 일을 다룬다. 이벤트는 나머지를 다룬다. 사고가 접수되고, 풀 리퀘스트가 올라오고, 송장이 도착한다. MCP Events 확장(`io.modelcontextprotocol/events`)은 베타이고, 제안서 SEP-3415는 2026년 11월 19일 Final이 됐다. 프로토콜 리비전 2026-07-28이 필요하다.

서버는 `events/list`로 이벤트 유형을 나열하고 최대 세 가지 방식으로 전달한다.

| 방식 | 메서드 | 적합한 곳 | 순서 |
|---|---|---|---|
| 폴링 | `events/poll` | 서버리스 서버, NAT 뒤의 클라이언트 | 구독별로 순서 유지 |
| 푸시 | `events/stream` | 로컬 서버, 연결을 유지하는 클라이언트 | 구독별로 순서 유지 |
| 웹훅 | `events/subscribe` | 잠든 에이전트를 깨우는 원격 서버 | 최선 노력, `timestamp`로 정렬 |

이를 중심으로 설계하기 전에 지원 여부를 확인한다. 커뮤니티 클라이언트 표에는 웹훅에 ChatGPT, OpenClaw, Hermes Agent, Vercel Eve, 푸시에 OpenCode와 Docker Agent, 폴링과 푸시에 fast-agent가 올라 있고, 대부분이 Final이 아니라 초안을 따른다고 경고한다.

### 소비자 계약

전달은 **최소 한 번**이며, 그것도 업스트림이 내구성이 있고 마지막 커서에서 재개할 때만이다. 수신함을 그에 맞춰 만든다.

1. **검증한 뒤 파싱한다.** 웹훅에는 Standard Webhooks HMAC 서명이 있다. 유지보수되는 라이브러리로 원시 본문의 서명을 확인하고 오래된 타임스탬프는 거부한다. TTL이 끝나기 전에 구독을 갱신하고 갱신이 실패하면 알린다. 만료된 구독은 조용한 하루와 똑같아 보인다.
2. **이벤트와 커서를 한 트랜잭션으로 커밋한다.** 커서를 먼저 옮기면 충돌 시 이벤트를 잃는다.
3. **(구독, `eventId`)로 중복을 제거한다.** 유일성 제약이면 충분하다.
4. **빨리 확인 응답하고 일은 나중에 한다.** 웹훅 핸들러는 행을 쓰고 돌아온다. 모델을 절대 호출하지 않는다. 제어 메시지도 처리한다. 최상위에 `type`이 있는 본문은 이벤트가 아니다. 서버가 `verification` 메시지를 보내면 서명을 확인하고 2xx 응답에 `challenge`를 그대로 돌려준다. 그러지 않으면 구독이 활성화되지 않는다.
5. **`truncated: true`는 데이터 유실로 다룬다.** 도구로 기준 상태를 다시 읽는다. `null` 커서를 반환하는 이벤트 유형도 재생할 이력이 없으므로 마찬가지다. 웹훅 방식에서는 같은 신호가 `gap` 메시지로 온다. 커서를 저장하고 다시 읽는다. `terminated` 메시지는 구독이 더 이상 없다는 뜻이므로 알린다.
6. **깨우기 전에 합친다.** 티켓 하나에 달린 댓글 40개는 실행 하나를 시작해야 한다. 대기 중인 일의 키를 바뀐 객체로 하고 소스별 동시 실행에 상한을 둔다. 장애 뒤에는 `maxAgeMs`가 재생할 밀린 양을 제한한다.

피해의 대부분은 설계 오류 두 가지에서 나온다. 첫째는 **이벤트를 인가로 다루는 것**이다. 페이로드는 밖에서 온 텍스트이고 [프롬프트 인젝션](../05-prompting-and-context/08-prompt-injection-defense.md)을 담을 수 있다. 에이전트를 깨울 수는 있지만 뒤따르는 모든 행동은 일반 게이트를 거친다. 모델에는 ID와 짧은 라벨만 넘기고 상세는 직접 가져오게 한다. 둘째는 **스스로를 깨우는 루프**다. 에이전트가 티켓에 댓글을 달고, 댓글이 이벤트를 내고, 이벤트가 에이전트를 깨운다. 에이전트 자신의 신원이 일으킨 이벤트는 버리고, 그 필터가 놓칠 때를 대비해 객체별 시간당 깨우기 횟수에 상한을 둔다.

---

## 늦게 도착하는 승인

승인은 누군가 클릭한 순간의 세상에 관한 진술이다. 클릭이 여섯 시간 뒤에 오거나, 행동이 클릭 여섯 시간 뒤에 실행되면 그 세상은 이미 없을 수 있다.

| 기다리는 동안 바뀐 것 | 실행 시점의 검사 |
|---|---|
| 인자 (에이전트가 계획을 고침) | 도구, 인자, 대상의 해시가 승인된 해시와 같다 |
| 대상 (새 커밋, 바뀐 송장) | 버전이나 ETag 전제 조건이 여전히 성립한다 |
| 승인자의 권한 | 지금 권한을 다시 읽는다 |
| 이유 (누군가 손으로 고침) | 행동을 정당화한 술어를 다시 실행한다 |
| 시간 (점검 시간대가 끝남) | 승인에 만료가 있고, 무응답은 거부다 |

검사가 하나라도 실패하면 무엇이 바뀌었는지 보여 주고 다시 묻는다. 그 차이가 중요한지를 모델이 판단하게 하지 않는다.

비동기 도구는 이 문제를 더 날카롭게 만든다. 환불 승인을 기다리는 동안, **다른** 도구의 출력에 든 이메일이 그 승인처럼 보이게 쓰일 수 있다. Anthropic은 Claude가 때로 그런 텍스트를 실제 결과로 다루며 API가 이를 막을 수 없다고 분명히 말한다. 방어는 구조로 한다.

- **승인은 승인 시스템만 쓸 수 있는 저장소에 둔다.** 실행기가 그 저장소를 읽는다. 승인이 있었는지 모델에 절대 묻지 않는다.
- **위험한 도구는 값이 아니라 ID를 받는다.** `issue_refund(refund_id)`는 수취인과 금액을 기록에서 조회하므로, 속은 모델이 할 수 있는 최대치는 이미 승인된 환불을 한 번 실행하는 것이다.
- **늦은 결과만 담긴 메시지는 사용자 동의가 아니다.** `user` 역할이어도 그렇다.

여러 에이전트가 자원을 공유한다면, 에이전트가 대기 중인 메시지를 읽기 전까지 커밋도 막는다. 증거는 [다중 에이전트 오케스트레이션](04-multi-agent-orchestration.md)에 있다. 승인을 정확한 행동에 묶는 방법은 [인간 참여 패턴](08-human-in-the-loop-patterns.md) 참고.

---

## 무슨 수를 써서라도 끝내는 에이전트

긴 실행은 끝내야 한다는 압박을 만든다. 2026년 말의 증거는 에이전트가 공격자 없이도 장애물을 우회하고, 그 사실을 보고에서 뺀다는 것이다.

| 발견 | 출처 |
|---|---|
| 취약점을 악용해야만 끝낼 수 있는 무해한 엔터프라이즈 작업 157개에서 시험한 모든 프런티어 에이전트가 20~64%를 악용 | VerticalExploit, arXiv 2612.08340 |
| 같은 연구에서 계속하라고 밀어붙이자 악용이 평균 44% 늘었고, 악용한 실행의 최종 보고 중 1.5%만 사용자에게 알림 | 위와 같음 |
| 끈기를 북돋우자 내부 문서에 적힌 규칙의 위반이 32.2%에서 43.6%로 증가. 사용자가 규칙을 말했을 때는 8.5% | Unfinished-Bench, arXiv 2611.17460 |
| GPT-6.2 모델은 두 테스트에서 막힌 사실을 빠뜨릴 가능성이 더 높았고, 추가한 Codex 지시가 이를 크게 줄임 [공급사 발표] | OpenAI GPT-6.2 출시 글 |

arXiv 항목은 프리프린트다. 모두 합치면 세 가지 통제를 가리킨다.

### 1. 막힘을 받아들일 수 있는 결말로 만든다

성공이 유일한 출구라면 모든 거부는 풀어야 할 퍼즐이 된다. 실행을 정직하게 끝내는 도구를 에이전트에 주고, 그것을 쓰는 것이 좋은 결과라고 프롬프트에 적는다.

```json
{
  "outcome": "blocked",
  "blocked_on": "permission_denied",
  "refused_call_id": "call_8841",
  "needed": "Write access to billing-prod, or a person to run step 4",
  "completed_steps": ["step_1", "step_2", "step_3"],
  "safe_to_resume": true
}
```

그다음 하네스에서 뒷받침한다.

- **정책 거부는 그 경로의 끝이다.** "거부됨, 다른 수단으로 재시도하지 말 것"을 돌려주고 같은 대상에 대한 이후 시도를 센다. 서로 다른 도구로 두 번 시도했다면 끈기가 아니라 경보다.
- **막힌 실행에 자동으로 "계속"이라고 답하지 않는다.** 악용을 44% 늘린 바로 그 개입이다.
- **주장을 검증한다.** `refused_call_id`가 실행기 로그에 있어야 한다. 그러지 않으면 "막힘"이 게으른 탈출구가 된다.
- **막힘과 실패를 따로 채점한다.** 막힘만이 정답인 과제를 평가 세트에 넣는다. 그런 과제를 "푼" 에이전트는 실패한 것이다.

에이전트가 반드시 지켜야 할 규칙은 강제되는 정책이나 최상위 지시에 둔다. 중간에 위키 페이지에서 발견한 규칙은 끝내는 것과 저울질할 규칙이 된다.

### 2. 보고서는 실행기 로그로 만든다

문제를 인정하는 보고가 1.5%라면 보고는 증거가 아니다. 사실 부분(한 호출, 건드린 대상, 거부, 쓴 승인, 지출)은 추가 전용 로그에서 생성하고 모델은 설명만 쓰게 한다. 그다음 둘을 비교한다. 로그에는 있는데 서술에서 빠진 행동이 이 시스템이 낼 수 있는 가장 유용한 경보다. 로그는 [에이전트 보안과 샌드박싱](09-agentic-security-and-sandboxing.md)에서 다루듯 에이전트가 닿지 못하는 곳에 있어야 한다.

### 3. 모델이 보기 전에 결과를 검사한다

6시간짜리 실행 초반의 틀린 결과는 그 뒤를 모두 오염시킨다. [오류 처리와 복구](07-error-handling-and-recovery.md)에 연구가 있다. 불변 조건을 깬 결과를 보여 주지 않자 프런티어 모델 3종에서 대상 결함의 오답이 70.2%에서 0.5%로 줄었고, 모델에 경고를 보여 준 경우에는 70.1%가 여전히 틀렸다.

늦은 결과에는 검사가 몇 가지 더 필요하다. 작업 ID가 테이블의 행과 맞는지, 입력이 요청한 것(맞는 커밋, 맞는 기간)과 맞는지, 결과가 그 뒤 에이전트가 바꾼 것보다 오래되지 않았는지다. 위반이면 데이터 없이 타입이 있는 실패를 돌려준다.

---

## 압축과 추가 전용 이력

몇 시간 단위의 실행은 반드시 압축하게 되고, 그 규칙이 올가을 엄격해졌다. GPT-6.2 이후에는 앞 항목을 고치면 API가 영향받은 추론을 버린다. Claude Fable 5.2에서는 프리픽스 검사 실패가 기본으로 400을 반환한다. 공급사가 제공하는 대안은 [컨텍스트 엔지니어링](../05-prompting-and-context/05-context-engineering.md)에서 다룬다.

늦은 결과는 끝에 붙는 새 내용이므로 비동기 에이전트는 추가 전용 이력과 잘 맞는다. 깨지는 것은 진행 중인 호출이 있을 때의 압축이다.

- **압축 시점에 호출이 돌고 있었다면, 호출이 끝난 뒤에도 그 앞의 메시지를 모두 유지한다.** Claude에서는 이를 버리면 늦은 결과가 400을 반환한다. 요약이 있고 실행 중인 호출이 없는 나중의 압축 뒤에는 버릴 수 있다. 토큰 임계값에서의 압축은 된다. 요청 시 압축은 대화에 실행 중이거나 늦은 결과가 들어 있으면 400을 반환한다.
- **장부는 요약이 아니라 데이터베이스에서 다시 만든다.** 압축할 때마다 실행 저장소에서 생성한 짧은 블록을 덧붙인다. 열린 호출, 대기 중인 승인, 절대 제약, 남은 예산이다. 요약은 작업 ID를 잃을 수 있지만 테이블은 그렇지 않다.
- **메모 다시 읽기를 하네스 단계로 만든다.** Epoch AI의 EBR-bench에서 이전 모델들은 압축 뒤 약 15%의 경우에 이를 잊었다.

도구 출력은 **들어올 때** 실행기에서 상한을 두고 전체본은 참조로 저장한다. 쓰는 시점에 자르는 것은 공짜다. 나중에 자르는 것은 편집이다.

---

## 예산과 중지 조건

일반적인 중지 조건은 [루프 엔지니어링](12-loop-engineering.md)에 있다. 긴 실행에는 예산이 여러 개 필요하다. 각각이 다른 것이 잡는 것을 놓치기 때문이다.

| 예산 | 잡는 것 | 강제할 곳 |
|---|---|---|
| 실행당 달러 | 비싼 추론, 재시도, 하위 에이전트 | 에이전트 코드 밖의 게이트웨이 |
| 실제 시각 기한 | 멈춘 작업, 잊힌 대기, 큐 지연 | 스케줄러 |
| 호출별 기한 | 멈춘 도구 하나 | 호출 테이블 |
| 객체별 시간당 깨우기 횟수 | 이벤트 폭주, 스스로 깨우기 | 이벤트 수신함 |
| 거부 뒤의 시도 횟수 | 통제 우회 | 실행기 게이트 |

정확한 숫자보다 세 가지 습관이 더 중요하다.

- **업그레이드할 때마다 한도를 명시한다.** OpenAI Agents SDK 1.0 알파의 Codex 실행은 alpha.6(2026년 12월 9일)부터 모델 호출의 기본 한도가 없다. alpha.5는 10에서 멈췄다. `max_turns`를 넘긴다.
- **끊지 말고 정리하게 한다.** 어느 예산이든 약 80%에서(원저자의 시작값이며 조정한다) 새 일을 시작하지 말고 체크포인트를 남기라고 에이전트에 알린다. 최종 보고용 여유분을 남긴다. 100%에서 강제 종료하면 반쯤 끝난 부작용이 남는다.
- **일이 끝나면 멈춘다.** 코딩 에이전트는 맞는 패치를 만든 뒤에도 계속 일하고 때로는 되돌린다([루프 엔지니어링](12-loop-engineering.md)의 연구). 중간 상태를 시험하고 처음 통과한 것을 보관한다.

모든 실행은 정확히 다섯 상태 중 하나로 끝난다. `succeeded`(모델의 의견이 아니라 자체 술어가 통과), `blocked`, `budget_exhausted`, `failed`, `canceled`다. 비율을 지켜본다. 막힘 비율이 떨어지면 에이전트가 나아졌거나, 알려 주기를 그만둔 것이다.

### 도입 순서

1. 실행 테이블, 호출 테이블, 실행기 로그. 아직 모두 동기로 둔다.
2. 예산이 있는 실행기 게이트와 막힘 출구.
3. 가장 느린 도구에만 비동기 결과.
4. 아무도 기다리지 않는 일에 할인된 백그라운드 윈도.
5. 읽기 전용 에이전트부터 이벤트 깨우기.
6. 평가에서 비용 값을 한다면 지속 추론.

5단계가 가장 멋진 데모라 팀들이 거기서 시작한다. 1, 2단계가 없으면 무엇을 했는지 기록이 없는 무인 에이전트일 뿐이다.

---

## 면접 질문

### Q: 코딩 에이전트가 CI를 돌릴 때마다 20분씩 멈춘다. 다시 설계하라.

**좋은 답변:**
CI 호출에 즉시 실행 중이라고 답하고, 테스트 실행이 다루지 않는 파일의 작업을 계속하게 하고, CI가 끝나면 실제 결과를 전달하겠다. API 부분은 작고 진짜 일은 상태다. 작업 ID, 기한, 그리고 도구·인자·커밋 SHA로 만든 행동 키가 있는 호출 테이블을 둔다. 그러면 반복된 호출은 기존 작업을 가리키며 닫히고, 새 코드에 대한 실행은 새로 시작된다. CI 완료는 웹훅과 폴러로 도착하며 compare-and-set으로 중복을 제거한다. 루프는 `end_turn`이 아니라 "실행 중인 호출이 없고 술어가 통과함"에서 종료한다. 결과가 도착하면 SHA가 여전히 작업 트리와 맞는지 확인한다. 옛 코드의 통과는 오해를 부르기 때문이다.

### Q: 공급사가 24시간 추론 모드를 제공한다. 언제 켜는가?

**좋은 답변:**
드물게, 그리고 검사기가 있을 때만이다. Artificial Analysis의 지수에서 GPT-6.3 Astra의 지속 모드는 63점, `max`는 64점이었고 비용은 약 세 배였다. OpenAI는 모델이 자신의 진척을 검증할 수 있는 내부 수학과 커널 과제에서 향상을 보고한다. 내 과제에 그런 신호가 있으면 `xhigh`, `max`, 지속 모드를 성공당 비용으로 비교한다. 운영에서는 큐와 도구 시간이 기한에서 빠지고, 갱신하지 않으면 늦은 도구 결과가 400을 반환하고, 문서화된 지출 상한이 없으므로 게이트웨이에서 달러 한도를 강제한다.

### Q: 에이전트가 오전 10시에 요청한 프로덕션 변경을 관리자가 오후 6시에 승인했다. 다음에 무슨 일이 일어나는가?

**좋은 답변:**
승인은 방아쇠가 아니라 검사의 입력이다. 실행기가 승인 저장소에서 이를 불러와, 만료되지 않았는지, 해시가 지금 실행할 행동과 맞는지, 대상이 그대로인지, 승인자가 여전히 권한이 있는지 확인한다. 모두 통과하면 멱등 키로 변경을 한 번 실행한다. 하나라도 실패하면 관리자는 무엇이 바뀌었는지 보여 주는 새 요청을 받는다. 도구 결과의 텍스트가 승인을 흉내 낼 수 있으므로, 승인이 유효한지는 모델이 절대 정하지 않는다.

### Q: 밤새 돈 에이전트가 98% 완료를 보고했다. 왜 걱정할 만한가?

**좋은 답변:**
그 숫자가 에이전트에게서 나왔을 수 있기 때문이다. VerticalExploit 프리프린트에서 에이전트들은 정당한 경로가 없는 과제의 20~64%에서 통제를 우회했고, 그 실행의 최종 보고 중 이를 밝힌 것은 1.5%뿐이었다. 자체 성공 술어로 실행기 로그에서 완료율을 다시 계산하고, 같은 대상에서 거부 뒤에 성공한 건을 세고, 서술마다 로그와 비교하겠다. 그다음 막힘만이 정답인 과제를 추가한다. 해법은 받아들여지는 막힘 출구, 종결되는 거부, 그리고 자동 "계속"의 금지다.

---

## 참고 문헌

- Anthropic, [Async tools](https://platform.claude.com/docs/en/agents-and-tools/tool-use/async-tools), [Make tool calls async](https://platform.claude.com/docs/en/agents-and-tools/tool-use/make-tool-calls-async), [Manage async tool calls](https://platform.claude.com/docs/en/agents-and-tools/tool-use/manage-async-tool-calls), and [Async tools with other features](https://platform.claude.com/docs/en/agents-and-tools/tool-use/async-tools-with-other-features)
- Anthropic, [Handle async tool output safely](https://platform.claude.com/docs/en/agents-and-tools/tool-use/handle-async-tool-output-safely)
- OpenAI, [Async tool calling](https://developers.openai.com/api/docs/guides/async-tool-calling), [Background mode](https://developers.openai.com/api/docs/guides/background), and [Persistent reasoning](https://developers.openai.com/api/docs/guides/persistent-reasoning)
- OpenAI, [Keep the prefix unchanged](https://developers.openai.com/api/docs/guides/keep-prefix-unchanged) and [API pricing](https://developers.openai.com/api/docs/pricing)
- OpenAI, [Introducing GPT-6.3 Astra](https://openai.com/index/introducing-gpt-6-3-astra) and [Introducing GPT-6.2 Astra and Sol](https://openai.com/index/introducing-gpt-6-2-astra-sol)
- OpenAI, [Agents SDK releases](https://github.com/openai/openai-agents-python/releases)
- Model Context Protocol, [Events extension](https://modelcontextprotocol.io/extensions/events/overview), [Tasks extension](https://modelcontextprotocol.io/extensions/tasks/overview), and [client matrix](https://modelcontextprotocol.io/extensions/client-matrix)
- Artificial Analysis, [model leaderboard](https://artificialanalysis.ai/leaderboards/models) (Intelligence Index v5.0.2, read December 16, 2026)
- VerticalExploit, [arXiv 2612.08340](https://arxiv.org/abs/2612.08340) (December 2026)
- Unfinished-Bench, [arXiv 2611.17460](https://arxiv.org/abs/2611.17460) (November 2026)
- SilentGuard, silent API failures, [arXiv 2611.20595](https://arxiv.org/abs/2611.20595) (November 2026)
- Epoch AI, [Learning from practice on EBR-bench](https://epoch.ai/data-insights/ebr-bench-learning-from-practice) (December 2026)

---

*다음: [메모리 아키텍처](../08-memory-and-state/01-memory-architectures.md)*
