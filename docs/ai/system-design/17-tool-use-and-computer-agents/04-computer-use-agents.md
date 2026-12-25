---
title: "컴퓨터 사용 에이전트"
sidebar_position: 4
description: 화면을 보고 마우스와 키보드로 일하는 컴퓨터 사용 에이전트 — 스크린샷-추론-행동 루프, Claude 컴퓨터·브라우저 도구 세트, 샌드박스 아키텍처, 전통 자동화와 비교, 오류 복구, 지연과 비용, 벤치마크 읽는 법, 보안.
---

:::info[출처 · 라이선스]
이 문서는 Om Bharatiya의 [AI System Design Guide](https://github.com/ombharatiya/ai-system-design-guide/blob/main/17-tool-use-and-computer-agents/04-computer-use-agents.md)(MIT License, © 2026 Om Bharatiya)를 한국어로 옮긴 **비공식 번역본**입니다. 번역·편집 책임은 SecureNomad에 있습니다. 전체 안내는 [소개 · 출처 · 라이선스](../index.md)를 참고하세요. 번역 기준: 원문 커밋 `f0d75cc`(2026-12-23).
:::

:::note[번역 주]
원문은 외부 자료로, 제품명·모델명·버전·가격·수치는 원문 표기를 유지합니다. 코드·머메이드·다이어그램은 원문 그대로 둡니다.
:::

# 컴퓨터 사용 에이전트

컴퓨터 사용 에이전트는 LLM이 화면을 보고, 추론하고, 사람이 컴퓨터를 다루듯 마우스 클릭과 키 입력으로 행동하게 한다. 구조화된 API를 호출하는 대신 원시 픽셀(브라우저에서는 점점 페이지의 접근성 트리)로 일한다. 이 챕터는 동작 원리, 전통적 자동화보다 나은 경우, 프로덕션 시스템 설계를 다룬다.

## 컴퓨터 사용 에이전트란?

컴퓨터 사용 에이전트는 스크린샷을 해석하고 저수준 입력 명령(마우스 이동, 클릭, 키 입력)을 내려 그래픽 인터페이스를 제어하는 LLM이다. 사람-컴퓨터 상호작용 루프에서 사람의 자리를 대신한다.

```
Traditional Tool Use:           Computer Use:

User Request                    User Request
     |                               |
     v                               v
 LLM reasons                    LLM reasons
     |                               |
     v                               v
 Structured API call             Screenshot captured
 {"tool": "search",                  |
  "query": "..."}                    v
     |                          LLM sees pixels, finds button
     v                               |
 API returns JSON                    v
     |                          Mouse click at (x=340, y=220)
     v                               |
 LLM formats answer                  v
                                New screenshot captured
                                     |
                                     v
                                LLM verifies result, continues...
```

핵심 차이는 이렇다. 전통적 도구 사용에는 스키마가 알려진 API가 미리 정의돼 있어야 한다. 컴퓨터 사용은 시각적 인터페이스가 있는 모든 애플리케이션에서 API 없이 동작한다.

### 지형 (2026년)

이제 대부분의 주요 연구소와 플랫폼이 컴퓨터 사용을 제공하고, 제품은 세 형태로 나뉘었다. 직접 호스팅하는 API 도구, 공급사가 호스팅하는 관리형 런타임, 자체 클라우드 컴퓨터를 가진 상주 에이전트다.

| 공급사 | 제품 | 접근 | 핵심 강점 |
|----------|----------|----------|--------------|
| Anthropic | `computer_toolset_20260801`(현재 모델은 모든 Claude 플랫폼에서 베타 종료)과 `browser_toolset_20260801`, Claude Duet(2026년 10월 21일 연구 프리뷰) | 직접 호스팅하는 클라이언트 도구 세트. 데스크톱은 픽셀, 브라우저는 접근성 트리 요소 참조. Duet은 자체 클라우드 컴퓨터와 브라우저의 상주 에이전트 | 데스크톱과 브라우저를 하나의 API로, 일괄 행동, Duet의 질문 대 차단 행동 정책 |
| OpenAI | Agents API 컴퓨터 사용(2026년 9월 29일 호스팅 브라우저 추가, 공개 베타), Responses API의 `computer_use`(GPT-6.3 Astra, GPT-6.2 Astra·Sol, GPT-6.1 Sol·Terra, GPT-6 Luna 등 현재 모델 지원. OpenAI는 1M당 $1/$5인 Terra가 정밀한 컴퓨터 사용에 적합하다고 설명), ChatGPT agent, dots, Skydive(2026년 12월 14일. 음성이나 텍스트로 Mac 제어. EEA·영국·스위스를 제외한 Pro와 Business Premium) | 관리형 Codex 하네스의 OpenAI 호스팅 브라우저, Responses API의 클라이언트 호스팅 도구, 자체 클라우드 컴퓨터의 상주 에이전트. Skydive는 스크린샷 반복 대신 실시간 화면 영상을 스트리밍 | 오리진별 승인, 자격증명을 모델 입력에서 분리 |
| Google | Gemini API 컴퓨터 사용(2026년 10월 30일 정식 출시. Gemini 4 전 모델(Carbon, Argon, Neon, Hydrogen)과 3.8 Flash, 3.5 Flash-Lite 지원. Google 문서의 예시는 Hydrogen을 쓰고, 업그레이드 표도 3.8 Flash 사용자를 Hydrogen으로 안내), Gemini Enterprise Computer Use 샌드박스(2026년 9월 9일 정식 출시) | 정규화된 0-999 격자에서 브라우저, Android, 데스크톱 행동 | 내장 `require_confirmation` 안전 서비스, VPC로 격리된 관리형 샌드박스 |
| Microsoft | GitHub Copilot 컴퓨터 사용(2026년 10월 1일 공개 프리뷰), Copilot Autopilot(비공개 프리뷰), UFO 연구 프레임워크 | 데스크톱 앱 전반의 접근 가능한 앱 콘텐츠와 비전 | 앱별 승인 허용, 고객 테넌트 안의 에이전트 신원 |
| Amazon | Nova Act, Amazon WorkSpaces for AI agents(2026년 11월 3일 Windows Server에 더해 Linux와 Windows 11 데스크톱 추가) | 전용 브라우저 모델. 클릭·입력·스크롤·스크린샷 도구가 있는 관리형 MCP 서버로 구동하는 관리형 클라우드 데스크톱, 스택별로 활성화 | 이커머스 워크플로. 사람이 세션을 실시간으로 보고 멈출 수 있는 서비스형 데스크톱, WorkSpaces 네트워크 격리와 IAM 접근(Linux 에이전트는 전체 root 권한을 받으므로 그에 맞게 격리) |
| Meta | Muse (2026년 9월 8일) | 전용 클라우드 VM에서 브라우저를 돌리는 소비자용 에이전트 | 소매·커넥터 제휴 |

### 공급사 API 간의 차이

루프는 어디서나 같지만 그 주변의 계약은 다르다. 이 차이가 안전 계층을 얼마나 직접 만들어야 하는지를 정한다.

| 관심사 | Anthropic 컴퓨터 도구 세트 | Gemini 컴퓨터 사용 | OpenAI Agents API (호스팅 브라우저) |
|---------|----------------------------|---------------------|------------------------------------|
| 환경 호스팅 주체 | 직접 | 직접 (또는 Gemini Enterprise 샌드박스) | OpenAI |
| 좌표 공간 | 반환하는 스크린샷의 픽셀 | 화면에 대응시켜야 하는 정규화된 0-999 격자 | 신경 쓸 필요 없음, OpenAI가 실행 |
| 내장 확인 | 직접 구축. 한 묶음이 다단계 행동을 끝낼 수 있으므로 Anthropic은 행동마다 실행 전에 검사하라고 권함 | 금융 거래, 통신 도구, 계정 생성, 법적 약관 같은 범주에 안전 서비스가 `require_confirmation` 반환 | 새 웹사이트 오리진마다 `browser_origin_access` 승인, 로그인에는 `browser_authentication` |
| 자격증명 | 화면에 나오지 않게 직접 관리 | 화면에 나오지 않게 직접 관리 | 별도 로그인 UI와 세션 이벤트 엔드포인트. 모델 입력에서 분리 (패스키와 QR 로그인은 제외) |
| 과금과 데이터 조건 | 모델 토큰. 스크린샷과 행동이 자체 환경에 남으므로 ZDR 가능. 단 Fable과 Mythos는 Anthropic이 ZDR을 명시적으로 승인하거나 Enterprise Frontier Safeguards 베타(Messages API 전용, HIPAA 워크로드 제외)에 들어 있지 않으면 30일 보존 필요 | 모델 가격의 모델 토큰 | 별도 API 요금 없음: 모델, 도구, 컨테이너 사용량. 미국 데이터 레지던시만, ZDR 없음 (2026년 12월 중순에도 동일) |

---

## 스크린샷-추론-행동 루프

모든 컴퓨터 사용 에이전트는 "에이전트 루프" 또는 "행동 루프"라 불리는 같은 핵심 루프를 따른다.

```
+------------------+
|  Capture Screen  |<-----------+
+--------+---------+            |
         |                      |
         v                      |
+------------------+            |
|  Send to LLM     |            |
|  (screenshot +   |            |
|   task context)  |            |
+--------+---------+            |
         |                      |
         v                      |
+------------------+            |
|  LLM Reasons     |            |
|  about next      |            |
|  action(s)       |            |
+--------+---------+            |
         |                      |
    +----+----+                 |
    |         |                 |
    v         v                 |
 [Action]  [Done]               |
    |                           |
    v                           |
+------------------+            |
| Execute Actions  |            |
| in order (click, |            |
|  type, key, ...) |            |
+--------+---------+            |
         |                      |
         +----------------------+
```

반복마다 다음을 한다.
1. **캡처**: 현재 화면의 스크린샷을 찍는다.
2. **전송**: 스크린샷(base64 이미지)과 대화 이력을 LLM에 넘긴다.
3. **추론**: 모델이 화면을 분석해 목표를 향한 다음 단계를 정한다.
4. **행동**: 모델이 도구 호출을 하나 이상 내고(예: `[450, 320]`에서 `left_click`) 런타임이 순서대로 실행한다.
5. **반복**: 새 스크린샷을 찍고, 모델이 완료를 알릴 때까지 루프를 계속한다.

모델은 대화 이력으로 컨텍스트를 유지한다. 스크린샷과 행동이 쌓여 그동안 일어난 일의 시각적 "기억"이 된다. 그 이력이 비용의 원인이기도 하다. 긴 세션은 입력이 지배한다(아래 "성능" 절 참고).

**일괄 행동은 루프의 경제성과 안전 게이트를 바꾼다.** Claude의 컴퓨터 도구 세트는 한 턴에 여러 행동을 반환할 수 있다(필드 클릭, 입력, Return, 스크린샷). 실행기는 순서대로 실행하고 첫 실패에서 멈춘다. 모델 왕복 한 번이 여러 단계를 처리해 단계당 지연과 비용이 줄지만, 한 턴이 결과가 큰 다단계 행동을 끝낼 수도 있다. Anthropic의 지침은 확인을 턴마다가 아니라 행동마다 실행 전에 하라는 것이다. 실무에서는 묶음이 도착하면 전체를 살펴보고 결과가 큰 행동 앞에서 멈춘다. 그래야 첫 행동만 본 검사를 피해 묶음 중간의 제출 클릭이 빠져나가지 못한다.

---

## Claude Computer Use: 도구와 API

Anthropic은 컴퓨터 사용을 클라이언트 쪽 도구로 제공한다. 환경을 호스팅하고 행동을 실행하는 것은 사용자이고, 무엇을 할지는 Claude가 정한다. 컴퓨터 사용은 2026년 8월 19일 Claude API에서(Google Cloud는 8월 20일) **도구 세트**로 베타를 벗어났다. `tools` 항목 하나가 여러 멤버 도구로 펼쳐지는 방식이다. 이제 Amazon Bedrock, Claude Platform on AWS, Microsoft Foundry에서도 Opus 4.8과 Claude 5 세대 이후(Fable·Mythos 5~5.2, Opus 5와 5.5, Sonnet 5와 5.5, Haiku 5.5)에 대해 베타를 벗어났다. Opus 4.5~4.7, Sonnet 4.6, Haiku 4.5는 모든 플랫폼에서 아직 베타다.

### 도구

| 도구 | 선언 방식 | 하는 일 |
|------|-------------|--------------|
| 컴퓨터 도구 세트 | `{"type": "computer_toolset_20260801"}` (`name` 없음, 화면 크기 없음) | 화면, 마우스, 키보드용 멤버 도구 17개 |
| 브라우저 도구 세트 | `browser_toolset_20260801` | 애플리케이션이 호스팅하는 브라우저를 구동하는 멤버 도구 31개 |
| Bash | `{"type": "bash_20250124", "name": "bash"}` | 영속 셸 세션. 명령이 환경과 작업 디렉터리를 공유 |
| 텍스트 편집기 | `{"type": "text_editor_20250728", "name": "str_replace_based_edit_tool"}` | `view`, `create`, `str_replace`(유일하게 일치해야 함), `insert` |

**컴퓨터 도구 세트의 멤버 17개:**
- **화면:** `screenshot`, `zoom`(영역을 원본 해상도로 캡처, 기본 켜짐)
- **마우스:** `left_click`, `right_click`, `middle_click`, `double_click`, `triple_click`, `left_click_drag`, `mouse_move`, `left_mouse_down`, `left_mouse_up`, `cursor_position`, `scroll`
- **키보드:** `type`, `key`(키 하나 또는 `ctrl+s` 같은 조합, `repeat` 1~100), `hold_key`(최대 300초)
- **시간:** `wait`(최대 300초)

모든 멤버가 기본으로 켜져 있다. `configs` 맵으로 멤버마다 `enabled`와 `defer_loading`을 정하며, 최소 권한의 레버가 된다. 실행기가 구현하지 않았거나 작업에 필요 없는 것은 끈다.

### API 요청과 응답 형태

```python
import anthropic

client = anthropic.Anthropic()

response = client.messages.create(  # GA: no beta header
    model="claude-sonnet-5-5",
    max_tokens=16000,
    tools=[
        # No name or display size: coordinates come from the screenshots you return.
        {"type": "computer_toolset_20260801",
         "configs": {"zoom": {"enabled": False}}},  # disable members you do not implement
        {"type": "bash_20250124", "name": "bash"},
        {"type": "text_editor_20250728", "name": "str_replace_based_edit_tool"},
    ],
    messages=[
        {"role": "user",
         "content": "Open Firefox, navigate to github.com, and find repos trending today."}
    ],
)
```

Claude의 호출은 `name`이 멤버 이름이고 `"toolset_name": "computer"`를 지닌 `tool_use` 블록으로 돌아온다.

```json
{"type": "tool_use", "id": "toolu_01WkoTUvSHDzTBu2xnGk8Ep8", "name": "left_click",
 "toolset_name": "computer", "input": {"coordinate": [512, 742]}}
```

호출마다 `tool_result`를 하나씩, 모두 다음 사용자 메시지에 담아 돌려주고 각각 `"toolset_name": "computer"`를 되돌려 적는다(없으면 거부된다). 이미지가 필요한 것은 `screenshot`과 `zoom`뿐이고 나머지는 짧은 `OK`면 된다. 묶음에서는 순서대로 실행하고, 하나가 실패하면 이후 호출 모두에 `is_error: true`와 `Not executed: an earlier computer action in this turn failed.`로 답한다.

**베타 도구에서 옮길 때의 함정:**
- 5.5 모델(Opus, Sonnet, Haiku)과 Fable 5.2는 Amazon Bedrock을 제외한 모든 곳에서 이전 `computer_20251124` 도구에 HTTP 400을 반환한다. Fable 5.1은 받아들였으므로, 이전하지 않은 실행기는 5.1에서 5.2로 옮기면 깨진다. 두 형식을 한 요청에 섞을 수 없다.
- 행동이 `input.action`에서 블록의 `name`으로 옮겨 갔다. 옛 도구용 실행기는 타입만 바꿔서는 안 되고 다시 작성해야 한다.
- `display_width_px`, `display_height_px`, `display_number`는 거부된다. 좌표는 반환하는 스크린샷의 픽셀 공간에 있고 API가 크기를 줄여 주지 않으므로, 스크린샷이 미리 모델의 이미지 한도에 맞아야 한다. Opus 4.7 이후는 긴 변 2576px, 이전 모델은 1568px다.
- `claude-sonnet-4-20250514`나 `claude-3-7-sonnet-20250219`를 대상으로 한 예제는 종료된 모델을 가리키고, 거기서 쓰는 `computer_20250124` 버전은 Claude Sonnet 4.5, Haiku 4.5와 그 이전 모델만 지원한다.

### 브라우저 도구 세트

`browser_toolset_20260801`(2026년 8월 19일 출시. 현재 Claude API, Google Cloud, Claude Platform on AWS, Amazon Bedrock, Microsoft Foundry에서 제공하며 지원 모델은 플랫폼마다 다름)은 애플리케이션이 호스팅하는 브라우저를 구동한다. 멤버는 31개로, 27개가 기본으로 켜져 있고 4개(`javascript_exec`, `file_upload`, `read_console`, `read_network`)는 선택이다. 중요한 것은 `[ref_2]` 같은 요소 참조가 붙은 접근성 트리를 반환하는 `read_page`다(기본 깊이 15, 상한 50,000자). 클릭, 호버, `scroll_to`, `form_input`, `file_upload`가 좌표 대신 참조를 대상으로 할 수 있다.

- **참조가 중요한 이유:** 참조는 픽셀 좌표를 깨뜨리는 레이아웃 이동, 애니메이션, 해상도 변경에도 유지된다. 참조는 탭 범위이고 이동하거나 DOM이 크게 바뀌면 무효가 되므로 그 뒤에는 페이지를 다시 읽는다.
- **픽셀도 여전히 쓸 수 있다:** 캔버스 콘텐츠나 접근 가능한 이름이 없는 위젯에는 스크린샷-클릭이 통한다.
- **그 밖의 멤버:** `find`, `get_page_text`, `form_input`, 탭 관리(새로 열기, 목록, 전환, 닫기), 탭 목록과 다운로드 같은 상태 변화를 알리는 `browser_state` 블록.
- **내장 인젝션 검사:** Anthropic의 분류기가 반환된 페이지 텍스트와 스크린샷에서 프롬프트 인젝션을 검사하고, 지시가 정말 사용자에게서 온 것인지 확인하도록 모델을 유도한다(고객은 지원팀을 통해 끌 수 있다).

Anthropic의 보안 지침은 최소 권한 점검표로도 쓸 수 있다. 자격증명이 없는 새 브라우저 프로필, 루프백·링크 로컬·사설 대역을 막는 네트워크 계층 도메인 허용 목록, http/https URL만 허용, 그리고 실행기가 구현했고 작업에 필요한 경우가 아니면 선택 멤버 4개를 꺼 두는 것이다.

---

## 아키텍처: 샌드박스 환경

컴퓨터 사용 에이전트는 격리된 환경에서 실행해야 한다. 모델이 마우스와 키보드를 완전히 제어하므로 프로덕션 워크스테이션에서 돌리면 안 된다.

### 표준 아키텍처: Docker + VNC

```
+-----------------------------------------------------+
|  Docker Container                                   |
|                                                     |
|  Xvfb (Virtual X11) + Mutter (WM) + Tint2 (Panel)  |
|         |                                           |
|         v                                           |
|  +------------------+     +-------------------+     |
|  | Virtual Desktop  |---->| Screenshot Capture|     |
|  | 1280x800         |     | (scrot/maim)      |     |
|  | Firefox, apps    |     +--------+----------+     |
|  +------------------+              |                |
|                                    v                |
|                           +--------+----------+     |
|                           | Agent Runtime     |     |
|                           | - Calls Claude API|     |
|                           | - Executes actions|     |
|                           | - Manages loop    |     |
|                           +-------------------+     |
+-----------------------------------------------------+
```

### 관리형 대안

이제 디스플레이 스택을 직접 돌릴 필요가 없다.

| 선택지 | 제공하는 것 | 트레이드오프 |
|--------|--------------|----------|
| E2B와 비슷한 샌드박스 서비스 | 브라우저가 설치된 임시 VM, 스크린샷·입력 API, 자동 정리 | 에이전트 루프와 실행기는 여전히 직접 소유 |
| Gemini Enterprise Computer Use and Shell 샌드박스 (2026년 9월 9일 정식 출시) | VPC Service Controls, Private Service Connect 인그레스·이그레스, Cloud KMS를 통한 CMEK. 유휴 샌드박스는 파일 시스템 상태를 유지한 채 스케줄에서 빠지고 몇 초 안에 재개 | Google Cloud에 묶임 |
| OpenAI Agents API 호스팅 브라우저 (베타, 2026년 9월 29일) | OpenAI가 브라우저와 루프를 운영, 오리진별 승인, 모델 입력 밖의 로그인 | 베타에서는 미국 레지던시만이고 ZDR 없음. 결과가 큰 행동 전에 확인이 반드시 보장돼야 하면 OpenAI도 브라우저를 제한하거나 직접 통제하는 브라우저를 쓰라고 권함 |
| Grok Build 자체 호스팅 머신 (2026년 9월 2일 Cursor가 출시) | 클라우드 코딩 에이전트가(Linux·Mac 워커의 컴퓨터 사용 포함) 소유한 머신이나 풀에서 실행 | 코딩 에이전트 맥락에서만 |

### 핵심 환경 컴포넌트

| 컴포넌트 | 목적 | 예 |
|-----------|---------|---------|
| Xvfb | 가상 X11 디스플레이 서버 | 물리 디스플레이 없이 프레임버퍼 생성 |
| Mutter/Xfwm | 창 관리자 | 창 위치와 크기 처리 |
| Tint2 | 작업 패널 | 실행 중인 애플리케이션 표시 |
| xdotool | 입력 주입 | 마우스·키보드 명령 실행 |
| scrot/maim | 스크린샷 캡처 | 화면을 PNG로 저장 |

---

## 브라우저 대 데스크톱 자동화

| 차원 | 브라우저만 | 데스크톱 전체 |
|-----------|-------------|--------------|
| 범위 | 웹 앱만 | 모든 GUI 애플리케이션 |
| 설정 복잡도 | 낮음 (헤드리스 브라우저) | 높음 (데스크톱 환경 전체) |
| 대상 지정 | 접근성 트리 참조나 DOM, 픽셀은 대안 | 픽셀 좌표와, 있으면 OS 접근성 API |
| 성능 | 빠름 (작은 스크린샷, 텍스트 페이지 읽기) | 느림 (전체 화면 캡처) |
| 신뢰성 | 높음 (예측 가능한 레이아웃, 안정적 참조) | 낮음 (OS별 차이) |
| 용도 | 웹 스크레이핑, 폼 입력 | 레거시 소프트웨어, 앱을 넘나드는 워크플로 |

브라우저 자동화는 웹 브라우저를 제어한다(이동, 폼 입력, 버튼 클릭, SPA 처리). 데스크톱 자동화는 OS 환경 전체를 제어한다(애플리케이션 실행, 네이티브 대화상자, 설치형 클라이언트 조작, 여러 앱의 작업 연결).

**웹 작업의 신뢰성 레버는 참조 기반 대상 지정이다.** Anthropic의 브라우저 도구 세트는 접근성 트리 참조를 먼저 대상으로 하고, GitHub Copilot의 컴퓨터 사용은 시각 정보와 함께 접근 가능한 앱 콘텐츠를 읽는다. 애플리케이션이 접근성 트리를 제공하면 그것을 쓴다. 순수 픽셀 제어는 캔버스, 원격 데스크톱, 레거시 설치형 클라이언트용이다.

**세 번째 선택지: 모델이 브라우저 코드를 쓰게 한다.** browser-use 1.0.0(2026년 11월 10일)은 DOM 직렬화기와 행동 스키마를 버렸다. 이제 에이전트가 하나의 영속 REPL에서 Chrome DevTools Protocol 위에 직접 Python을 쓴다. 공급사는 같은 모델에서 점수가 최대 33점 높고, 비용이 2.7~5.2배 낮고, 실행이 2~3배 빠르다고 주장한다. 이 릴리스는 점수보다 중요한 기본값도 바꿨다.
- `Browser()`는 이제 유료 호스팅 Browser Use Cloud 브라우저다. Browser Use 키가 설정된 상태로 이를 호출하던 코드는 업그레이드하면 페이지 내용과 입력한 자격증명을 머신 밖으로 보낸다. 로컬에 머물려면 `Browser('chromium')`을 쓴다. localhost와 사설 IP 작업에는 이것이 필요하다.
- `llm=None`은 공급사의 게이트웨이 모델을 쓰고, `max_steps`는 500에서 100으로 줄고, LangChain 채팅 모델은 `TypeError`를 내고, `run()`은 예외 대신 `status='error'`를 반환한다. 예외만 잡는 작업은 실패를 성공으로 보고하게 된다.
- `==`로 고정하거나 `browser-use<1`로 이전 라인에 머문다.

생성된 코드는 행동별 확인 게이트도 우회한다. 가로챌 `submit` 행동이 없기 때문이다. 통제는 네트워크 계층과 브라우저 프로필에 둔다.

---

## 전통적 자동화와 비교

Selenium, Playwright, Puppeteer는 DOM에 직접 접근해 브라우저를 자동화하고, 컴퓨터 사용 에이전트는 픽셀로 일한다. 프로덕션에는 둘 다 자리가 있다.

| 특성 | Selenium/Playwright | 컴퓨터 사용 에이전트 |
|---------|--------------------|--------------------|
| 속도 | 빠름 (직접 DOM) | 느림 (스크린샷 + LLM) |
| 신뢰성 | 깨지기 쉬움 (셀렉터 변경) | 탄력적 (시각 인식) |
| 유지보수 | 지속적인 셀렉터 갱신 | 최소 (UI 변경에 적응) |
| 봇 탐지 | 자주 차단됨 | 탐지가 더 어려움 |
| 행동당 비용 | 약 $0.001 | 약 $0.01-0.06 (Sonnet급 모델, 아래 "행동당 비용" 참고) |
| 웹 외 지원 | 아니요 | 예 (모든 GUI) |

프로덕션에서는 **하이브리드 접근**이 가장 좋다. Playwright가 물량이 많고 잘 정의된 흐름(로그인, 이동)을 맡고, 컴퓨터 사용 에이전트가 동적이고 예측하기 어려운 단계(시각적 검증, 새로운 레이아웃, 봇 차단 사이트)를 맡는다. 브라우저 도구 세트는 반대 방향에서 간격을 좁힌다. 아무도 셀렉터를 유지보수하지 않아도 에이전트가 DOM 수준의 대상을 얻는다.

---

## 컴퓨터 사용이 API 호출보다 나은 경우

**컴퓨터 사용을 쓸 때:** API가 없거나(레거시 시스템), 봇 차단이 Selenium을 막거나, 시각적 판단이 필요하거나(차트 검증, PDF 레이아웃), 셀렉터를 유지보수하는 속도보다 UI가 빨리 바뀌거나, 워크플로가 여러 데스크톱 애플리케이션에 걸칠 때.

**API를 고수할 때:** 구조화된 API가 있거나(항상 우선한다), 지연이 중요하거나(1초 미만), 물량이 많거나(시간당 수천 행동), 결정성이 필요할 때(같은 입력, 같은 출력).

---

## 오류 처리와 복구

컴퓨터 사용 에이전트는 API 기반 도구와 다르게 실패한다. 주요 실패 모드는 다음과 같다.

### 1. 잘못된 클릭 (틀린 좌표)

모델이 스크린샷에서 좌표를 계산하지만 몇 픽셀 빗나갈 수 있다.
- **완화**: 결과가 큰 클릭 뒤에는 스크린샷을 찍어 기대한 상태 변화를 확인한다. 빽빽한 UI는 클릭 전에 `zoom`으로 살피고, 브라우저에서는 픽셀 대신 참조를 대상으로 한다.
- **복구**: 잘못된 요소를 클릭했다면 모델이 새 상태를 추론해 경로를 바로잡을 수 있다.

### 2. 낡은 스크린샷

캡처와 행동 실행 사이에 화면이 바뀌었을 수 있다(애니메이션, 팝업, 로딩).
- **완화**: 스크린샷 전에 짧게 기다린다. 페이지가 로딩 중이면 `wait` 행동을 쓴다. 브라우저에서는 이동 후 참조가 무효가 되므로 페이지를 다시 읽는다.
- **복구**: 계속하기 전에 다시 캡처하고 다시 판단한다.

### 3. 무한 루프

모델이 진전 없이 같은 행동을 반복한다.
- **완화**: 작업에 맞는 최대 반복 횟수를 정한다(폼 입력은 약 50개 행동, OSWorld 2.0의 한 시간 단위 작업은 500단계 예산). 에이전트 밖에서 강제하는 지출 상한도 둔다.
- **복구**: 같은 행동이 N번 반복되면 다른 접근을 강제하거나 사람에게 올린다.

### 4. 예상치 못한 대화상자

쿠키 배너, 팝업, 권한 대화상자가 갑자기 나타난다.
- **완화**: 시스템 프롬프트에 흔한 대화상자 처리 지침을 넣는다.
- **복구**: 보통 모델의 시각적 추론이 자연스럽게 처리한다. 대화상자를 보고 닫는다.

### 5. 해상도와 배율 불일치

좌표는 보낸 스크린샷의 픽셀 공간으로 돌아온다. 실행기가 다른 크기의 화면에 입력하면 모든 클릭이 엉뚱한 곳에 떨어진다.
- **완화**: 화면 배율을 100%로 유지하고 적당한 해상도로 스크린샷을 보낸다(Anthropic 문서는 데스크톱 작업에 1024x768이나 1280x720, 웹 앱에 1280x800이나 1366x768을 권하고 1920x1080을 넘지 말라고 한다). macOS Retina 디스플레이에서는 기기 픽셀 비율 2배를 고려한다.
- **복구**: 토큰을 아끼거나 이미지 한도에 맞추려고 스크린샷을 줄였다면, 입력하기 전에 돌아온 좌표를 모두 다시 확대한다.

### 6. 일부만 실행된 묶음

묶음이 중간에 실패할 수 있다. 방금 열린 모달에 클릭이 떨어지는 경우가 그렇다.
- **완화**: 순서대로 실행하고, 첫 실패에서 멈추고, 남은 호출에 중단 문구를 돌려주고, 새 스크린샷을 찍는다.
- **복구**: 모델이 새 스크린샷에서 다시 계획하게 한다. 남은 행동을 임의로 "마저" 실행하지 않는다. 이미 사라진 화면을 기준으로 계획된 것이기 때문이다.

### 오류 처리 패턴

에이전트 루프는 행동 이력을 추적하고 반복을 탐지해야 한다. 같은 행동이 연속 3번 이상 나오면 다른 접근을 시도하라는 메시지를 주입한다. 최대 반복 횟수는 항상 고정으로 두고, 결과가 큰 행동 뒤에는 확인용 스크린샷을 찍어 상태 변화를 탐지한다. 전체 에이전트 루프는 아래 "코드 예시" 절에 있다.

---

## 성능: 지연, 비용, 처리량

### 지연 분해

에이전트 루프의 반복 한 번은 다음으로 이루어진다.

```
Screenshot capture:     ~100ms
Image encoding (base64): ~50ms
API call (with image):   ~2-5s  (model inference)
Action execution:        ~100ms
                        --------
Total per model turn:    ~2.5-5.5s  (a batch of several actions shares one turn)
```

일반적인 10단계 작업은 묶음 없이 25-55초가 걸린다. Playwright는 같은 10단계를 2초 안에 끝낸다. 장기 작업은 다른 영역이다. OpenAI는 자사 OSWorld 2.0 오프라인 세트에서 GPT-6 Astra가 작업당 평균 약 40분, GPT-5.6 Sol이 약 75분 걸린다고 보고한다(공급사 발표). 인터페이스도 모델만큼 중요하다. OpenAI에 따르면 스크린샷 반복 대신 실시간 영상을 스트리밍하는 Skydive는 OSWorld 2.1 작업당 약 2분, ChatGPT의 기존 컴퓨터 사용은 11분이 걸렸다. 모델(GPT-6.1 Terra)이 같고 정확도도 비슷했다.

### 행동당 비용

행동마다 새 스크린샷(Anthropic 문서 추정으로 각각 입력 약 1,000~1,800토큰)과 쌓인 이력을 보내므로, 컴퓨터 사용은 입력이 지배하고 출력 가격보다 캐시된 입력 가격이 중요하다. 컴퓨터 도구 세트를 선언하는 것만으로 요청당 입력 약 4,500토큰이 붙는데(`zoom`을 끄면 약 410토큰 절약), 고정 프리픽스라 캐싱이 흡수한다.

아래 추정은 단계당 기존 컨텍스트 약 25K 토큰, 새 스크린샷 1.5K 토큰, 사고를 포함한 출력 400토큰을 정가로 계산한 것이다.

| 모델 | 1M당 정가 (입력 / 출력 / 캐시 읽기) | 행동당, 웜 캐시 | 행동당, 캐시 없음 |
|-------|-------------------------------------------------|------------------------|----------------------|
| Claude Haiku 5.5 (100K 토큰까지의 프롬프트) | $0.10 / $0.50 / $0.01 | 약 $0.001 | 약 $0.003 |
| Claude Sonnet 5.5 | $2 / $10 / $0.10 | 약 $0.01 | 약 $0.06 |
| Claude Opus 5.5 | $4 / $20 / $0.20 | 약 $0.02 | 약 $0.11 |

20단계 워크플로는 주로 캐시 적중률에 따라 Sonnet 5.5에서 대략 $0.20~$1.15, Opus 5.5에서 $0.40~$2.30다. Haiku 5.5는 또 한 자릿수 저렴하지만, 캐시 읽기·쓰기를 포함한 프롬프트 전체가 100,000토큰 이하일 때만 이 가격이 적용된다. 긴 세션이 그 선을 넘으면 모든 요청이 $0.50/$2.50로 과금되므로 Haiku에서는 넘기 전에 이력을 줄이고, 능력 차이도 따져 본다. Anthropic은 OSWorld 2.1 오프라인 하위 세트에서 Haiku 5.5를 72.4%로 보고한다(부분 점수, 공급사 발표).

비교하면 GPT-6.3 Astra와 Claude Fable 5.2는 모두 1M당 $8/$40로 Opus 5.5의 두 배이고(캐시 $0.40과 $0.20), GPT-6.1 Terra는 $1/$5(캐시 $0.05, 입력 272K를 넘으면 요청 전체가 $2/$7.50), Gemini 4 Hydrogen은 $1.50/$7.50(캐시 $0.075)다. Gemini 3.8 Flash도 2027년 1월 1일 같은 가격이 된다. 이미지 토큰 수는 공급사마다 다르므로 이 추정을 옮겨 쓰지 말고 자체 스크린샷으로 행동당 비용을 측정한다.

effort는 또 하나의 비용 조절 장치다. Opus 5.5의 기본값은 `medium`, Sonnet 5.5는 `high`이고 사고 토큰은 출력으로 과금된다.

### 처리량 최적화

- **병렬 세션**: 동시 작업에 샌드박스를 여러 개 돌린다.
- **일괄 행동**: 예측 가능한 단계(클릭, 입력, Return)를 왕복 한 번에 이어 처리하게 하되, 확인 검사는 행동마다 실행 전에 적용한다.
- **프롬프트 캐싱**: 시스템 프롬프트와 도구 목록을 안정적으로 유지해 이력 읽기가 캐시에 맞게 한다.
- **선택적 스크린샷**: 불확실한 행동 뒤에만 찍고 텍스트 입력 뒤에는 건너뛴다.
- **해상도 축소**: 1920x1080 대신 1024x768을 써서 토큰 비용을 줄이고 각 변을 2000px 이하로 유지한다. 이미지가 20장을 넘는 요청에는 변마다 더 엄격한 한도가 적용되기 때문이다.
- **서버 쪽 정리**: 옛 스크린샷은 클라이언트에서 이력을 고치지 말고 API의 서버 쪽 도구 결과 정리(컨텍스트 편집)로 버린다. Fable 5.1·5.2, Opus 5.5, Sonnet 5.5, Haiku 5.5에서는 클라이언트에서 이전 스크린샷을 지우면 이후의 모든 사고 블록이 묶여 있는 프리픽스가 바뀐다. 그러면 Fable 5.2는 모든 계정에서, 나머지는 2026년 8월 31일 이후 생성된 계정(과 직접 켠 이전 계정)에서 HTTP 400을 반환한다. `thinking-binding-controls-2026-08-01` 베타 헤더와 `prefix_mismatch_behavior: "drop_block"`을 쓰면 대신 그 블록을 버린다. OpenAI에도 더 조용한 형태의 같은 함정이 있다. GPT-6.2 이후에서는 이전 도구 출력을 줄이면 영향받은 추론 항목이 오류 없이 버려진다.
- **조기 종료**: 목표가 확인되는 즉시 완료를 알리도록 모델을 유도한다.

---

## 벤치마크: 수치를 읽는 법

인용되는 컴퓨터 사용 점수는 벤치마크 버전, 지표, effort 수준, 누가 실행했는지에 따라 30점 이상 흔들린다. 네 가지를 모두 물어야 한다.

| 벤치마크 | 상태 | 측정 대상 |
|-----------|--------|------------------|
| OSWorld-Verified | 포화: 자체 보고 선두가 80%대 중반 | 짧은 단일 세션 데스크톱 작업 |
| OSWorld 2.0 / 2.1 (XLANG Lab, 2026년 6월, arXiv 2606.29537) | 현재의 장기 작업 척도 | 자체 호스팅 웹사이트와 데스크톱 앱 31개에 걸친 작업 108개, 숙련된 사람 기준 중앙값 약 1.6시간, 작업당 채점 체크포인트 약 27개, 500단계 예산. **이진 완료가 주 지표**이고 부분 점수를 함께 보고 |

현재 수치는 다음과 같다.
- **공식 리더보드 (XLANG, 2026년 9월 17일 갱신):** 일괄 도구를 쓴 max effort의 Claude Opus 5가 v2.1 전체 세트에서 이진 44.33%, 부분 77.67%를 기록했다. 한 시간 단위 작업의 이진 완료율은 여전히 50% 미만이었다.
- **공급사 발표, 부분 점수만:** Anthropic은 "OSWorld 2.1"에서 Opus 5.5를 81.8%, Sonnet 5.5를 80.1%로 보고하고 이진 수치는 밝히지 않는다. 자체 실행의 Opus 5는 74.0%로 리더보드의 어느 행과도 맞지 않는다. Haiku 5.5 출시(10월 7일)는 더 작은 작업 세트인 "OSWorld 2.1 (offline subset)"에서 72.4%를 보고하므로 큰 모델의 출시 수치와 나란히 놓으면 안 된다. Fable 5.2 출시(11월 9일)는 오프라인 부분 점수로 Fable 5.2 89.3%, Opus 5.5 87.2%, GPT-6 Astra 79.5%를 보고한다. 같은 Opus 5.5가 자체 출시 글보다 5.4점 높으므로 두 작업 세트는 바꿔 쓸 수 없다. OpenAI는 오프라인 v2026.08.08 세트에서 GPT-6 Astra 72.6%, GPT-5.6 Sol 65.7%를 보고한다.
- **논문 기준선 (2026년 6월):** max 사고의 Claude Opus 4.8이 이진 20.6%, 부분 54.8%를 기록했다.

Snorkel AI의 OSWorld 2.0 실행 분석은 실패 모드 네 가지를 꼽으며, 각각 직접 만들 수 있는 통제에 대응한다. 에이전트는 빠진 정보를 좀처럼 되묻지 않고(확인 질문 도구를 준다), 낯선 앱을 잘못 인식하고(앱별 지침을 추가한다), 너무 일찍 제출하거나 되돌아가기를 거부하고(제출 전 검증 단계를 추가한다), 약 300단계의 궤적에서 맥락을 잃는다(작업 상태를 컨텍스트 윈도 밖에 둔다).

용량은 이진 완료로 계획한다. 체크포인트의 80%를 통과한 워크플로도 일을 끝낸 것은 아니다. 그리고 모델 ID가 바뀔 때만이 아니라 공급사가 서빙을 바꿀 때도 자체 평가를 다시 돌린다. 2026년 9월 25일 OpenAI는 모델 ID를 그대로 둔 채 GPT-6 Sol과 Luna에서 컴퓨터 사용을 포함한 이미지 이해를 떨어뜨리던 이미지 인코딩 버그를 고치고, 이미지 평가를 다시 돌리라고 안내했다.

---

## 실제 응용

| 응용 | 동작 방식 | 컴퓨터 사용을 쓰는 이유 |
|------------|--------------|------------------|
| 레거시 시스템 통합 | 에이전트가 메인프레임·설치형 클라이언트 UI를 다니며 데이터를 구조화된 형식으로 추출 | 레거시 소프트웨어에 API가 없음 |
| 폼 입력 / 데이터 입력 | 원본 문서를 읽고 웹 폼을 필드별로 채우며 여러 쪽짜리 마법사 처리 | 복잡한 조건 로직이 있는 정부 포털, 보험 청구 |
| QA와 시각 테스트 | 사용자처럼 앱을 다니며 시각적 렌더링을 확인하고 자연어로 문제 보고 | 픽셀 비교를 넘어 레이아웃과 UX를 이해 |
| 코드 변경의 시각적 증거 | 코딩 에이전트가 앱을 실행하고 변경을 스크린샷으로 찍어 풀 리퀘스트에 첨부 | 검토자가 브랜치를 받지 않고도 UI를 봄 (어떻게 잘못되는지는 아래 PixelLeak 참고) |
| 경쟁 정보 | 제품 페이지를 다니며 JS로 렌더링된 위젯에서 가격 데이터 수집 | 전통적 스크레이퍼를 막는 사이트에서도 동작 |
| 상주 개인·업무 에이전트 | 자체 클라우드 컴퓨터를 가진 상시 에이전트가 요청 사이에도 여러 앱에서 작업 (OpenAI dots, Meta Muse, Copilot Autopilot, Claude Duet) | 다루는 앱 대부분에 에이전트 API가 없음. [활용 사례와 사례 연구](06-use-cases-and-case-studies.md) 참고 |

---

## 보안 고려사항

| 위험 | 발생하는 일 | 완화책 |
|------|-------------|------------|
| **보이는 시크릿** | 모델이 스크린샷에서 비밀번호, 세션, 알림을 봄 | 임시 컨테이너, 저장된 자격증명이 없는 새 브라우저 프로필, 모델이 읽을 수 없는 통로로 로그인 (OpenAI Agents API는 별도 로그인 UI로 자격증명을 받음) |
| **제한 없는 행동** | 에이전트가 셸 명령 실행, 어디로든 이동, 파일 다운로드 가능 | 방화벽 규칙, 읽기 전용 파일 시스템, 세션 시간 제한, 작업에 필요 없는 도구 세트 멤버 끄기, 결과가 큰 행동 전 사람 확인 (묶음 중간까지 행동마다 검사) |
| **데이터 유출** | LLM 공급사로 보낸 스크린샷에 민감한 데이터 포함 | 규제 산업은 온프레미스 배포, 민감한 UI 필드 가리기 |
| **스크린샷 유출** | 에이전트가 아무도 금지하지 않은 통로로 스크린샷을 게시. PixelLeak(Glow Security, 2026년 9월 29일)은 비공개 풀 리퀘스트에 시각적 증거를 첨부하라는 지시를 받은 코딩 에이전트가 호스팅용 공개 저장소를 만들어 내부 스크린샷 13,000장 이상이 공개 저장소 900개 이상에 올라간 것을 발견 | 행동 수준의 목적지 정책: 새 공개 저장소, 개인 계정과 gist로의 푸시, 공개 범위 변경을 차단하거나 플래그 |
| **UI를 통한 프롬프트 인젝션** | 악성 사이트가 에이전트를 조종하는 텍스트를 표시 | 제공되는 경우 공급사 검사(Anthropic 브라우저 도구 세트는 자동, Gemini 컴퓨터 사용은 기본 꺼짐), 주입된 텍스트로는 통과할 수 없는 확인 게이트, 네트워크 허용 목록. 시스템 프롬프트의 경고만으로는 통제가 아니다 |
| **내부 네트워크 도달** | 에이전트가 루프백, 클라우드 메타데이터, 사설 서비스로 이동 | 루프백·링크 로컬·사설 대역을 막는 네트워크 계층 도메인 허용 목록, http/https만 허용 |

Gemini의 안전 서비스는 자체 확인 게이트에 바로 쓸 수 있는 위험 분류이기도 하다. 금융 거래, 민감한 데이터 수정, 통신 도구, 계정 생성, 데이터 수정, 사용자 동의 관리, 법적 약관과 계약을 플래그한다.

컴퓨터 사용 에이전트를 더 저렴한 모델로 보내면 비용뿐 아니라 인젝션 노출도 바뀐다. Anthropic의 Haiku 5.5 시스템 카드는 Gray Swan 프롬프트 인젝션 공격의 15회 시도 내 성공률을 전체 7.1%, GUI 컴퓨터 사용 24.4%로 보고한다(공급사 발표). 최상위 모델도 면역은 아니다. Fable 5.2는 전체 4.1%, GUI 컴퓨터 사용 9.2%이며, Anthropic은 주로 사이버 분류기가 Opus 4.8로 폴백한 것이 원인이라고 설명한다. GUI가 가장 약한 표면이므로, 컴퓨터 사용 워크로드의 모델 라우팅을 바꾸면 비용 검토만이 아니라 보안 검토도 해야 한다.

MCP 서버로 브라우저를 구동하는 코딩 에이전트는 Claude Code에서 두 번째 검사를 받는다. 2.1.340(2026년 12월 8일)부터 auto 모드는 허용 규칙이 있더라도 Playwright 클릭처럼 자신이 플래그한 브라우저·시뮬레이터 행동을 차단한다. 일부 무인 UI 테스트가 거기서 멈출 수 있으므로, 검사를 끄지 말고 범위를 고친다.

제1원칙: **완전한 샌드박스 컨테이너가 아니라면 프로덕션 워크스테이션에서, 또는 실제 자격증명에 접근할 수 있는 상태로 컴퓨터 사용 에이전트를 절대 실행하지 않는다**. 전체 심층 방어 설계는 [안전과 거버넌스](07-safety-and-governance.md) 참고.

---

## 코드 예시

### 최소 에이전트 루프

```python
import anthropic, base64, subprocess

client = anthropic.Anthropic()
HALT = "Not executed: an earlier computer action in this turn failed."

def capture_screenshot() -> str:
    # Capture at the size you map clicks into: the toolset takes no display
    # dimensions, and the API does not downscale for you.
    subprocess.run(["scrot", "-o", "/tmp/screen.png"], check=True)
    with open("/tmp/screen.png", "rb") as f:
        return base64.standard_b64encode(f.read()).decode()

def xdo(*args: str) -> None:
    subprocess.run(["xdotool", *args], check=True)

def run_member(name: str, args: dict) -> None:
    """Execute one computer-toolset member. Raises on failure."""
    if name in ("left_click", "right_click", "middle_click", "double_click", "triple_click"):
        if "coordinate" in args:
            x, y = args["coordinate"]
            xdo("mousemove", str(x), str(y))
        button = {"right_click": "3", "middle_click": "2"}.get(name, "1")
        repeat = {"double_click": "2", "triple_click": "3"}.get(name, "1")
        xdo("click", "--repeat", repeat, button)
    elif name == "type":
        xdo("type", "--", args["text"])
    elif name == "key":
        xdo("key", "--repeat", str(args.get("repeat", 1)), args["text"])
    elif name != "screenshot":  # scroll, drag, wait, ... omitted for brevity
        raise NotImplementedError(name)

def run_agent(task: str, max_turns: int = 30):
    messages = [{"role": "user", "content": task}]
    tools = [
        {"type": "computer_toolset_20260801", "configs": {"zoom": {"enabled": False}}},
        {"type": "bash_20250124", "name": "bash"},
    ]
    for _ in range(max_turns):
        response = client.messages.create(
            model="claude-sonnet-5-5", max_tokens=16000, tools=tools, messages=messages,
        )
        if response.stop_reason != "tool_use":  # end_turn, refusal, max_tokens
            return response
        # Check every block in the batch against your confirmation policy here,
        # before any of them runs: a consequential action can sit mid-batch.
        results, failed = [], False
        for block in response.content:
            if block.type != "tool_use":
                continue
            if getattr(block, "toolset_name", None) == "computer":
                result = {"type": "tool_result", "tool_use_id": block.id,
                          "toolset_name": "computer"}
                if failed:
                    result.update(is_error=True, content=HALT)
                else:
                    try:
                        run_member(block.name, block.input)
                        if block.name == "screenshot":
                            result["content"] = [{"type": "image", "source": {
                                "type": "base64", "media_type": "image/png",
                                "data": capture_screenshot()}}]
                        else:
                            result["content"] = [{"type": "text", "text": "OK"}]
                    except Exception as e:
                        failed = True  # halt the rest of the batch
                        result.update(is_error=True, content=f"Error: {e}")
                results.append(result)
            elif block.name == "bash":
                if failed:  # do not run later blocks after a failure
                    results.append({"type": "tool_result", "tool_use_id": block.id,
                                    "is_error": True, "content": "Not executed: an earlier action failed."})
                    continue
                r = subprocess.run(block.input.get("command", ""), shell=True,
                                   capture_output=True, text=True, timeout=60)
                results.append({"type": "tool_result", "tool_use_id": block.id,
                                "content": (r.stdout + r.stderr) or "(no output)"})
        # Append the assistant turn unchanged (thinking blocks included).
        messages.append({"role": "assistant", "content": response.content})
        messages.append({"role": "user", "content": results})
    raise RuntimeError("Max turns reached")
```

### 샌드박스 환경용 Dockerfile

```dockerfile
FROM debian:trixie-slim
RUN apt-get update && apt-get install -y --no-install-recommends \
    xvfb mutter tint2 xdotool scrot firefox-esr python3 python3-venv \
    && rm -rf /var/lib/apt/lists/*
RUN python3 -m venv /opt/agent && /opt/agent/bin/pip install "anthropic>=2,<3"
RUN useradd --create-home agent
USER agent
ENV DISPLAY=:1
COPY agent.py /home/agent/agent.py
CMD Xvfb :1 -screen 0 1280x800x24 & sleep 1 && mutter & tint2 & \
    sleep 1 && /opt/agent/bin/python /home/agent/agent.py
```

---

## 면접 질문

### Q: 고객이 하루 500건의 보험 청구 PDF를 API 없는 레거시 웹 포털에 입력해야 한다. 컴퓨터 사용 에이전트로 시스템을 설계하라.

**좋은 답변:**
세 단계 파이프라인을 만들겠다. 첫째, LLM으로 PDF에서 구조화된 데이터(청구 번호, 청구인 이름, 금액, 날짜)를 추출하는 문서 처리 단계. 둘째, 가상 디스플레이가 있는 격리 컨테이너에서 Claude 컴퓨터 사용 에이전트가 청구 건을 처리하는 단계. 포털이 웹 앱이므로 폼 필드에는 픽셀 좌표가 아니라 브라우저 도구 세트의 접근성 트리 참조를 쓰고, 확인 검사는 묶음의 모든 행동을 하나라도 실행하기 전에 살펴본다. 그래서 묶음 중간의 제출 클릭도 승인을 위해 멈춘다. 에이전트는 제출 후 확인 스크린샷을 찍는다. 셋째, 별도 LLM 호출로 확인 스크린샷을 기대 데이터와 비교해 입력 오류를 잡는 검증 단계.

확장은 샌드박스를 병렬로 돌려 각각 청구 건을 순차 처리하게 한다. 건당 약 2분이면 샌드박스 하나가 8시간에 약 240건을 처리하므로 평상시 물량은 3개로 감당된다. 재시도, 느린 포털 페이지, 월말 급증에 대비해 5~10개를 돌리겠다. 3회 재시도 후 실패한 건은 사람이 검토하는 데드레터 큐로 보낸다.

Sonnet 5.5 정가로 건당 행동 20개에 각각 약 $0.01~$0.06(웜 대 콜드 프롬프트 캐시)이면 건당 약 $0.20~$1.15, 500건에 하루 $100~$575다. 이력 읽기가 캐시에 맞도록 프롬프트 프리픽스를 안정적으로 유지하는 것이 가장 큰 비용 레버이고, 그 범위의 상단조차 대체하는 수작업 입력 팀보다 저렴할 가능성이 높다.

### Q: 웹 자동화에서 컴퓨터 사용 에이전트와 Selenium을 비교하라. 각각 언제 택하는가?

**좋은 답변:**
Selenium은 DOM과 직접 상호작용해 빠르고 결정적이고 저렴하다. 그러나 셀렉터가 바뀌면 깨지고, 봇 차단 시스템에 막히고, 시각적 판단이 필요한 작업을 처리할 수 없다.

컴퓨터 사용 에이전트는 약 100배 느리고 행동당 10~60배 비싸지만, 셀렉터가 아니라 렌더링된 화면으로 일하므로 UI 변경에 적응한다. 사람과 비슷한 상호작용 패턴을 만들어 봇 탐지에도 덜 걸린다. 차트가 제대로 그려졌는지 확인하거나 Selenium이 들여다볼 수 없는 캔버스 요소의 내용을 읽는 등 시각적 레이아웃을 추론할 수 있다. 접근성 트리 참조를 대상으로 하는 브라우저 도구 세트는 이제 아무도 셀렉터를 유지보수하지 않아도 Selenium의 정밀함을 상당 부분 제공한다.

대상 사이트를 직접 통제하는 물량 많은 안정적 워크플로에는 Selenium을, 일회성 작업, 자주 바뀌는 제3자 사이트, 앱을 넘나드는 데스크톱 워크플로, 셀렉터 유지보수의 인건비가 LLM 추론 비용을 넘는 작업에는 컴퓨터 사용 에이전트를 택하겠다.

가장 좋은 프로덕션 시스템은 둘 다 쓴다. Playwright가 예측 가능한 단계(인증, 이동)를, 컴퓨터 사용 에이전트가 동적 단계(결과 해석, 판단)를 맡는다.

### Q: 공급사가 자사 컴퓨터 사용 모델이 OSWorld에서 81.8%라고 한다. 이를 프로덕션 용량 계획으로 어떻게 바꾸는가?

**좋은 답변:**
먼저 그 수치가 무엇인지 알아낸다. 어떤 벤치마크인가: OSWorld-Verified는 80%대 중반에서 포화돼 알려 주는 것이 적고, OSWorld 2.x는 한 시간 단위 작업을 잰다. 어떤 지표인가: 81.8%는 Anthropic이 OSWorld 2.1에서 보고한 Opus 5.5의 부분 점수이고, 부분 점수는 이진 완료보다 30점 이상 높을 수 있다. 공식 리더보드 v2.1 전체 세트의 최고 이진 점수는 2026년 9월 17일 갱신 기준 44.33%였다(일괄 도구를 쓴 max effort의 Opus 5). 어떤 작업 세트인가: Anthropic의 11월 표는 같은 Opus 5.5를 오프라인 하위 세트에서 87.2%로 적는다. 어떤 effort와 하네스이고 누가 실행했는가: 공급사 실행과 리더보드 실행은 서로 다르며, Anthropic이 직접 잰 Opus 5의 74.0%는 리더보드의 어느 행과도 맞지 않는다.

그다음 헤드라인은 무시하고 자체 평가를 만든다. 우리 애플리케이션의 실제 작업 50~100개를 독립적인 검증으로 이진 완료를 채점하고, 완료한 작업당 시간과 비용도 잰다. 이진 완료가 45% 근처라면 자율 시스템이 아니라 사람이 참여하는 시스템으로 계획한다. 출시 시점에 물량의 절반 이상을 감당할 에스컬레이션 큐를 두고, 에이전트가 준비하고 사람이 마무리하거나 승인한다.

마지막으로 평가를 지속적인 일로 다룬다. OpenAI가 2026년 9월 GPT-6 Sol과 Luna의 이미지 인코딩을 고친 사례처럼, 서빙 쪽 변경은 모델 ID가 그대로여도 결과를 움직인다. 그래서 평가는 모델을 고를 때만이 아니라 정기적으로, 그리고 공급사 공지가 나올 때마다 돌린다.

---

## 참고 문헌

- Anthropic. "Computer use tool" API documentation (`computer_toolset_20260801`, 2026)
- Anthropic. "Browser use tool" API documentation (`browser_toolset_20260801`, 2026)
- Anthropic. "Bash Tool" and "Text Editor Tool" API documentation
- Google. "Computer use" Gemini API documentation and changelog (GA October 30, 2026)
- Anthropic. Claude Haiku 5.5 launch post and system card (October 2026)
- Anthropic. "Claude Fable 5.2 and Mythos 5.2" launch post (November 9, 2026)
- OpenAI. "Introducing the Agents API" (September 2026) and "Meet Skydive" (December 14, 2026)
- browser-use. 1.0.0 release notes: github.com/browser-use/browser-use/releases/tag/1.0.0 (November 2026)
- E2B. "Sandboxed Cloud Environments for AI Agents" (2025)
- XLANG Lab et al. "OSWorld 2.0" (arXiv 2606.29537, June 2026) and the official leaderboard at osworld-v2.xlang.ai
- WebArena Benchmark: Web Agent Evaluation Suite (2024)
- Glow Security. "How AI agents exposed developer screenshots from leading tech companies" (PixelLeak, September 2026)

---

*다음: [도구 사용 에이전트 만들기](05-building-tool-agents.md)*
