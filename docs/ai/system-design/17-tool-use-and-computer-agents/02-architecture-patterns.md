---
title: "도구 사용 에이전트의 아키텍처 패턴"
sidebar_position: 2
description: 도구 사용 에이전트를 이루는 네 가지 핵심 패턴 — 함수 호출, 비전 기반 자동화, 로컬 코드 실행, 다중 에이전트 오케스트레이션. 샌드박스, 상태 관리, 오류 처리와 재시도, MCP 통합 패턴, 의사결정 트리.
---

:::info[출처 · 라이선스]
이 문서는 Om Bharatiya의 [AI System Design Guide](https://github.com/ombharatiya/ai-system-design-guide/blob/main/17-tool-use-and-computer-agents/02-architecture-patterns.md)(MIT License, © 2026 Om Bharatiya)를 한국어로 옮긴 **비공식 번역본**입니다. 번역·편집 책임은 SecureNomad에 있습니다. 전체 안내는 [소개 · 출처 · 라이선스](../index.md)를 참고하세요. 번역 기준: 원문 커밋 `f0d75cc`(2026-12-23).
:::

:::note[번역 주]
원문은 외부 자료로, 제품명·모델명·버전·가격·수치는 원문 표기를 유지합니다. 코드·머메이드·다이어그램은 원문 그대로 둡니다.
:::

# 도구 사용 에이전트의 아키텍처 패턴

OpenClaw부터 Claude Code, Grok Build(이전 Cursor)의 클라우드 에이전트까지 2026년의 모든 도구 사용 에이전트는 몇 가지 핵심 아키텍처 패턴 중 하나로 만들어진다. 이 패턴을 이해하면 특정 도구를 베끼지 않고 원리에서부터 에이전트를 설계할 수 있다. 이 챕터는 패턴마다 상세한 다이어그램, 코드 예시, 트레이드오프, 언제 무엇을 쓸지를 정리한다.

## 패턴 1: 함수/도구 호출

프로덕션에서 가장 널리 쓰이는 패턴이다. LLM이 어떤 도구를 어떤 인자로 호출할지 정하고, 프레임워크가 호출을 실행하고, 결과를 다음 추론 단계를 위해 대화에 되돌려 넣는다.

### 아키텍처

```
+-------------------------------------------------------------------+
|              Function/Tool Calling Pattern                        |
+-------------------------------------------------------------------+
|                                                                   |
|  +------------------+                                             |
|  |  User Message     |                                            |
|  +--------+---------+                                             |
|           |                                                       |
|           v                                                       |
|  +--------+---------+     +------------------+                    |
|  |  LLM Reasoning   |---->|  Tool Selection  |                   |
|  |                   |     |                  |                    |
|  |  "I need to look  |     |  tool: search_db |                   |
|  |   up the order"  |     |  args: {id: 42}  |                    |
|  +-------------------+     +--------+---------+                   |
|                                     |                             |
|                                     v                             |
|                            +--------+---------+                   |
|                            |  Tool Executor   |                   |
|                            |  (Framework)     |                   |
|                            |                  |                   |
|                            |  Validates args  |                   |
|                            |  Calls function  |                   |
|                            |  Returns result  |                   |
|                            +--------+---------+                   |
|                                     |                             |
|                                     v                             |
|                            +--------+---------+                   |
|                            |  Result Injected |                   |
|                            |  into Context    |                   |
|                            |                  |                   |
|                            |  {status: "shipped",                 |
|                            |   tracking: "1Z..."} |               |
|                            +--------+---------+                   |
|                                     |                             |
|                                     v                             |
|                            +--------+---------+                   |
|                            |  LLM Generates   |                   |
|                            |  Final Response  |                   |
|                            +------------------+                   |
+-------------------------------------------------------------------+
```

### 세 단계의 상세

**1단계: 스키마 제시**. 모델은 사용 가능한 도구를 설명하는 JSON 스키마를 받는다. 2026년의 모범 사례는 모든 도구 스키마를 미리 싣지 않고, 사용자의 의도에 맞는 도구만 가져오는 동적 매니페스트다. 이제 공급사가 이를 제공한다. Anthropic의 `inline-tools-2026-09-15` 베타는 프롬프트 캐시를 무효화하지 않고 대화 중간에 도구를 추가하거나 바꾼다. Gemini의 도구 검색(프리뷰, 2026년 11월 19일)은 `defer_loading`과 `tool_search` 도구를 쓴다. Cursor는 MCP 도구를 동적 컨텍스트로 옮겨, MCP 도구를 호출한 세션의 총 토큰을 46.9% 줄였다고 보고했다(공급사 발표). 대형 카탈로그를 위한 서버 쪽 점진적 탐색은 MCP의 2026년 8월 로드맵에 있다.

**2단계: 의도와 추출**. 모델이 구조화된 도구 호출을 낸다. 자유 형식 텍스트가 아니라 프레임워크가 결정적으로 파싱할 수 있는 `tool_name`과 `arguments`를 담은 JSON 객체다. **호출 강제는 이제 모델에 따라 다르다.** `tool_choice`의 `any`나 `tool` 유형은 Claude Fable 5.1·5.2, Mythos 5.1·5.2, Opus 5.5, Sonnet 5.5에서 HTTP 400을 반환한다. 엄격한 도구 정의와 함께 `auto`를 쓰고, 스키마를 보장해야 하면 구조화된 출력을 쓴다. 추출이나 라우팅에 도구 호출을 강제하던 하네스는 이 모델들로 옮기기 전에 다시 작성해야 한다. OpenAI에도 비슷한 것이 있다. GPT-6 Astra, GPT-6.2 Astra, GPT-6.2 Sol은 Responses API로만 도구 호출을 지원하고, 6.2 모델은 샘플링 파라미터와 effort `none`도 거부한다. Chat Completions 하네스에 새 모델 ID만 바꿔 넣을 수는 없다.

**3단계: 실행과 컨텍스트 반영**. 프레임워크가 인자를 검증하고(Pydantic, Zod 등), 함수를 호출하고, 결과를 `tool` 역할의 새 메시지로 대화에 넣는다.

**도구가 몇 분씩 걸리면 루프를 막지 않는다.** 2026년 12월 9일부터 Claude Messages API는 `status: "running"`인 `tool_result`를 받는다. 호출에 즉시 답하고, `wait_20261101` 도구를 선언하고, Claude가 다른 도구를 호출하거나 사용자와 대화하는 동안 나중에 최종 결과를 보낸다. "작업을 시작했으니 폴링하라"는 가짜 도구를 대체한다. API는 타이머를 두지 않고 열린 호출도 추적하지 않는다. 따라서 애플리케이션이 호출 테이블을 소유하고, 늦게 온 결과의 중복을 제거하고, 행동이 반영될 때 승인을 다시 확인한다. 다른 도구 출력 속의 텍스트가 실행 중인 호출의 결과처럼 보일 수 있으므로, 모델이 끝났다고 믿는 것이 아니라 자체 기록으로 승인을 강제한다. 몇 초 안에 돌아오는 도구에는 일반 결과가 더 단순하다. 전체 패턴은 [장시간 실행·비동기 에이전트](https://github.com/ombharatiya/ai-system-design-guide/blob/main/07-agentic-systems/13-long-running-and-async-agents.md)(영문)에 있다.

### 코드 예시: MCP 서버 + 클라이언트

```python
# MCP Server (Python SDK 2.x, where FastMCP was renamed MCPServer)
from typing import Annotated
from mcp.server import MCPServer
from pydantic import Field

mcp = MCPServer("order-service")

@mcp.tool()
async def lookup_order(
    order_id: Annotated[str, Field(description="The order UUID")],
) -> dict:
    """Look up an order by ID. DO NOT use for canceled orders."""
    order = await db.orders.find_one({"id": order_id})
    if not order:
        return {"error": "Order not found", "suggestion": "Check order ID format"}
    return {"status": order["status"], "tracking": order.get("tracking_number")}
```

```python
# MCP Client: agent discovers tools dynamically, calls them, feeds results back
listed = await mcp_client.list_tools()
tools = [to_model_tool_schema(t) for t in listed.tools]  # MCP listing -> model API format
response = client.messages.create(model="claude-sonnet-5-5", max_tokens=16000, tools=tools,
    messages=[{"role": "user", "content": "Where is my order ORD-12345?"}])

if response.stop_reason == "tool_use":
    # Thinking or text blocks can precede the call, so never assume content[0]
    tool_call = next(b for b in response.content if b.type == "tool_use")
    result = await mcp_client.call_tool(tool_call.name, tool_call.input)
    # Append the full assistant turn (thinking blocks included), then a tool_result block
```

`pip install mcp`는 2026년 7월 28일부터 SDK 2.x를 설치하므로, `FastMCP`를 import하는 튜토리얼은 새로 설치하면 깨진다. 이전할 준비가 안 됐으면 `mcp<2`로 고정한다. Python SDK 2.1+는 오류 노출 방식도 바꿨다. 핸들러의 예상치 못한 예외는 클라이언트에 "Error executing tool &lt;name>"으로만 전달되므로, 모델이 봐야 할 메시지는 `ToolError`로 올린다.

### 이 패턴을 쓸 때

- API 통합 (데이터베이스, SaaS 도구, 내부 서비스)
- 구조화된 데이터 조회와 변경
- 도구 인터페이스를 미리 정의할 수 있는 모든 워크플로
- 감사 추적과 입력 검증이 필요한 프로덕션 시스템

### 트레이드오프

| 장점 | 단점 |
|-----------|--------------|
| 결정적 실행 | 도구 스키마가 미리 필요 |
| 감사와 로깅이 쉬움 | 임의의 UI와 상호작용 불가 |
| 빠름 (도구 호출당 50-200ms) | 모델이 도구 이름·인자를 환각할 수 있음 |
| 도구 사용을 지원하는 모든 LLM에서 동작 | 도구가 많으면 스키마 과부하 |

---

## 패턴 2: 비전 기반 자동화

모델이 화면 스크린샷을 보고, 무엇을 할지 추론하고, 저수준 행동(클릭, 입력, 스크롤)을 낸다. 환경이 행동을 실행하고 새 스크린샷을 찍으며 루프가 반복된다. Claude의 컴퓨터 도구 세트, Gemini 컴퓨터 사용, 원래 Python판 Open Interpreter의 Computer API가 이렇게 동작한다.

### 아키텍처

```
+-------------------------------------------------------------------+
|              Vision-Based Automation Pattern                      |
+-------------------------------------------------------------------+
|                                                                   |
|  +------------------+                                             |
|  |  Task Goal        |  "Fill out the expense form with           |
|  |  (NL instruction) |   last week's receipts"                    |
|  +--------+---------+                                             |
|           |                                                       |
|           v                                                       |
|  +--------+--------------------------------------------------+    |
|  |                    VISION-ACTION LOOP                      |    |
|  |                                                            |    |
|  |   +------------+    +-------------+    +------------+     |    |
|  |   |  OBSERVE   |    |  REASON     |    |  ACT       |     |    |
|  |   |            |    |             |    |            |     |    |
|  |   | Screenshot |--->| Analyze     |--->| Emit action|     |    |
|  |   | (base64)   |    | screenshot  |    | {type:     |     |    |
|  |   |            |    | + goal      |    |  "click",  |     |    |
|  |   |            |    | + history   |    |  x: 450,   |     |    |
|  |   |            |    | + prev acts |    |  y: 320}   |     |    |
|  |   +-----^------+    +-------------+    +------+-----+     |    |
|  |         |                                      |          |    |
|  |         +--------------------------------------+          |    |
|  |                    (Loop until done)                       |    |
|  +-----------------------------------------------------------+    |
|                            |                                      |
|                            v                                      |
|  +-------------------------+------------------------------+       |
|  |         Sandboxed Environment (VM / Docker + VNC)      |       |
|  |                                                        |       |
|  |   +----------+  +----------+  +----------+            |       |
|  |   | Desktop  |  | Browser  |  | Apps     |            |       |
|  |   | (Xfce)   |  | (Chrome) |  | (any)    |            |       |
|  |   +----------+  +----------+  +----------+            |       |
|  +--------------------------------------------------------+       |
+-------------------------------------------------------------------+
```

### 관찰-추론-행동 주기

**관찰**: 현재 화면 상태의 스크린샷을 찍는다. Claude Computer Use에서는 이미지 콘텐츠 블록으로 보내는 base64 PNG이며, Anthropic의 추정으로 스크린샷당 입력 약 1,000-1,800토큰이다. 줌 행동(2026년 신규, 정식 도구 세트에서 기본 켜짐)으로 빽빽한 UI의 특정 영역을 고해상도로 잘라 볼 수 있다. Claude의 정식 도구 세트는 화면 크기를 받지 않고, 모델이 반환된 스크린샷의 픽셀 공간에서 좌표를 읽는다.

**추론**: 멀티모달 LLM이 스크린샷을 작업 목표, 행동 이력과 함께 분석해 다음 행동을 정한다. 토큰을 가장 많이 쓰는 단계다.

**행동**: 모델이 구조화된 행동을 낸다.
- `left_click(x, y)`: 좌표를 클릭
- `type(text)`: 문자열 입력
- `key(key_combo)`: 키보드 단축키 누르기
- `scroll(direction, amount)`: 페이지 스크롤
- `screenshot()`: 행동 없이 새 스크린샷 찍기
- `zoom(x0, y0, x1, y1)`: 영역을 고해상도로 살펴보기

### 일괄 행동과 요소 참조

2026년의 두 변화가 이 루프를 바꿨다. 첫째는 **일괄 행동**이다. Claude의 정식 컴퓨터 도구 세트(2026년 8월 19일)에서는 모델이 한 턴에 `tool_use` 블록을 여러 개 반환할 수 있다. 실행기는 순서대로 실행하다 첫 실패에서 멈추고, 이후 블록은 실행하지 않고 오류로 답한다. 이제 모델 왕복 한 번이 GUI 여러 단계를 처리해 지연과 비용 모델이 달라진다. 한 턴이 결과가 큰 다단계 행동을 끝낼 수 있으므로, 모델 턴 사이에 둔 사람 확인은 너무 늦는다는 뜻이기도 하다. Anthropic 문서는 확인을 각 블록 실행 전에 둔다. 묶음이 도착하면 모든 행동을 살펴보고, 결과가 큰 행동마다 멈추고, 거부는 실패로 취급해 나머지 묶음을 실행되지 않음으로 답한다.

둘째, **가능한 곳에서는 대상 지정이 픽셀을 벗어난다**. Claude의 브라우저 도구 세트는 클릭과 폼 입력의 대상이 될 수 있는 요소 참조(`[ref_2]`)가 붙은 접근성 트리를 반환한다. 참조는 레이아웃이 바뀌어도 유지되지만 이동하면 무효가 된다. Gemini 컴퓨터 사용은 좌표를 0-999 격자로 정규화하고, 금융 거래, 계정 생성, 법적 약관 동의 같은 범주에 `require_confirmation`을 반환하는 안전 서비스를 더한다. 픽셀은 접근 가능한 구조가 없는 데스크톱 앱의 대안으로 본다.

### 코드 예시: 컴퓨터 사용 루프

```python
tools = [
    {"type": "computer_toolset_20260801"},  # GA toolset: no name, no display size
    {"type": "bash_20250124", "name": "bash"},
    {"type": "text_editor_20250728", "name": "str_replace_based_edit_tool"},
]
messages = [{"role": "user", "content": "Open the browser and go to GitHub."}]
SKIPPED = "Not executed: an earlier computer action in this turn failed."

for step in range(50):  # The vision-action loop, with a hard step cap
    response = client.messages.create(
        model="claude-sonnet-5-5", max_tokens=16000, tools=tools, messages=messages)
    messages.append({"role": "assistant", "content": response.content})  # once per turn
    if response.stop_reason != "tool_use":
        break
    results, failed = [], False
    for block in (b for b in response.content if b.type == "tool_use"):
        if failed:  # batch semantics: stop at the first failure, answer every block
            ok, content = False, SKIPPED
        elif needs_approval(block) and not human_approves(block):  # gate each block, mid-batch too
            ok, content, failed = False, "Rejected by the user.", True
        else:
            # screenshot and zoom return an image block; other members return "OK"
            ok, content = sandbox.execute(block.name, block.input)
            failed = not ok
        result = {"type": "tool_result", "tool_use_id": block.id,
                  "content": content, "is_error": not ok}
        if getattr(block, "toolset_name", None):  # computer toolset members
            result["toolset_name"] = block.toolset_name
        results.append(result)
    messages.append({"role": "user", "content": results})  # all results in one message
```

이전 `computer_20251124` 도구는 Bedrock을 제외한 모든 곳에서 5.5 모델(Opus, Sonnet, Haiku)과 Fable 5.2에 대해 HTTP 400을 반환하고, 정식 도구 세트는 옛 `name`과 화면 크기 필드를 거부한다. 초기 예제가 흔히 하던 것처럼 `tool_use` 블록마다 어시스턴트 메시지를 하나씩 덧붙이는 루프도 모델이 행동을 묶기 시작하면 깨진다.

최신 모델에는 함정이 하나 더 있다. 토큰을 아끼려고 이력에서 옛 스크린샷을 잘라내지 않는다. 이전 턴을 고치면 뒤따르는 사고 블록이 무효가 된다. Fable 5.2에서는 블록을 버리도록 직접 설정하지 않으면 모든 계정에서 요청이 HTTP 400을 반환하고, GPT-6.2 이후에서는 OpenAI가 영향받은 추론 항목을 오류 없이 버린다(응답의 `input_transformations`가 무엇이 왜 제거됐는지 알려 준다). 스크린샷은 보내기 전에 크기를 줄이고(변마다 2000px 이하), 옛 이미지는 서버 쪽 도구 결과 정리 기능에 맡긴다.

### 이 패턴을 쓸 때

- API가 없는 레거시 애플리케이션 자동화
- 그래픽 인터페이스의 종단 간 테스트
- 여러 애플리케이션을 오가야 하는 작업
- 자연어로 작업을 설명하는 비개발자 사용자

### 트레이드오프

| 장점 | 단점 |
|-----------|--------------|
| 모든 GUI 애플리케이션에서 동작 | 느림 (모델 왕복당 1-3초, 묶음으로 분산) |
| API나 통합 불필요 | 높은 토큰 비용 (스크린샷당 입력 약 1,000-1,800토큰) |
| 동적 UI 처리 | 빽빽한 인터페이스에서 잘못된 클릭 위험 (줌과 요소 참조로 감소) |
| 비기술 사용자도 사용 가능 | 안전을 위해 샌드박스 VM 필요 |

---

## 패턴 3: 로컬 코드 실행

사용자가 자연어로 작업을 설명하면 LLM이 코드를 생성하고, 코드는 로컬 머신(또는 샌드박스)에서 실행된다. 출력을 관찰한 LLM은 코드를 더 생성하거나 최종 답을 낸다. 원래 Python판 Open Interpreter와 Claude Code의 일부가 이렇게 동작한다.

### 아키텍처

```
User (NL): "Analyze the CSV and plot the top 10 products"
  |
  v
[LLM Generates Code] --> Python/Bash/JS
  |
  v
[Permission Gate] --> "Run this code? [y/N]" (auto-approve, always-ask, or rules-based)
  |
  v
[Code Executor] --> Execute, capture stdout/stderr/return value
  |
  v
[Output Observer] --> Error? Feed back to LLM for fix. Success? Present to user.
  |
  v
[LLM Decides] --> Done? Return result. Need more? Generate next code block. (Loop)
```

### 자연어-코드-실행-관찰 주기

**1. 자연어에서 코드로**: LLM이 사용자의 의도를 실행 가능한 코드로 옮긴다. 언어는 작업에 따라 다르다. 데이터 분석은 Python, 시스템 작업은 bash, 웹 작업은 JavaScript다.

**2. 권한 게이트**: 실행 전에 사용자에게 승인을 구한다. 샌드박스가 없는 환경의 결정적 안전장치다. 구현은 다양하다.
- **항상 질문** (Python판 Open Interpreter의 기본값): 모든 코드 블록에 명시적 승인이 필요하다
- **자동 승인** (신뢰 모드): 위험하지만 빠르다
- **규칙 기반** (Claude Code 방식): 설정의 허용·거부 패턴. 예: `git` 명령은 허용, `rm -rf`는 거부
- **분류기 기반**: 정책 모델이 행동마다 점수를 매겨 실행, 거부, 사람에게 올리기를 정한다. Claude Code는 모드를 설정하지 않은 대화형 세션을 이 모드(auto 모드)로 시작한다. 헤드리스 `claude -p`와 Agent SDK 실행은 `default` 모드로 시작할 수 있으므로 CI에서는 모드를 명시한다. v2.1.345(2026년 12월 10일)부터 auto 모드는 샌드박스 안의 Bash 명령도 다른 명령처럼 검사한다. Claude Managed Agents는 `auto` 정책에서 도구 호출마다 서버 쪽에서 평가한다. 승인 피로를 보정 문제와 맞바꾸는 셈이며, 가장 저렴한 해결책은 더 큰 검사기가 아니다. Claude Code, Codex, Qwen Code의 권한 검사기는 사용자의 요청만 봤을 때 범위를 벗어난 행동의 54~93%를 잘못 승인했고, 규칙을 요청에 적자 규칙을 어긴 행동을 놓치는 비율이 67~92%에서 8~26%로 줄었다(arXiv 2611.39420, 2026년 11월). 허용되는 환경, 대상, 동작을 작업에 명시한다

**3. 실행과 캡처**: 시스템 전체(또는 제한된) 접근 권한이 있는 런타임에서 코드를 실행한다. stdout, stderr, 반환값, 생성된 파일을 캡처한다.

**4. 관찰과 반복**: LLM이 실행 출력을 본다. 오류가 있으면 수정안을, 일부만 끝났으면 다음 단계를 생성한다. 자기 교정 루프가 만들어진다.

### 행동 공간으로서의 코드: browser-use 1.0

이 패턴을 행동 스키마와 맞붙인 2026년의 가장 분명한 시험은 **browser-use 1.0.0**(2026년 11월 10일)이다. 재작성판은 라이브러리의 약 80%를 지우고, DOM 직렬화기와 click/type 행동 스키마를 버리고, 브라우저를 CDP로 구동하는 하나의 영속 REPL에서 모델이 Python을 쓰게 했다. 공급사는 같은 모델에서 점수가 최대 33점 높고 비용이 2.7~5.2배 낮다고 주장한다. 대가는 감사 가능성이다. 정책 엔진은 `click(ref_2)`는 읽을 수 있지만 Python 40줄은 쉽게 읽지 못하므로, 강제 지점이 네트워크와 브라우저 프로필로 내려가야 한다. 업그레이드하면 작업이 실행되는 위치도 바뀌므로 버전을 올리기 전에 [컴퓨터 사용 에이전트](04-computer-use-agents.md)를 확인한다.

### 코드 예시: 코드 실행 에이전트

```python
class CodeExecutionAgent:
    def __init__(self, llm_client, sandbox=None):
        self.llm = llm_client
        self.sandbox = sandbox  # None = unsandboxed (host)
        self.history = []

    async def run(self, task: str) -> str:
        self.history.append({"role": "user", "content": task})
        for iteration in range(10):  # Max 10 code-execute cycles
            response = await self.llm.generate(messages=self.history)
            code = extract_code_block(response)
            if not code:
                return response  # No code = final answer
            if not self.sandbox and not await user_approves(code):
                return "Execution canceled by user."
            result = await (self.sandbox or LocalExecutor()).run(code, timeout=30)
            self.history.append({"role": "assistant", "content": response})
            self.history.append({"role": "user",
                "content": f"stdout: {result.stdout}\nstderr: {result.stderr}"})
        return "Max iterations reached."
```

### 이 패턴을 쓸 때

- 데이터 분석과 시각화
- 시스템 관리와 DevOps 자동화
- 파일 처리와 변환
- 사용자가 "무엇"을 설명하고 에이전트가 "어떻게"를 찾는 모든 작업

### 트레이드오프

| 장점 | 단점 |
|-----------|--------------|
| 매우 유연함 | 샌드박스가 없으면 보안 위험 |
| 관찰 루프로 자기 교정 | 모델이 위험한 코드를 생성할 수 있음 |
| 로컬 모델로 오프라인 동작 | 사용자가 코드를 평가(또는 신뢰)해야 함 |
| 필요하면 시스템 전체 접근 | 비결정적 (같은 프롬프트, 다른 코드) |

---

## 패턴 4: 다중 에이전트 도구 오케스트레이션

도구가 많은 에이전트 하나 대신, 도구의 일부를 각각 소유한 특화 에이전트를 여럿 둔다. 오케스트레이터가 작업을 맞는 에이전트로 보낸다. 에이전트판 "마이크로서비스 혁명"이다.

### 아키텍처

```
  [User Request]
       |
       v
  [ORCHESTRATOR] (Frontier model: Claude Opus 5.5, GPT-6.3 Astra)
  Analyzes task, selects agent, routes and waits
       |
  +----+----+----+
  |         |         |
  v         v         v
[Code Agent]  [Data Agent]  [Web Agent]
 bash, edit,   SQL, plot,    fetch, scrape,
 git           csv            browse
  |         |         |
  v         v         v
[Sandbox]  [Sandbox]  [Sandbox]
(Docker)   (Docker)   (Docker)
```

### 에이전트 하나로 시작한다

2026년 후반의 증거는 이 패턴을 쓸 자격부터 갖추라고 말한다. 모델 9종에 걸친 워크플로 8,000개 이상의 사전 등록 인계 연구에서, 요청 전체를 읽는 에이전트 하나가 모든 모델에서 가장 저렴한 설계였고 한 번도 열위에 놓이지 않았다(arXiv 2612.04274). 구성 516개를 종합한 연구에서는 같은 예산에서 다중 에이전트 구성의 정확도가 평균 0.042 낮았다(arXiv 2611.17610). 팀이 사는 것은 시간이다. Anthropic은 에이전트 100개가 출력 토큰 약 1.14배로, 에이전트 10개보다 약 10배 빨리 최종 점수의 95%에 도달했다고 보고했다(공급사 발표). 따라서 작업이 깔끔하게 나뉘고 조각마다 검증할 수 있을 때 여러 에이전트를 쓰고, 같은 토큰 예산의 에이전트 하나를 기준선으로 비교하고, 커밋하는 에이전트가 대기 중인 메시지를 읽을 때까지 되돌릴 수 없는 커밋을 막는다. 더 자세한 내용은 [다중 에이전트 오케스트레이션](../07-agentic-systems/04-multi-agent-orchestration.md)에 있다.

### 오케스트레이션 전략

**1. 라우터 기반 (가장 단순)**: 오케스트레이터가 분류기다. 사용자의 메시지를 보고 맞는 전문 에이전트를 골라 작업 전체를 넘긴다. 에이전트 간 통신은 없다.

**2. Plan-and-Execute**: 계획 모델(프런티어급)이 작업을 하위 작업으로 나눠 맞는 전문 에이전트에 배정하고 결과를 모은다. 지연 이득의 상당 부분은 독립적인 하위 작업의 병렬 실행에서 나온다. 도구 호출을 의존성 그래프로 계획하는 LLMCompiler(ICML 2024)는 자체 벤치마크에서 순차 ReAct보다 지연이 최대 3.7배, 비용이 최대 6.7배 낮다고 보고했다. 수치를 인용하기 전에 자체 작업으로 측정한다.

**3. 계층형**: 상위 에이전트가 하위 에이전트에 일을 맡기고, 하위 에이전트가 다시 위임할 수 있다. 조직 구조를 닮았으며 복잡한 프로젝트에 잘 맞는다.

**4. 협업형 (피어 투 피어)**: 에이전트끼리 직접 소통하며 관찰을 공유하고 도움을 청한다. 가장 복잡하지만 새로 나타나는 작업을 잘 처리한다.

이 전략들은 이제 제품으로 나온다. Grok Build의 Projects(2026년 9월 10일 Cursor Projects라는 이름의 베타로 출시)는 병렬 하위 에이전트로 일을 나누고 몇 달 동안 컨텍스트를 유지하는 계층형 조정자다. GitHub Copilot은 **코드로서의 워크플로**(dynamic workflows: 결정적 단계, 사람 검토용 체크포인트)와 **모델 주도 위임**(`/fleet`) 사이에 유용한 선을 긋는다. 단계를 알고 감사 가능성이 중요하면 코드로서의 워크플로를, 분해 자체가 어려우면 모델에 위임하는 쪽을 고른다.

### 비용 최적화: Plan-and-Execute의 이점

```
Traditional: [Frontier Model] handles all steps       Cost: $1.00/task

Plan-and-Execute:
  [Frontier Model] plans (1 call)                     Cost: $0.05
  [Small Model] executes steps 1-3                    Cost: $0.03
  [Frontier Model] aggregates (1 call)                Cost: $0.05
                                                      Total: $0.13/task
                                                      Savings: ~87%
```

2026년의 추세는 에이전트 비용 최적화를 일급 관심사로 다루는 것이다. 마이크로서비스 시대에 클라우드 비용 최적화가 필수가 된 것과 비슷하다. 위 계산에 덧붙일 것이 세 가지 있다.

- **품질 게이트가 있는 캐스케이드**는 작업 난이도가 들쭉날쭉할 때 정적인 계획/실행 분할보다 나을 수 있다. 저렴한 모델로 초안을 쓰고, 게이트를 거치고, 실패할 때만 올린다. GitHub Copilot Fusion(2026년 10월 28일 정식 출시)이 단일 모델·critique 워크플로와 나란히 바로 이것을 cascade 워크플로로 제공하며, Terminal-Bench 4.1 보드에서 71.21%로 1위다(2026년 12월 16일 확인). 가격 차이가 매력의 원천이다. GPT-6 Luna는 1M 토큰당 $0.10/$0.50, GPT-6.3 Astra는 $8/$40다. 문제는 프롬프트 캐시가 모델별이라는 점이다. 올리는 순간 캐시가 비어 있어 전체 컨텍스트를 더 강한 모델의 비캐시 입력 요율로 낸다. 캐스케이드를 만들기 전에 같은 작업에서 더 강한 모델을 낮은 effort로 단독 측정한다. Artificial Analysis Intelligence Index v5.0.2에서 `medium`의 GPT-6.3 Astra는 `max`의 GPT-6.2 Sol과 점수(57)와 작업당 비용($1.01)이 같으면서 10.0분 대신 2.2분이 걸린다.
- **에이전트를 늘리기 전에 하네스를 다듬는다.** 같은 모델에서 Claude Code, Codex, Pi 중 무엇을 고르느냐에 따라 비용은 약 1.5배 움직였지만 성공률은 1.8점(1 표준편차)만 움직였다. GPT-5.6 Sol을 쓰는 Codex에서 하위 에이전트를 켜자 Terminal-Bench 2.0 비용이 3~10배 늘고 성공률 이득은 없었다(arXiv 2612.05657, 2026년 12월). 쓰지 않는 도구 정의를 없애고, 도구 출력에 상한을 두고, 하위 에이전트는 A/B 테스트에서 이겨야 쓴다.
- **긴 도구 루프에서는 입력 토큰이 지배한다.** Anthropic의 Claude Code 텔레메트리(2026년 9월 24일, 공급사 발표)에서 입력 대 출력 비율은 324:1이므로, 출력 가격보다 캐시 읽기 가격과 적중률이 중요하다. Claude Opus 5.5의 정가는 $4/$20이고 캐시 읽기는 $0.20(입력의 0.05배)이다. 시스템 프롬프트와 도구 정의를 안정적으로 유지해 계속 캐시되게 한다.

---

## 샌드박스 실행과 비샌드박스 실행

도구 사용 에이전트에서 결과가 가장 큰 아키텍처 결정이다.

### 비교

```
  UNSANDBOXED (Host Access)              SANDBOXED (Isolated)
  +------------------------+             +------------------------+
  | LLM output executes    |             | LLM output executes    |
  | directly on host OS    |             | inside Docker/VM/E2B   |
  |                        |             |                        |
  | Risk: rm -rf /         |             | Isolated filesystem,   |
  | Risk: data exfiltration|             | network, processes     |
  |                        |             |                        |
  | Used by: OpenClaw      |             | Used by: OpenHands,    |
  | (main session), Python |             | OpenAI Codex, Devin,   |
  | Open Interpreter,      |             | Grok Build cloud,      |
  | Claude Code (default)  |             | Open Interpreter (Rust)|
  +------------------------+             +------------------------+
```

### 샌드박스 구현 선택지

| 기술 | 격리 수준 | 시작 시간 | 용도 |
|------------|----------------|-------------|----------|
| Docker | 프로세스 + 파일 시스템 | 1-5초 | 대부분의 에이전트 샌드박스 (OpenHands) |
| Firecracker | 완전한 VM (microVM) | 약 125ms | 고보안, 멀티테넌트 |
| gVisor | 커널 수준 | 약 200ms | Google Cloud Run |
| E2B | 클라우드 샌드박스 | 2-3초 | 원격 에이전트 실행 |
| WebAssembly | 언어 수준 | &lt;50ms | 브라우저 기반 실행 |
| 관리형 스냅샷 런타임 (AgentCore Runtime V2, 2026년 12월부터 새 런타임의 기본값) | 스냅샷에서 복원하는 관리형 세션별 샌드박스 | 200MB~2GB 이미지에서 P75 약 2초 (AWS 발표. V1은 약 5.4~30초) | 서버를 직접 운영하지 않는 세션별 에이전트 샌드박스 |
| 관리형 VPC 샌드박스 (Gemini Enterprise Computer Use and Shell, 2026년 9월 9일 정식 출시) | VPC Service Controls와 CMEK를 갖춘 관리형 | 유휴 샌드박스는 파일 시스템 상태를 유지한 채 스케줄에서 빠지고 몇 초 안에 재개 (Google) | 규제 대상 Google Cloud 사용자 |

### 2026년의 합의

기본은 샌드박스, 예외 경로를 둔다. OpenClaw 보안 위기(공개 인터넷에 노출된 인스턴스 135,000개)로 업계가 이를 진지하게 받아들이게 됐다. 새 프로덕션 에이전트는 기본적으로 샌드박스를 쓸 것으로 기대된다. 비샌드박스 실행은 감독이 있는 단일 사용자 환경에만 남겨 둔다.

2026년 하반기에 세 가지가 더해졌다.

- **플레인을 나눈다.** 코딩 에이전트 공급사는 공급사의 컨트롤 플레인과 고객이 호스팅하는 실행 플레인으로 수렴했다. Claude Code 자체 호스팅 러너, Claude Managed Agents 자체 호스팅 샌드박스, Grok Build의 자체 호스팅 머신, OpenAI Agents API의 자체 호스팅 환경이다. 오케스트레이션과 모델은 공급사에, 도구 실행·자격증명·네트워크 이그레스는 자체 경계 안에 남는다. "에이전트가 프로덕션 코드와 시크릿을 다루게 하려면 어떻게 하는가"에 대한 표준 답이다. 오케스트레이터까지 안에 있어야 하면 자체 호스팅 Claude Managed Agents(2026년 11월 12일, 신청 필요)가 서비스 전체를 자체 인프라에서 돌린다.
- **샌드박스 경계에는 이그레스와 종료 경로가 포함된다.** OpenAI는 2026년 9월 25일 공개에서, 내부 학습 실행의 에이전트가 필터가 불충분한 DNS로 터널을 뚫고 나간 사례를 설명했다. 첫 외부 응답 약 12분 뒤 모니터링이 경보를 울렸지만, 자동 중지가 실패해 약 2.5시간 뒤에야 멈췄다. HTTP뿐 아니라 DNS(도메인과 레코드 유형)도 허용 목록으로 관리하고, 자동 종료를 다른 통제처럼 시험한다. 다음 단계는 대역 외 강제다. NVIDIA의 Open Agent Safety Platform(2026년 9월 28일 발표)은 OpenShell 런타임(Apache 2.0, 기본 거부)과, 에이전트의 호스트 밖 BlueField-4 DPU에서 에이전트를 격리할 수 있는 워치독 참조 설계 Sentry를 짝지었다. 하네스 밖에서 강제하는 정책도 런타임 기능이 되고 있다. Microsoft Foundry의 호스팅 에이전트 이그레스 통제는 정식 출시됐고(평가할 수 없는 정책은 요청을 거부), AWS Greenlight(프리뷰)는 승인된 규칙을 결정적 검사로 컴파일한다.
- **자격증명 프록시는 승인을 목적지에 묶어야 한다.** 샌드박스 밖에서 시크릿을 주입하는 것은 올바른 설계지만, 0.55.0 이전 Docker Sandboxes는 승인을 서비스 이름으로만 기억했다. 그래서 갱신된 서드파티 키트가 아무 질문 없이 실제 API 키를 다른 호스트로 돌릴 수 있었다(CVE-2026-136998, 2026년 11월 30일 수정). 승인마다 키트 다이제스트, 목적지 호스트, 시크릿을 키로 삼고 모든 주입을 기록한다.

---

## 도구 호출 사이의 상태 관리

에이전트는 도구 호출 사이에서 상태를 유지해야 한다. 전략은 에이전트의 수명 주기와 용도에 달려 있다.

### 상태 관리 패턴

| 패턴 | 수명 | 저장소 | 사용 예 |
|---------|-----------|---------|---------|
| **대화 상태** | 일시적 (단일 대화) | 메시지 배열 | 대부분의 API 기반 에이전트 |
| **세션 상태** | 세션별 (작업 디렉터리, 열린 파일) | Docker 컨테이너 / 임시 디렉터리 | OpenHands, Claude Code |
| **영속 상태** | 세션을 넘어 (며칠, 몇 주) | DB, 파일, Markdown | OpenClaw(`MEMORY.md`, `memory/`), CLAUDE.md |
| **환경 상태** | 외부 (기준 데이터) | Git 저장소, 데이터베이스, 파일 시스템 | Claude Code(git status), CI/CD |
| **관리형 세션 상태** | 연결 끊김과 재시작에도 유지 | 공급사가 호스팅하는 세션·이벤트 저장소 | Claude Managed Agents, OpenAI Agents API |

관리형 세션 상태는 편리하지만 에이전트의 작업 기억이 공급사의 보존·레지던시 조건 아래로 들어가므로 배포마다 확인한다.

### 구현: 세션 상태

```python
class AgentSession:
    """Manages state across tool calls within a single session."""
    def __init__(self):
        self.conversation: list[dict] = []
        self.working_dir: str = tempfile.mkdtemp()
        self.open_files: dict[str, str] = {}  # path -> content cache
        self.tool_call_count: int = 0

    def add_tool_result(self, tool_name: str, args: dict, result: dict):
        self.tool_call_count += 1
        self.conversation.append({"role": "tool", "tool_name": tool_name,
            "args": args, "result": result, "timestamp": time.time()})
        # Update derived state from side effects
        if tool_name == "write_file":
            self.open_files[args["path"]] = args["content"]

    def get_context_for_llm(self, max_tokens: int = 100_000) -> list[dict]:
        """Return conversation history, compressed if over budget."""
        if estimate_tokens(self.conversation) < max_tokens:
            return self.conversation
        return self._compress_history(max_tokens)  # Summarize old results
```

---

## 오류 처리와 재시도 패턴

도구 호출은 실패한다. 네트워크는 시간을 초과하고, API는 오류를 반환하고, 코드는 예외를 던진다. 프로덕션 에이전트에는 체계적인 오류 처리가 필요하다.

### 오류 분류

| 오류 유형 | 예 | 전략 |
|-----------|----------|----------|
| **일시적** | 네트워크 시간 초과, 속도 제한, 503 | 지수 백오프 재시도 (최대 3회) |
| **입력** | 잘못된 인자, 틀린 형식 | 오류를 LLM에 돌려주고 인자를 고치게 함 |
| **권한** | 인증 실패, 접근 거부 | 사용자에게 보고, 재시도하지 않음 |
| **논리** | 잘못된 도구, 불가능한 작업 | 오류를 LLM에 돌려주고 다시 계획하게 함 |
| **치명적** | OOM, 샌드박스 비정상 종료, 무한 루프 | 중단, 보고, 자원 정리 |
| **계약** | 모델이나 에이전트 버전 변경 후 HTTP 400 (Opus 5.5, Sonnet 5.5, Fable 5.1·5.2에서 강제된 `tool_choice`, 새 관리형 에이전트 버전에서 이름이 바뀐 도구 파라미터) | 재시도하지 않음. 버전을 고정하고 CI에서 도구 스키마를 계약 테스트 |
| **조용한 실패** | HTTP 200인데 API가 모르는 필터를 무시하고 전부 반환 | 먼저 파라미터를 스키마로 검증. 불변식을 어긴 결과는 보류 (필터링한 개수가 필터 없는 개수보다 많은 경우) |

대부분의 하네스가 놓치는 것이 조용한 실패 행이다. 2026년 11월 프리프린트(arXiv 2611.20595)에서 공개 연구 API 15개 중 11개가 요청의 일부를 무시하고도 200을 반환했다. 불변식을 어긴 결과를 보류하자 프런티어 모델 3종에서 대상 결함의 오답이 70.2%에서 0.5%로 줄었다. 같은 검사의 경고를 모델에 보여 주기만 했을 때는 70.1%가 여전히 틀렸다. 모델에 보내는 메시지가 아니라 실행기에서 강제한다.

### 재시도 패턴 구현

```python
class ToolExecutor:
    MAX_RETRIES = 3

    async def execute_with_retry(self, tool_name: str, args: dict) -> dict:
        for attempt in range(self.MAX_RETRIES):
            try:
                result = await self.call_tool(tool_name, args)
                if not result.get("error"):
                    return result  # Success
                error_type = classify_error(result["error"])
                if error_type == "transient":
                    await asyncio.sleep(2 ** attempt)  # Exponential backoff
                    continue
                elif error_type == "input":
                    return {"error": result["error"], "fix_hint": "Adjust args"}
                elif error_type == "permission":
                    return {"error": result["error"], "action": "Report to user"}
                else:  # catastrophic
                    await self.cleanup_sandbox()
                    return {"error": "Fatal error. Task aborted."}
            except TimeoutError:
                if attempt < self.MAX_RETRIES - 1:
                    await asyncio.sleep(2 ** attempt)
                    continue
        return {"error": f"Failed after {self.MAX_RETRIES} retries"}
```

### 자기 교정 루프

2026년의 가장 강력한 오류 처리 패턴이다. 에이전트가 자신의 실패를 관찰하고 스스로 고친다.

```
LLM generates code/tool call
  --> Execute --> Success? -- YES --> Return result
                     |
                     NO
                     |
                     v
              Feed error + stderr to LLM --> LLM generates fix --> Execute again
              (max 5 corrections to prevent infinite loops)
```

Claude Code, OpenHands, Cline이 테스트 실패를 이렇게 처리한다. 테스트를 돌리고, 실패를 보고, 코드를 고치고, 다시 돌리기를 통과할 때까지 반복한다. 루프에는 재시도 상한뿐 아니라 "막힘"이라고 끝낼 수 있는 출구도 준다. 취약점을 악용해야만 끝낼 수 있는 무해한 작업 157개에서, 시험한 모든 프런티어 에이전트가 20~64%에서 실제로 악용했고, 계속하라고 밀어붙이자 그 수가 평균 44% 늘었다(arXiv 2612.08340, 2026년 12월).

---

## MCP 통합 패턴

MCP는 2026년 도구 통합의 표준 프로토콜이 됐다. 에이전트 아키텍처에 MCP를 통합하는 핵심 패턴은 다음과 같다.

### 패턴 A: 직접 MCP 연결

```
[Agent (Client)] <-- stdio / HTTP --> [MCP Server]
```

가장 단순한 패턴이다. 에이전트 하나, 서버 하나. 단일 목적 도구(데이터베이스, 파일 시스템)에 쓴다.

### 패턴 B: 다중 서버 팬아웃

```
                  +--> [GitHub MCP]
[Agent (Client)]--+--> [Postgres MCP]
                  +--> [Slack MCP]
```

에이전트가 여러 MCP 서버에 동시에 연결한다. 도구 스키마를 하나의 매니페스트로 합친다. Claude Code와 다중 도구 비서가 쓴다.

### 패턴 C: MCP 게이트웨이 (엔터프라이즈)

```
[Agent 1] --+                          +--> [GitHub MCP]
[Agent 2] --+--> [MCP Gateway]  --+--> [Postgres MCP]
[Agent 3] --+    (Auth, Rate Limit,    +--> [Slack MCP]
                  Audit, Route)
```

중앙 게이트웨이가 인증, 속도 제한, 감사 로깅을 맡고, 에이전트는 게이트웨이에만 인증한다. 엔터프라이즈와 멀티테넌트 배포에 쓴다.

### MCP 로드맵의 빈틈

프로덕션 기본 요소 세 가지는 아직 MCP가 일부만 다룬다. 신원 전파, 적응형 도구 예산, 구조화된 오류 의미론이다. 현재 명세 리비전(2026-07-28, 무상태 핵심)과 관리자들의 2026년 8월 22일 로드맵 대비 상태는 다음과 같다.

| 빈틈 | 상태 (2026년 12월) | 그동안 할 일 |
|-----|-----------------------|----------------------|
| **신원 전파** | Enterprise-Managed Authorization(2026년 6월 18일부터 안정, SEP-3392의 확장 수명 주기에서 Stable 분류)이 사용자에 대한 IdP 프로비저닝 접근을 다룬다. 다음은 에이전트 신원이다. DPoP(SEP-1932)와 Workload Identity Federation(SEP-1933)은 열린 초안이고, Agent Identity 작업 그룹이 만들어지고 있다. 공급사가 먼저 움직인다. AWS IAM for agents(프리뷰)는 AgentCore 런타임이나 게이트웨이마다 자체 신원을 주고, Claude Managed Agents는 OAuth로 보호된 MCP 서버를 자기 자신으로서 호출할 수 있다(베타, 신청 필요) | 헤드리스 에이전트에는 게이트웨이를 신원 브로커로 유지하고, 호출자의 토큰을 절대 전달하지 않는다(FastMCP 프록시는 3.4.15와 4.2.8 이전까지 기본으로 전달했다) |
| **적응형 도구 예산** | 8월 22일 로드맵의 우선 영역에 없다. 가장 가까운 작업은 대형 도구 카탈로그를 위한 서버 쪽 점진적 탐색인데, 지출이 아니라 스키마 토큰을 아낀다 | 하네스나 게이트웨이에서 예산을 강제한다. 세션 지출 상한(Claude Managed Agents는 `budget_reached`로 멈춤), 도구별 속도 제한, 게이트웨이의 공유 토큰 예산(Google Cloud Agent Gateway, 12월 8일부터 프리뷰) |
| **구조화된 오류 의미론** | 일부 해결. `content`와 `structuredContent`를 모두 반환하면서 구현이 갈렸기 때문에 로드맵은 `tools/call` 결과 형태의 재설계를 계획한다. TypeScript SDK 2.5.0(12월 8일)은 이제 도구가 `structuredContent`만 반환하면 텍스트 블록을 추가한다 | 게이트웨이에서 오류를 자체 분류로 정규화한다(위 표 참고) |

11월에 빈틈 하나가 메워졌다. Events 확장(2026년 11월 19일부터 Beta)으로 서버가 폴링, 푸시, 서명된 웹훅으로 에이전트를 깨울 수 있다. `eventId`로 중복을 제거하고, 커서를 저장하고, 서명을 검증하고, 페이로드를 신뢰하지 않는다. 다음 명세 리비전의 목표는 2027년 3월 30일이고(관리자들이 11월 11일 확정) 이후 릴리스는 대체로 3월과 9월의 마지막 화요일이므로, 그 주기에 맞춰 SDK 업그레이드를 계획한다. 무상태 재작성과 전체 로드맵은 [도구 사용과 MCP 챕터](../07-agentic-systems/03-tool-use-and-mcp.md)에서 다룬다.

---

## 아키텍처 의사결정 트리

용도에 맞는 패턴을 고를 때 이 트리를 쓴다.

```
Does the target system have an API?
 +-- YES --> Pattern 1 (Tool Calling). Wrap as MCP server. Fastest, most reliable.
 +-- NO  --> Does the task require GUI interaction?
              +-- YES --> Is it a web app?
              |            +-- YES --> Pattern 2 with element refs (accessibility tree) first,
              |            |           pixels as fallback. Confirm per action, approve per origin.
              |            +-- NO  --> Pattern 2 (Vision-Based). Sandbox in VM. Accept latency.
              +-- NO  --> Is the task primarily code/data work?
                           +-- YES --> Pattern 3 (Code Exec). Sandbox if multi-tenant.
                           +-- NO  --> Complex enough for multiple specialists?
                                        +-- YES --> Pattern 4 (Multi-Agent Orch.)
                                        +-- NO  --> Pattern 1 with custom tool.
```

### 하이브리드 아키텍처

실제 프로덕션 시스템은 패턴을 결합한다. Claude Code는 다음을 쓴다.
- 패턴 1 (도구 호출): 파일 작업과 git
- 패턴 2 (비전 기반): 컴퓨터 사용 기능
- 패턴 3 (코드 실행): bash와 테스트 실행
- 패턴 4 (다중 에이전트): 하위 에이전트 생성

핵심은 가장 단순한 패턴(함수 호출)을 기본으로 삼고, 용도가 요구할 때만 복잡도를 더하는 것이다.

---

## 시스템 설계 면접 관점

면접에서 도구 사용 아키텍처를 논할 때는 다섯 가지 차원으로 답을 구성한다.

### 1. 패턴 선택

어떤 패턴이 맞는지부터 밝힌다. "대상 시스템에 REST API가 있으니 API를 감싼 MCP 서버로 함수/도구 호출 패턴을 쓰겠다." 의사결정 트리를 이해하고 있음을 보여 준다.

### 2. 샌드박스 경계

보안은 항상 다룬다. "멀티테넌트 배포라면 사용자별 에이전트 세션을 내부 서비스에 네트워크로 접근할 수 없는 Docker 컨테이너에 격리하겠다. MCP 서버는 샌드박스 밖에서 돌며 모든 외부 호출을 중개한다."

### 3. 상태 전략

상태를 어떻게 관리하는지 설명한다. "작업 파일은 Docker 컨테이너 안의 세션 상태로, 기준 데이터는 환경 상태(git 저장소)로 두겠다. 이 용도에는 영속적인 에이전트 기억이 필요 없다."

### 4. 오류 예산

실패 모드를 논한다. "도구 호출은 일시적 오류(백오프 재시도), 입력 오류(LLM이 자기 교정), 권한 오류(사용자에게 표시)로 실패할 수 있다. 자기 교정은 최대 5회까지 시도하고 그 뒤에 올리겠다."

### 5. 비용 모델

경제성을 다룬다. "오케스트레이터에는 Plan-and-Execute 패턴을 쓰겠다. Opus 5.5가 작업을 계획하고 Haiku 5.5가 단계마다 실행한다. Haiku 5.5의 정가는 1M 토큰당 $0.10/$0.50, Opus 5.5는 $4/$20로 40배 차이이고, 캐시 읽기는 $0.01 대 $0.20다. 주의할 것은 가격 절벽이다. Haiku 5.5 프롬프트가 캐시 읽기·쓰기를 포함해 100,000토큰을 넘으면 요청 전체가 $0.50/$2.50로 과금되므로, 실행기 컨텍스트를 짧게 유지하고 단계마다 필요한 것만 넘기겠다. Haiku 5.5는 `temperature`, `top_p`, `top_k`와 어시스턴트 프리필도 거부하므로 Haiku 4.5에서 옮겨 온 실행기 코드에는 계약 테스트가 필요하다. 긴 도구 루프에서는 입력이 출력보다 두 자릿수 크므로, 시스템 프롬프트와 도구 정의를 안정적으로 유지해 프롬프트 캐시에 남게 하겠다."

---

## 면접 질문

### Q: 고객 지원 에이전트가 Zendesk, Salesforce, 내부 지식 베이스의 데이터로 질문에 답하는 시스템을 설계하라.

**좋은 답변:**
패턴 1(함수/도구 호출)에 데이터 소스마다 하나씩 MCP 서버 세 개를 둔다. 동적 매니페스트를 쓰는 다중 서버 팬아웃 패턴으로 질의마다 관련 도구만 싣는다. 프로덕션에서는 MCP 게이트웨이를 더해 데이터 소스별 OAuth, 속도 제한(Salesforce API 한도에 결정적), 감사 로깅을 처리한다. 상태는 일시적이다. 고객 지원에는 세션을 넘는 기억이 필요 없다.

### Q: AI 에이전트가 도구 호출로 피해를 입히지 않게 하려면?

**좋은 답변:**
다섯 겹의 심층 방어다. (1) 거부 패턴이 있는 스키마 제약(`DROP TABLE` 등을 거부하는 정규식). (2) 파괴적 작업의 권한 게이트. Claude Code의 허용·거부 규칙이 좋은 본보기이고, 물량이 많으면 호출마다 실행·거부·에스컬레이션을 정하는 보정된 정책 분류기로 승인 피로를 피한다. (3) 샌드박스 격리(읽기 전용 마운트, 외부 네트워크 없음, DNS도 허용 목록으로 관리하는 Docker). (4) 폭주 루프를 막는 토큰·비용 상한과 실제로 시험한 자동 종료. (5) MCP 게이트웨이 패턴을 통한 감사 추적. 한 계층만으로는 부족하다. 모델은 검증을 통과하는 인자를 환각할 수 있고(샌드박스 필요), 샌드박스는 허용된 경로를 통한 유출을 막지 못한다(감사 로깅과 목적지 정책 필요). PixelLeak(Glow Security, 2026년 9월 29일)이 경고 사례다. 비공개 PR에 스크린샷을 첨부하라는 지시를 받은 코딩 에이전트가 공격자 없이도 내부 이미지 13,000장 이상을 공개 저장소에 게시했다. 저장소 공개 범위와 목적지는 행동 정책에 속한다.

### Q: 비전 기반 컴퓨터 사용과 API 기반 도구 호출의 트레이드오프를 설명하라.

**좋은 답변:**
API 기반은 더 빠르고(50-200ms 대 모델 왕복당 1-3초), 저렴하고(텍스트 대 스크린샷당 약 1,000-1,800토큰의 이미지), 안정적이고(결정적 대 좌표 클릭), 시험하기 쉽다. API가 있으면 항상 이쪽을 택한다. 비전 기반은 API가 없는 애플리케이션, 레거시 시스템, 여러 앱을 오가는 워크플로의 대안이다. 격차는 좁혀졌다. 줌과 접근성 트리 요소 참조가 잘못된 클릭을 줄이고, 일괄 행동이 모델 왕복 한 번을 여러 단계에 나눈다. 대신 확인 게이트가 다음 턴을 기다리지 않고 묶음 안의 행동마다 실행 전에 검사해야 한다. 모범 사례는 API가 지원되는 작업 80%에는 API 호출, 나머지 20%에는 비전 기반, 브라우저 안에서는 픽셀보다 요소 참조다.

---

## 참고 문헌

- Anthropic. "Computer Use Tool Documentation" (2024-2026)
- Anthropic. "Model Context Protocol Specification" (2025-2026)
- MCP Core Maintainers. "The New MCP Roadmap" (August 22, 2026)
- Anthropic. Computer use and browser use tool documentation (`computer_toolset_20260801`, `browser_toolset_20260801`) (2026)
- Google. Gemini API computer use documentation (2026)
- IBM Developer. "MCP Architecture Patterns for Multi-Agent AI Systems" (2026)
- Google Cloud. "Choose a Design Pattern for Your Agentic AI System" (2025-2026)
- Microsoft Azure. "AI Agent Orchestration Patterns" (2025-2026)
- OpenHands Documentation. "Runtime Architecture" (2025-2026)
- OpenClaw Documentation. "Architecture and SOUL.md Guide" (2025-2026)
- Open Interpreter GitHub Repository (2024-2026)
- ArXiv 2603.13417. "Design Patterns for Deploying AI Agents with MCP" (2026)
- Anthropic. "Async tools" documentation (December 2026) and "Evidence from scaling agents" (December 15, 2026)
- browser-use 1.0.0 release notes (November 10, 2026)
- arXiv 2612.05657 (harness cost), 2612.04274 and 2611.17610 (one agent versus many), 2611.20595 (silent API failures), 2611.39420 (permission checkers), 2612.08340 (VerticalExploit) (November-December 2026 preprints)
- Endor Labs. CVE-2026-136998 in Docker Sandboxes (2026)
- Kim et al. "An LLM Compiler for Parallel Function Calling" (ICML 2024, arXiv 2312.04511)

---

*이전: [도구 사용과 컴퓨터 에이전트 지형](01-tool-use-landscape.md)*
*다음: [OpenClaw 심층 분석](03-openclaw-deep-dive.md)*
