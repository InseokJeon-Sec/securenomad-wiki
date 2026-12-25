---
title: "OpenClaw 심층 분석: 오픈소스 개인 AI 에이전트"
sidebar_position: 3
description: 메시징 앱을 인터페이스로 쓰는 자체 호스팅 개인 AI 에이전트 OpenClaw — Gateway와 채널 어댑터 구조, 스킬 시스템, LLM 공급사 설정, 보안 모델과 하드닝, 배포, 한계, 공급사 정책 위험, 시스템 설계 관점.
---

:::info[출처 · 라이선스]
이 문서는 Om Bharatiya의 [AI System Design Guide](https://github.com/ombharatiya/ai-system-design-guide/blob/main/17-tool-use-and-computer-agents/03-openclaw-deep-dive.md)(MIT License, © 2026 Om Bharatiya)를 한국어로 옮긴 **비공식 번역본**입니다. 번역·편집 책임은 SecureNomad에 있습니다. 전체 안내는 [소개 · 출처 · 라이선스](../index.md)를 참고하세요. 번역 기준: 원문 커밋 `f0d75cc`(2026-12-23).
:::

:::note[번역 주]
원문은 외부 자료로, 제품명·모델명·버전·가격·수치는 원문 표기를 유지합니다. 코드·머메이드·다이어그램은 원문 그대로 둡니다.
:::

# OpenClaw 심층 분석: 오픈소스 개인 AI 에이전트

OpenClaw는 메시징 플랫폼을 주 인터페이스로 삼아 LLM으로 작업을 실행하는 **오픈소스 자체 호스팅 개인 AI 에이전트**다. WhatsApp, Telegram, Slack, Discord, Signal로 말을 걸면 셸 명령을 실행하고, 브라우저를 제어하고, 캘린더를 관리하고, 이메일을 처리하고, 다단계 워크플로를 조율하며 응답한다.

## OpenClaw란

OpenClaw의 특징은 다음과 같다.

- **개인 AI 에이전트**: 챗봇이 아니라 사용자를 대신해 행동하는 자율 에이전트
- **자체 호스팅**: 자신의 머신, VPS, Raspberry Pi에서 실행하므로 데이터를 직접 통제
- **메시징 네이티브**: 이미 쓰는 채팅 앱(WhatsApp, Telegram, Slack, Discord, Signal, iMessage, Teams 등 20개 이상)에서 동작
- **LLM 독립적**: Claude, GPT, Gemini, Muse Spark, DeepSeek, 로컬 모델과 동작 (2026년 가을 릴리스에서 GPT-6.1 Sol, GPT-6 Astra, Fable 5.1, Muse Spark 1.3 추가. 더 새로운 것은 릴리스 노트 확인)
- **스킬로 확장**: 번들 스킬 약 50개(번들 플러그인이 더 제공), 공개 레지스트리(ClawHub), 맞춤 스킬을 쓰는 단순한 형식
- **오픈소스**: MIT 라이선스, 2026년 11월 초 GitHub 스타 약 394K, 포크 83K
- **재단 관리**: 핵심 팀을 고용하고 릴리스에 서명하는 독립 501(c)(3) 단체 OpenClaw Foundation이 관리한다. 유료 티어, 호스팅 서비스, 토큰이 없고, README는 OpenAI를 소유자가 아닌 후원자로 설명한다(Amazon, Red Hat, NVIDIA, GitHub도 후원·인프라 지원에 참여)
- **두 갈래 릴리스**: 달력식 버전 빌드(2026년 12월 15일 2026.12.12)와, 프로젝트가 LTS로 취급하는 게이트웨이 전용 extended-stable 빌드(12월 14일 2026.11.33). 프로덕션 게이트웨이는 extended-stable에 고정하고, 2026.11.4(달력식) 또는 2026.10.33(extended-stable)을 보안 하한선으로 삼는다(아래 "중요 보안 경고" 참고)

```
# The simplest way to start (macOS / Linux / WSL2)
curl -fsSL https://openclaw.ai/install.sh | bash

# Or via npm (Node 24.16+ or 26.1+; Node 26 recommended)
# --allow-scripts needs npm 11.16+; drop it on older npm
npm install -g openclaw@latest --allow-scripts=openclaw
openclaw onboard --install-daemon
openclaw gateway status
```

**챗봇과의 핵심 차이:**
- 일반 채팅 비서: 입력하면 텍스트로 답한다
- OpenClaw: 입력하면 **일을 한다**. 명령을 실행하고, 파일을 편집하고, 이메일을 보내고, 스마트홈 기기를 제어하고, 캘린더를 관리한다

채팅 비서도 반대편에서 이 간격을 좁히고 있다. OpenAI dots(2026년 9월 29일 발표)와 Meta Muse(9월 8일)는 호스팅형 비서에 자체 클라우드 컴퓨터를 주고, Anthropic은 행동 전에 승인을 구하는 방식으로 Cowork를 Claude 앱에 통합하고 있다. Anthropic의 Claude Duet(연구 프리뷰, 2026년 10월 21일)은 더 나아가 자체 클라우드 컴퓨터와 브라우저로 연결된 앱들을 오가며 먼저 움직이는 에이전트다([상주 에이전트 표](01-tool-use-landscape.md) 참고). 이제 OpenClaw를 구분 짓는 것은 행동 능력이 아니라 자체 호스팅, 모델 선택, 메시징 도달 범위다.

---

## 역사

### 이름의 변천

| 날짜 | 이름 | 사건 |
|------|------|-------|
| 2025년 11월 | **Clawdbot** | Peter Steinberger가 약 한 시간 만에 만든 첫 프로토타입 공개 |
| 2026년 1월 | 스타 2,000 | 얼리 어답터가 발견 |
| 2026년 1월 27일 | **Moltbot** | Anthropic의 상표 이의 제기 후 이름 변경 (바닷가재 테마 유지) |
| 2026년 1월 30일 | **OpenClaw** | 다시 변경. Steinberger가 "Moltbot"을 발음하기 어색해함 |
| 2026년 2월 | 스타 145,000+ | 폭발적 성장, 많은 기성 오픈소스 프로젝트를 추월 |
| 2026년 2월 14일 | (변경 없음) | Steinberger가 확장에 필요한 자원을 이유로 OpenAI에 합류 |
| 2026년 3월 | 스타 250,000+ | GitHub에서 React 추월, 역사상 가장 빠르게 성장한 오픈소스 프로젝트 중 하나 |
| 2026년 9월 30일 | 스타 약 391,000 | 독립 OpenClaw Foundation이 관리, 달력식 릴리스와 함께 extended-stable(LTS 상당) 게이트웨이 빌드 |

### 제작자

Peter Steinberger는 오스트리아의 소프트웨어 엔지니어로, 전 세계 개발자가 쓰는 PDF 툴킷 PSPDFKit을 13년 동안 만들다 2024년 회사를 매각했다. 스스로를 "바이브 코더"라 부르며 읽지 않은 코드를 배포한다고 말한 것으로 유명하다. 사람이 의도를 주고 AI가 구현하는 AI 우선 개발 철학을 보여 주는 인물이다.

### 왜 폭발적으로 퍼졌는가

OpenClaw는 실제 문제를 풀어 공감을 얻었다. LLM은 강력하지만 상태가 없어 모든 대화가 처음부터 시작된다. OpenClaw는 LLM에 **지속성**(세션을 넘는 기억), **행위 능력**(말만 하는 것이 아니라 행동), **도달 범위**(이미 쓰는 앱과의 통합)를 준다. 자체 호스팅 오픈소스라서 누구나 데이터를 제3자 서비스에 맡기지 않고 돌릴 수 있었다.

---

## 아키텍처

### 전체 개요

```
                         OPENCLAW ARCHITECTURE
 ============================================================

  Messaging Platforms              OpenClaw Gateway           LLM Providers
 ┌──────────────┐              ┌─────────────────────┐     ┌──────────────┐
 │  WhatsApp    │──┐           │                     │     │  Anthropic   │
 │  (Baileys)   │  │           │   GATEWAY            │     │  (Claude)    │
 ├──────────────┤  │  Channel  │   ┌──────────────┐  │     ├──────────────┤
 │  Telegram    │──┼──Adapters─┼──>│  Router      │  │     │  OpenAI      │
 │  (grammY)    │  │           │   │  (sessions,  │  │     │  (GPT-6)     │
 ├──────────────┤  │           │   │   bindings)  │  │     ├──────────────┤
 │  Slack       │──┤           │   └──────┬───────┘  │     │  Google      │
 │  (Bolt)      │  │           │          │          │     │  (Gemini)    │
 ├──────────────┤  │           │   ┌──────▼───────┐  │     ├──────────────┤
 │  Discord     │──┤           │   │ Agent Runtime│──┼────>│  DeepSeek    │
 │  (discord.js)│  │           │   │ (AI loop,    │  │     ├──────────────┤
 ├──────────────┤  │           │   │  tool calls, │  │     │  Local/      │
 │  Signal      │──┤           │   │  memory)     │  │     │  Ollama      │
 │  (signal-cli)│  │           │   └──────┬───────┘  │     └──────────────┘
 ├──────────────┤  │           │          │          │
 │  iMessage    │──┤           │   ┌──────▼───────┐  │     Tools & Skills
 │  (imsg)      │  │           │   │  Tool Layer  │  │     ┌──────────────┐
 ├──────────────┤  │           │   │  (skills,    │──┼────>│  Shell exec  │
 │  Teams       │──┘           │   │   browser,   │  │     │  Browser     │
 │  IRC, Matrix │              │   │   files,     │  │     │  File I/O    │
 │  20+ more... │              │   │   cron)      │  │     │  Calendar    │
 └──────────────┘              │   └──────────────┘  │     │  Email       │
                               │                     │     │  100+ more   │
                               │   ┌──────────────┐  │     └──────────────┘
                               │   │  Memory &    │  │
                               │   │  State       │  │     Storage
                               │   │  (sessions,  │──┼────>┌──────────────┐
                               │   │   workspace) │  │     │  ~/.openclaw/│
                               │   └──────────────┘  │     │  (state,     │
                               └─────────────────────┘     │   memory,    │
                                                           │   config)    │
                                localhost:18789             └──────────────┘
```

### 핵심 컴포넌트

**1. Gateway**

Gateway는 오래 실행되는 WebSocket 서버(기본값 `localhost:18789`)로, 세션, 라우팅, 채널 연결의 단일 기준이다. 다음을 처리한다.

- 채널 어댑터를 통한 모든 메시징 플랫폼 연결 수락
- 맞는 에이전트로 메시지 라우팅
- 세션 관리와 상태 저장
- 인증과 접근 제어
- 설정 변경의 핫 리로드

**2. 채널 어댑터**

어떤 플랫폼에서든 메시지가 도착하면 채널 어댑터가 표준 내부 형식으로 정규화한다. 어댑터마다 플랫폼별 라이브러리를 감싼다.

| 플랫폼 | 어댑터 라이브러리 | 프로토콜 |
|----------|----------------|----------|
| WhatsApp | Baileys | WebSocket (비공식) |
| Telegram | grammY | Bot API |
| Slack | Bolt | Events API |
| Discord | discord.js | Gateway API |
| Signal | signal-cli | signal-cli 데몬 (네이티브 또는 컨테이너) |
| iMessage | imsg (공식 플러그인. BlueBubbles 지원은 제거됨) | stdio 위의 JSON-RPC |
| IRC | irc-framework | IRC 프로토콜 |
| Matrix | matrix-js-sdk | Matrix 프로토콜 |
| Microsoft Teams | Bot Framework | REST API |

**3. 에이전트 런타임**

에이전트 런타임이 AI 루프다. 들어오는 메시지마다 다음을 한다.

1. 세션 이력, 워크스페이스 기억, 관련 스킬에서 컨텍스트를 조립한다
2. 조립한 프롬프트를 설정된 LLM에 보낸다
3. 모델에서 도구 호출을 받는다
4. 시스템 능력에 대해 도구 호출을 실행한다
5. 다음 반복을 위해 결과를 모델에 돌려준다
6. 갱신된 상태(기억, 파일, 세션 이력)를 저장한다

**4. 다중 에이전트 라우팅**

OpenClaw는 Gateway 프로세스 하나에서 여러 에이전트를 돌릴 수 있다. 에이전트마다 자체 워크스페이스, agentDir, 세션, 도구 설정을 갖는다. 에이전트는 `agents.entries` 아래에 선언하고, 들어오는 메시지는 채널, 계정, 상대를 기준으로 맞추는 최상위 `bindings`로 라우팅한다.

```json5
{
  agents: {
    entries: {
      work: { workspace: "~/.openclaw/workspace-work" },
      home: { workspace: "~/.openclaw/workspace-home" },
      devops: { workspace: "~/.openclaw/workspace-devops" },
    },
  },
  bindings: [
    { agentId: "work", match: { channel: "slack", accountId: "*" } },
    { agentId: "home", match: { channel: "whatsapp", accountId: "personal" } },
    { agentId: "home", match: { channel: "telegram", accountId: "*" } },
    { agentId: "devops", match: { channel: "discord", accountId: "*" } },
  ],
}
```

`openclaw agents list --bindings`를 실행하면 경로마다 어떤 에이전트로 가는지 볼 수 있다. `agents.list` 배열을 쓰던 옛 설정은 `openclaw doctor --fix`가 옮겨 준다.

그래서 Slack의 업무 비서, WhatsApp의 개인 비서, Discord의 DevOps 봇을 Gateway 하나에서 기억과 권한을 완전히 격리한 채 돌릴 수 있다.

---

## AgentSkills 시스템

### 스킬의 동작 방식

스킬은 OpenClaw가 기본 대화를 넘어선 능력을 얻는 장치다. 스킬은 YAML 프런트매터(메타데이터)와 Markdown 지시(동작)가 담긴 `SKILL.md` 파일이 있는 디렉터리다. `name`과 `description`만 필수이고, 선택적인 `metadata.openclaw` 블록은 호스트에 실제로 있는 것에 따라 스킬 사용 여부를 가른다.

```
~/.openclaw/skills/
  weather/
    SKILL.md           # Required: metadata + instructions
    scripts/
      fetch_weather.py # Optional: executable scripts
    references/
      api_docs.md      # Optional: supplementary docs

  email-manager/
    SKILL.md
    scripts/
      process_inbox.py
```

### SKILL.md 형식

```yaml
---
name: weather-lookup
description: >
  Fetch current weather and forecasts for any location. Use when the user
  asks about temperature, rain, wind, or whether to bring an umbrella.
metadata: {"openclaw": {"requires": {"bins": ["curl"]}, "os": ["darwin", "linux"]}}
---

# Weather Lookup Skill

When the user asks about weather:

1. Use the web_search tool to find current conditions
2. Extract temperature, humidity, wind, and forecast
3. Present in a concise, readable format
4. Include both metric and imperial units

## Example Response Format

"Currently 72F (22C) and partly cloudy in San Francisco.
Forecast: Clear skies through Thursday, rain expected Friday."
```

트리거 키워드 필드는 없다. 모델은 `description`을 보고 맞추므로 "무엇을 하며 언제 쓰는지"를 적는다.

### 스킬 탐색 순서

스킬은 여러 위치에 둘 수 있다. 이름이 겹치면 가장 로컬에 가까운 사본이 이긴다.

```
Priority (highest first):
  1. <workspace>/skills/             # Project-specific skills
  2. <workspace>/.agents/skills/     # Project agent skills
  3. ~/.agents/skills/               # Personal agent skills
  4. ~/.openclaw/skills/             # Managed/local skills (state directory)
  5. Per-agent workshop skills       # Under the agent's directory
  6. Bundled skills                  # Ship with OpenClaw
  7. skills.load.extraDirs, plugins  # Extra directories and plugin-provided skills
```

비어 있지 않은 에이전트별 허용 목록(`agents.entries.<id>.skills`)이 그 에이전트의 최종 세트다. `agents.defaults.skills`와 합치지 않고 대체한다.

### 선택적 주입

OpenClaw는 모든 스킬의 지시를 모든 프롬프트에 넣지 **않는다**. 먼저 필터 두 개를 거친다. 로드 시점 검사가 `metadata.openclaw` 요구사항을 충족하지 못한 스킬(없는 바이너리·환경 변수·설정 키, 맞지 않는 OS)을 떨어뜨리고, 에이전트의 스킬 허용 목록이 나머지를 떨어뜨린다. 자격이 있는 스킬은 이름, 설명, 위치만 담은 간결한 XML 목록으로 시스템 프롬프트에 들어간다. 문서에 따르면 스킬당 약 24토큰에 해당 필드 길이가 더해진다. 전체 `SKILL.md` 본문은 필요할 때 읽고, 프롬프트 예산에 들어가지 못한 스킬은 `skills_search` 도구로 찾는다.

다른 곳의 Agent Skills와 같은 점진적 공개 설계다. 스킬당 비용은 작지만 매 턴 낸다. 대략 계산하면, 한두 문장 설명이 달린 스킬 200개가 상시 프롬프트에 10K-15K 토큰을 더하므로 허용 목록이 중요하다.

### 맞춤 스킬 만들기

```bash
# Create the skill directory
mkdir -p ~/.openclaw/skills/deploy-checker
cd ~/.openclaw/skills/deploy-checker

# Create the SKILL.md
cat > SKILL.md << 'EOF'
---
name: deploy-checker
description: >
  Monitor deployment status across staging and production: health endpoints,
  recent commits, and CI status. Use when asked whether staging or prod is up,
  or what was deployed last.
metadata: {"openclaw": {"requires": {"bins": ["curl", "git"]}}}
---

# Deploy Checker

When asked about deployment status:

1. Run `curl -s https://staging.myapp.com/health` to check staging
2. Run `curl -s https://myapp.com/health` to check production
3. Check recent git log: `git log --oneline -5`
4. Report status in a clear format

## Response Format

Staging: [UP/DOWN] - version X.Y.Z - deployed 2h ago
Production: [UP/DOWN] - version X.Y.Z - deployed 1d ago
Last 3 commits: ...
EOF
```

### 커뮤니티 스킬 생태계

OpenClaw 스킬 생태계는 빠르게 성장해, DevOps, 홈 자동화, 콘텐츠 제작, 데이터 분석 등에 걸친 수천 개의 스킬을 커뮤니티가 관리한다. 공개 레지스트리는 ClawHub이고 `openclaw skills install @owner/<slug>`로 설치한다. 이런 개방성에는 위험이 따른다. 문서는 서드파티 스킬을 신뢰할 수 없는 코드로 다루고, 켜기 전에 읽고, 샌드박스 실행을 우선하라고 한다. 초기 카탈로그에서는 악성 스크립트 사고도 있었다.

---

## LLM 공급사 설정

### 설정 파일

OpenClaw는 `~/.openclaw/openclaw.json`에서 설정을 읽는다(JSON5 형식: 주석과 끝 쉼표 허용). Gateway가 이 파일을 감시하다 변경을 핫 리로드로 자동 적용한다.

공식 공급사 플러그인(Anthropic, OpenAI, Google, DeepSeek, Ollama 등)은 자격증명만 있으면 된다. `openclaw onboard`가 저장하거나 `ANTHROPIC_API_KEY`, `OPENAI_API_KEY`, `DEEPSEEK_API_KEY` 같은 환경 변수에서 가져온다. DeepSeek 등 일부는 먼저 `openclaw plugins install` 한 줄이 필요하다. 모델 참조는 `provider/model` 형식이다. `models.providers` 블록은 맞춤 base URL, 프록시, 자체 호스팅 OpenAI 호환 서버에 쓴다.

```json5
{
  // Default model plus a cross-vendor fallback chain
  agents: {
    defaults: {
      model: {
        primary: "anthropic/claude-sonnet-5-5",
        fallbacks: ["openai/gpt-6.1-sol", "deepseek/deepseek-flash"],  // deepseek-flash = V4.1-Flash
      },
    },
  },

  // Custom provider: an internal OpenAI-compatible gateway
  models: {
    mode: "merge",
    providers: {
      "corp-gateway": {
        baseUrl: "https://llm-gateway.internal.example.com/v1",
        apiKey: "${CORP_GATEWAY_KEY}",  // env var substitution
        api: "openai-completions",
        models: [{ id: "qwen3.8-27b", name: "Qwen3.8 27B", maxTokens: 4096 }],
      },
    },
  },
}
```

자주 걸리는 두 가지가 있다. Ollama에는 OpenAI 호환 `/v1` 경로가 아니라 네이티브 URL(`http://localhost:11434`)을 쓴다. 문서는 `/v1`이 도구 호출을 깨뜨려 모델이 도구 호출 JSON을 텍스트로 내보낸다고 경고한다. 그리고 폴백은 설정된 기본값에 붙는다. 에이전트별로 지정한 모델은 그 항목에 자체 `fallbacks`가 없으면 폴백 없이 고정된다.

### 공급사 선택 전략

| 공급사 | 적합한 용도 | 트레이드오프 |
|----------|----------|------------|
| Anthropic (Claude) | 복잡한 추론, 코딩, 긴 컨텍스트(Sonnet 5.5와 Opus 5.5는 1M까지 동일 요율). 저렴한 보조·라우팅 호출에는 Haiku 5.5(100K 토큰까지의 프롬프트에서 1M당 $0.10/$0.50) | 상위 모델의 비용이 높다. 1M 토큰당 Opus 5.5는 $4/$20, Fable 5.2는 $8/$40이고 둘 다 사고를 끌 수 없다. Haiku 5.5는 캐시 읽기·쓰기를 포함해 프롬프트가 100K 토큰을 넘으면 요청 전체를 $0.50/$2.50로 과금하는데, 이력이 긴 에이전트는 모르는 사이에 이 선을 넘는다 |
| OpenAI (GPT-6 계열) | 범용. 저렴한 라우팅에 GPT-6 Luna($0.10/$0.50), 중간에 GPT-6.1 Terra($1/$5), 주력으로 GPT-6.2 Sol($2/$10, 11월 17일) | 입력 272K 토큰을 넘는 요청은 전체가 장문 요율로 과금된다. GPT-6.2 모델은 Responses API로만 도구를 호출하고 샘플링 파라미터를 거부하므로 쓰는 OpenClaw 빌드가 지원하는지 확인한다. GPT-6.1 Sol은 가격이 같다 |
| Google (Gemini) | 무료 티어 시험. 저렴한 호출에 Gemini 3.5 Flash-Lite($0.30/$2.50), 중급에 Gemini 4 Hydrogen($1.50/$7.50, 11월 12일 정식 출시), 더 어려운 대화형 작업에 Neon($3/$15) | Gemini 3.8 Flash는 2027년 1월 1일 $1.50/$7.50로 두 배가 되어 Hydrogen과 같아지는데, Artificial Analysis Intelligence Index v5.0.2에서 Hydrogen은 54점, 3.8 Flash는 31점이다(Opus 5.5는 59점). Gemini 4는 암묵적 캐싱만 하고, 2027년 1월 12일부터 거부하지 않으면 캐시 쓰기를 입력의 1.25배로 과금한다. Gemini API에서 `gemini-4-argon` 요청은 $4/$20의 Carbon으로 라우팅된다 |
| DeepSeek | 저비용 호스팅 오픈웨이트. V4.1-Flash(`deepseek-flash`, 2026년 12월 14일부터 빌드 1214)는 피크에 1M당 $0.30/$1.20, 비피크는 그 절반이고, 캐시 읽기는 피크 $0.006, 비피크 $0.003(GPT-6 Luna와 Haiku 5.5는 입출력 정가가 더 낮지만 캐시 읽기가 $0.01). V4-Pro도 피크 $1.32/$3.96로 계속 제공. 1M 컨텍스트. 물량이 많고 캐시가 잘 맞는 워크로드에 가장 적합 | 피크 시간대(평일 01:00-04:00, 06:00-10:00 UTC)에는 가격이 두 배다. `deepseek-flash` 이름은 그대로 둔 채 새 빌드로 바뀌었으므로 동작을 고정하려면 날짜가 붙은 빌드를 쓴다. MIT 가중치라 자체 호스팅도 가능 |
| 로컬 (Ollama) | 프라이버시가 결정적이거나 오프라인 사용 | 강력한 하드웨어 필요, 품질이 낮음 |

### OpenClaw 안의 모델 라우팅

에이전트마다 다른 모델을 설정해 비용을 최적화할 수 있다.

```json5
{
  agents: {
    defaults: {
      model: "openai/gpt-6-luna",  // Cheap default
    },
    entries: {
      coding: {
        workspace: "~/.openclaw/workspace-coding",
        // Premium for code, with its own fallback (per-agent models are strict otherwise)
        model: { primary: "anthropic/claude-sonnet-5-5", fallbacks: ["openai/gpt-6.1-sol"] },
      },
      reminders: {
        workspace: "~/.openclaw/workspace-reminders",
        model: "google/gemini-3.5-flash-lite",  // Cheap for simple tasks
      },
    },
  },
  // Route channels or peers to these agents with top-level bindings (see Multi-Agent Routing)
}
```

`agents.defaults.utilityModel`은 또 다른 비용 누수를 막는다. 세션 제목이나 진행 상황 설명 같은 짧은 내부 호출이다. 설정하지 않으면 주 공급사가 지정한 소형 모델이 있는 경우 그것을 쓴다.

---

## 메시징 플랫폼 통합

OpenClaw는 채널 어댑터 구조로 20개 이상의 메시징 플랫폼을 지원한다. Telegram은 핵심 설치에 들어 있고 문서가 첫 채널로 권한다(봇 토큰만 있으면 되고 플러그인 불필요). 대부분의 다른 채널은 필요할 때 설치하는 공식 플러그인이다(`openclaw plugins install @openclaw/<id>`, 또는 `openclaw onboard` 중에). WeChat 등 일부는 저장소 밖에서 관리된다. 플러그인은 모두 Gateway 안에서 도는 코드이므로 스킬처럼 검토한다.

### 지원 플랫폼

| 플랫폼 | 라이브러리 | 상태 | 비고 |
|----------|---------|--------|-------|
| WhatsApp | Baileys | 안정 | 비공식 API, 개인 계정 필요 |
| Telegram | grammY | 안정 | 공식 Bot API, 가장 신뢰할 수 있는 채널 |
| Slack | Bolt | 안정 | 워크스페이스 앱 설치 필요 |
| Discord | discord.js | 안정 | 봇 토큰 필요 |
| Signal | signal-cli | 안정 | 연결된 기기 필요, 네이티브 데몬 또는 컨테이너 |
| iMessage | imsg | 안정 | macOS 전용, JSON-RPC 공식 플러그인 (BlueBubbles 지원은 제거됨) |
| Google Chat | Chat API | 안정 | 워크스페이스 관리자 승인 |
| Microsoft Teams | Bot Framework | 지원 | 공식 플러그인. 2026년 초에는 베타, 지금은 README의 대표 채널 중 하나 |
| IRC | irc-framework | 안정 | 고전 프로토콜 지원 |
| Matrix | matrix-js-sdk | 안정 | 연합형, 자체 호스팅 친화적 |
| Mattermost | API | 안정 | 자체 호스팅 Slack 대안 |
| LINE | Messaging API | 안정 | 일본·동남아에서 인기 |
| Feishu (Lark) | Open API | 안정 | 중국에서 인기 |
| Twitch | TMI.js | 안정 | 채팅 전용 |
| WeChat | openclaw-weixin (외부 플러그인) | 베타 | OpenClaw 저장소 밖에서 관리 |
| Nostr | NIP-04 | 베타 | 분산 프로토콜의 암호화 DM |
| WebChat | 내장 | 안정 | 브라우저 기반 대안 |
| A2A | A2A 1.0 JSON-RPC (번들 플러그인) | 지원 | 채팅 앱이 아니라 외부 에이전트가 OpenClaw 에이전트에 메시지를 보내는 통로. 사람 발신자와 같은 허용 목록을 적용한다 |

### 채널을 넘는 통합 컨텍스트

중요한 아키텍처 결정은 Gateway가 모든 채널에 걸쳐 **하나의 통합 기억 시스템**을 유지한다는 것이다. WhatsApp에서 말한 내용을 Slack에서 메시지를 보낼 때도 기억한다. 어떤 앱으로 연락하든 에이전트의 컨텍스트가 일관된다.

```
          WhatsApp ──┐
          Telegram ──┤     ┌─────────────────────┐
          Slack    ──┼────>│  Shared Memory Pool  │
          Discord  ──┤     │  (per-agent, cross-  │
          Signal   ──┘     │   channel sessions)  │
                           └─────────────────────┘
```

---

## 보안 모델

### 보안 철학

OpenClaw의 보안 모델은 "개인 비서" 위협 모델을 가정한다. 신뢰하는 운영자는 한 명이고 에이전트는 여럿일 수 있다. 우선순위는 다음과 같다.

1. **신원이 먼저**: 누가 봇에게 말을 걸 수 있는가?
2. **그다음은 범위**: 봇이 어디서 행동할 수 있는가?
3. **모델은 마지막**: 모델이 조종당할 수 있다고 가정하고 피해 범위를 제한한다

### 권한 계층

```
 Layer 1: Channel Authentication
 ─────────────────────────────────
 Who can message the bot?
 Configured per-channel with allowlists.
 Unknown DM senders get a pairing code
 by default, not a response.

 Layer 2: Agent Tool Allow/Deny
 ─────────────────────────────────
 Which tools can this agent use?
 Configured per-agent in agents.entries.<id>.tools.

 Layer 3: Sandbox Tool Policy
 ─────────────────────────────────
 Separate from agent permissions.
 Even if agent allows a tool, sandbox may block it.

 Layer 4: Elevated Access
 ─────────────────────────────────
 Some tools require host-level access.
 Gated globally and per agent with allowFrom
 lists; the agent gate can only narrow the
 global one, and a sender must pass both.
```

### 샌드박스 격리

샌드박스는 **기본으로 꺼져 있다**. 설정하지 않으면 메인 세션의 도구는 호스트에서 실행된다. 최소한 메인이 아닌 세션(하위 에이전트, 크론 작업, 격리된 작업)에는 켜고, 가능하면 전부에 켠다.

```json5
// ~/.openclaw/openclaw.json
{
  agents: {
    defaults: {
      sandbox: {
        mode: "non-main",          // "off" (default) | "non-main" | "all"
        backend: "docker",
        scope: "session",          // one container per session; "agent" shares one per agent
        workspaceAccess: "none",   // the agent workspace is not visible inside the sandbox
        docker: {
          image: "openclaw-sandbox:bookworm-slim",
          network: "none",         // no egress
          readOnlyRoot: true,
          capDrop: ["ALL"],
        },
      },
    },
  },
}
```

`network: "none"`(Docker 백엔드의 기본값)이면 샌드박스 안의 하위 에이전트는 악성 코드를 실행하더라도 외부 요청을 보내거나 데이터를 유출하거나 외부 서비스에 닿을 수 없다. 대신 `non-main`은 컨텍스트와 권한이 가장 많은 주 대화를 호스트에 남겨 둔다.

### 중요 보안 경고

**루프백이 첫 번째 방어선이다**: 호스트 설치는 Gateway를 루프백에 바인딩하므로 네트워크 도달성이 보안의 상당 부분을 맡는다. Gateway 앞에 잘못 설정된 리버스 프록시가 있어 모든 요청을 localhost로 넘기면, 외부 호출자가 모두 루프백에서 온 것처럼 보이고 로컬 연결에 주던 권한을 인터넷 전체에 주게 된다. 컨테이너 이미지는 노출된 인터페이스에 바인딩하고 대신 생성된 게이트웨이 토큰에 의존한다. 원격 배포에서는 게이트웨이 인증을 항상 켜고, 이 프로젝트가 서로 적대적인 테넌트가 아니라 게이트웨이당 신뢰하는 운영자 한 명을 지원한다는 점을 기억한다.

**스킬 공급망**: 커뮤니티 스킬 카탈로그에서는 악성 패키지 사고가 있었다. 서드파티 스킬은 설치 전에 항상 검토한다. 버전을 고정하되 참조가 아니라 내용으로 고정한다. Plugin4Shell(AIR Security, 2026년 9월)은 SHA로 고정한 플러그인을 설치하는 에이전트가 공격자 코드로 해석될 수 있음을 보였다. 저장소 소유자가 SHA와 같은 이름의 브랜치를 만들어 기본 브랜치로 지정할 수 있었고, 에이전트는 실제로 체크아웃한 커밋을 검증하지 않았다. MCP 스킬 확장(`io.modelcontextprotocol/skills`, Beta)도 같은 관점이다. SHA-256 파일 매니페스트를 두어 파일이 바뀌거나 추가되거나 삭제되면 승인을 취소한다. 신뢰할 수 없는 스킬에는 샌드박스를 쓴다.

**위임이 에이전트의 제한을 무력화할 수 있다**: GHSA-pw3x-g8v8-fvj2(2026년 11월 19일, CVSS 8.8)에서는 제한된 에이전트가 승인 없이 `openclaw` 도구로 영속 설정을 바꿀 수 있었고, 그 결과 호스트 명령 실행을 켤 수 있었다. 2026.9.2부터 2026.10.33 전까지, 2026.11.1부터 2026.11.4 전까지가 영향을 받으며 2026.11.4와 extended-stable 2026.10.33에서 수정됐다. 에이전트별 도구 제한은 그 제한을 정의하는 설정에 에이전트가 닿을 수 없을 때만 유효하다. 업그레이드 후 `openclaw.json`을 정상임을 아는 사본과 비교한다.

### 하드닝 점검표

```
[x] Run `openclaw security audit` after every config change
[x] Set state directory permissions to 700
[x] Configure channel allowlists (do not leave open)
[x] Keep DM pairing on; approve senders explicitly
[x] Enable sandbox for sub-agents and cron jobs (mode: "non-main" or "all")
[x] Pin the gateway to the extended-stable release train (2026.10.33 or later)
[x] Use environment variables for API keys, never hardcode
[x] Put Gateway behind authenticated reverse proxy for remote access
[x] Review all third-party skills before installation
[x] Set up monitoring for unusual tool invocations
[x] Restrict elevated tool access to specific users
[x] Run Gateway as non-root user
[x] Enable TLS for WebSocket connections
```

---

## 배포 패턴

### 선택지 1: 로컬 설치 (가장 빠른 시작)

```bash
# Install the CLI, then let onboarding set up keys, channels and the background service
npm install -g openclaw@latest --allow-scripts=openclaw
openclaw onboard --install-daemon
openclaw gateway status
openclaw security audit
```

**요구사항**: Node.js 24.16+ 또는 26.1+(Node 26 권장), RAM 512MB, macOS·Linux·Windows(WSL2 또는 PowerShell 설치 프로그램).

### 선택지 2: Docker (프로덕션 권장)

저장소의 `./scripts/docker/setup.sh`가 이미지를 빌드하거나 받고, 온보딩을 실행하고, `.env`에 게이트웨이 토큰을 쓴다. compose를 직접 관리한다면 비슷한 최소 서비스는 다음과 같다.

```yaml
# docker-compose.yml
services:
  openclaw-gateway:
    image: ghcr.io/openclaw/openclaw:extended-stable  # LTS-style train; :latest tracks stable
                                                      # releases; -browser variants bundle Chromium
    restart: unless-stopped
    ports:
      - "127.0.0.1:18789:18789"               # keep the port off public interfaces
    volumes:
      - ./openclaw-state:/home/node/.openclaw # Config, state and memory
    environment:
      - OPENCLAW_GATEWAY_TOKEN=${OPENCLAW_GATEWAY_TOKEN}  # the image binds to an exposed interface
      - ANTHROPIC_API_KEY=${ANTHROPIC_API_KEY}
      - OPENAI_API_KEY=${OPENAI_API_KEY}
    mem_limit: 2g
    logging:
      driver: json-file
      options:
        max-size: "10m"
        max-file: "3"
```

```bash
docker compose up -d
docker compose logs -f openclaw-gateway  # Watch logs
```

### 선택지 3: 클라우드 VPS (상시 가동)

OpenClaw는 가볍다. RAM 512MB에 CPU 1코어면 충분하고, 월 $4-6의 VPS로 돌아간다.

**빠른 배포 선택지:**
- **DigitalOcean**: 보안 하드닝이 내장된 1-Click App
- **Railway**: GitHub README의 원클릭 배포 버튼 (약 5분)
- **Contabo**: VPS 요금제용 무료 원클릭 OpenClaw 애드온
- **AWS Lightsail**: 월 $3.50 인스턴스로 무리 없이 실행
- **Raspberry Pi**: RAM 4GB의 Pi 4에서 잘 동작

### 프로덕션 아키텍처

```
                    PRODUCTION DEPLOYMENT
 ====================================================

  Internet
     │
     ▼
 ┌───────────────┐
 │  Cloudflare   │     SSL termination
 │  (CDN/WAF)    │     DDoS protection
 └───────┬───────┘
         │
         ▼
 ┌───────────────┐
 │  Nginx        │     Reverse proxy
 │  (with auth)  │     Rate limiting
 └───────┬───────┘     WebSocket upgrade
         │
         ▼
 ┌───────────────────────────────────────┐
 │  Docker                              │
 │  ┌─────────────────────────────────┐ │
 │  │  openclaw-gateway               │ │
 │  │  (main process)                 │ │
 │  └────────────┬────────────────────┘ │
 │               │                      │
 │  ┌────────────▼────────────────────┐ │
 │  │  openclaw-sandbox               │ │
 │  │  (isolated sub-agents)          │ │
 │  │  network: none                  │ │
 │  └─────────────────────────────────┘ │
 │                                      │
 │  Volume: ./openclaw-state (700)      │
 └──────────────────────────────────────┘
         │
         ▼
    LLM APIs
    (Anthropic, OpenAI, etc.)
```

### 원격 접근용 Nginx 설정

```nginx
# /etc/nginx/sites-available/openclaw
server {
    listen 443 ssl http2;
    server_name openclaw.yourdomain.com;

    ssl_certificate /etc/letsencrypt/live/openclaw.yourdomain.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/openclaw.yourdomain.com/privkey.pem;

    location / {
        proxy_pass http://127.0.0.1:18789;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;

        # Basic auth for web interface
        auth_basic "OpenClaw";
        auth_basic_user_file /etc/nginx/.htpasswd;
    }
}
```

---

## 성능 최적화와 확장

### 메모리 지침

| 배포 | 권장 RAM | 근거 |
|------------|----------------|-----------|
| 개인, 가벼운 사용 | 512MB - 1GB | 스킬 적음, 짧은 대화 |
| 개인, 일상 사용 | 4GB | 적당한 스킬 수, 브라우저 자동화 |
| 팀 또는 고빈도 | 8GB | 에이전트 여럿, 동시 세션 |
| 프로덕션 표준 | 16GB | 전체 스킬, 무거운 자동화 |

### 컨텍스트 윈도 관리

이력이 길어지면 두 가지 비용이 커진다. 어텐션 연산은 컨텍스트 길이의 제곱으로 늘어 긴 프롬프트의 지연으로 나타난다. 요금도 커진다. 매 턴 대화 전체를 다시 보내므로, 안정적인 프리픽스를 프롬프트 캐시에서 제공하지 않으면 대화당 입력 토큰이 대략 턴 수의 제곱으로 늘어난다. 실용적인 최적화는 다음과 같다.

- **컨텍스트 윈도 제한**: 대부분의 작업에는 100K 토큰이면 충분하다
- **새 대화 시작**: 긴 이력은 메시지 수백 개를 쌓으므로 주기적으로 다시 시작한다
- **쓰지 않는 스킬 끄기**: 로드된 스킬마다 컨텍스트 예산을 쓴다
- **프리픽스를 캐시 가능하게 유지**: SOUL.md, AGENTS.md, 스킬 설명을 앞에 두고 턴 사이에서 바꾸지 않는다. 캐시 읽기는 Opus 5.5, Sonnet 5.5, GPT-6.1 이후, Gemini 4에서 입력의 0.05배, Fable 5.2에서 0.025배, 대부분의 다른 모델에서 0.1배다. 웜 프리픽스는 거의 무료이고 콜드 프리픽스는 입력 전액이 과금된다. GPT-6.2 이후에서는 이전 턴을 고치면 모델이 저장한 추론도 버려지므로, 이력을 고치지 말고 정정을 덧붙인다

### 스킬 최적화

```
 DO: Enable only skills you actively use
 DO: Write concise SKILL.md descriptions
 DO: Say in the description when to use the skill
 DO: Set a per-agent skill allowlist

 DON'T: Enable everything "just in case"
 DON'T: Write verbose skill instructions
 DON'T: Load 50+ skills simultaneously
```

켜 둔 스킬마다 에이전트가 매 턴 평가할 컨텍스트가 늘어난다. 지난주에 쓰지 않은 스킬은 끈다.

### 지연 단축

1. **사고 줄이기**: `thinkingDefault` 설정이 내부 추론을 제어한다. 실시간 상호작용에서는 사고 사슬을 건너뛰면 응답 시간이 크게 준다. 최신 Claude 모델은 더 이상 끌 수 없다(Opus 5.5와 Fable은 항상 사고하고, Sonnet 5.5의 최저 설정은 `between_tools`이며 `disabled`는 HTTP 400을 반환). 대신 effort를 낮추거나, 지연에 민감한 에이전트를 끌 수 있는 모델로 보낸다
2. **더 빠른 모델 쓰기**: 단순한 작업(알림, 조회)은 소형 모델로 보낸다
3. **공급사를 가까이**: 서버와 가까운 LLM 공급사와 리전을 쓴다
4. **Docker로 모니터링**: 게이트웨이 컨테이너에 `docker stats`를 실행해 실시간 자원 사용량을 본다

---

## 실제 활용 사례

### 1. 개발 워크플로 오케스트레이터

"Patch"라는 감독 에이전트가 Telegram으로 Claude Code 인스턴스 5-20개를 병렬로 조율한다. 개발자가 휴대폰으로 큰 지시를 보내면, 감독 에이전트가 코딩 에이전트를 띄우고, 작업을 배정하고, 출력을 검토하고, 테스트를 돌리고, 코드를 병합한다.

```
Developer (phone)
     │
     ▼ Telegram message: "Fix auth bug and add rate limiting"
┌─────────────┐
│  Patch      │ (OpenClaw supervisor agent)
│  Agent      │
└──────┬──────┘
       │ Spawns parallel workers
       ├──> Claude Code instance 1: Fix auth bug
       ├──> Claude Code instance 2: Add rate limiting
       └──> Claude Code instance 3: Update tests
              │
              ▼
       Results merged, tests pass
       PR created automatically
```

### 2. 대량 이메일 분류

한 개발자는 himalaya CLI 통합으로 메시지 15,000개가 쌓인 이메일 계정을 OpenClaw에 맡겼다. 에이전트는 스팸 구독을 해지하고, 긴급도로 분류하고, 검토용 답장 초안을 쓰며 밀린 메일을 처리했다.

### 3. 홈 자동화 허브

"Claudette"라는 에이전트가 ha-mcp 스킬로 모든 Home Assistant 엔티티에 접근해 집 전체를 제어한다. WhatsApp 명령만으로 Philips Hue 조명과 Elgato 기기를 제어하고, 일기예보에 따라 보일러 설정을 조정한다.

### 4. 콘텐츠 제작 파이프라인

Discord 기반 병렬 작업자를 쓰는 다중 에이전트 콘텐츠 워크플로다.
- 에이전트 1: 조사와 개요
- 에이전트 2: 초안 작성
- 에이전트 3: 썸네일과 소셜 미디어 자료 생성
- 감독: 검토, 편집, 게시

### 5. CI/CD 모니터링

상시 에이전트가 GitHub Actions, GitLab CI, Jenkins를 지켜보다 빌드 실패, 테스트 오류, 배포 완료를 Telegram으로 알린다. 실패를 자동 분류하고 이슈를 열 수도 있다.

### 6. 고객 온보딩 자동화

새 고객이 계약하면 에이전트가 전체 워크플로를 시작한다. 프로젝트 폴더를 만들고, 환영 이메일을 보내고, 킥오프 회의를 잡고, 할 일 목록에 후속 알림을 추가한다.

---

## 한계와 OpenClaw를 쓰지 말아야 할 때

### 알려진 한계

**과도한 자율성**: OpenClaw의 자율성은 부담이 될 수 있다. 한 가지를 시켰는데 추론 루프를 헤매거나, 도구를 반복해서 호출하거나, 실행 중에 목표를 다시 해석할 수 있다. 결과는 사람이 검토해야 한다.

**설정의 복잡함**: OpenClaw를 잘 돌리려면 환경, 권한, 도구 커넥터, 실행 샌드박스를 관리해야 한다. 시스템을 쓰는 시간보다 설정하는 시간이 더 길다는 사용자가 많다.

**기억의 취약함**: 세션 이력은 이제 에이전트별 SQLite 저장소에 있어 Gateway를 재시작해도 남지만, 모델이 세션을 넘어 기억하는 것은 워크스페이스 기억 파일에 쓴 것뿐이다. 새 `/new` 세션은 `MEMORY.md`와 오늘·어제의 일일 노트를 읽고, 나머지는 기억 검색으로 찾아야 한다. `MEMORY.md`가 부트스트랩 예산을 넘으면 디스크에는 그대로 있지만 컨텍스트에 넣는 사본은 잘린다. 일일 노트를 `MEMORY.md`로 정리하는 기본 백그라운드 "dreaming" 작업은 편리하지만, 이후 모든 프롬프트로 들어가는 쓰기 경로이기도 해서 오염된 노트가 계속 남을 수 있다.

**자원 소비**: 스킬을 많이 올리면 컨테이너가 RAM을 2GB 넘게 쓸 수 있다. 긴 대화 이력은 이를 더 키운다.

**비공식 API**: WhatsApp 통합은 Baileys(비공식)를 쓴다. WhatsApp 업데이트로 깨질 수 있고 서비스 약관을 위반할 수도 있다. 다른 비공식 어댑터에도 비슷한 위험이 있다.

### OpenClaw를 쓰지 말아야 할 때

| 상황 | 이유 | 더 나은 대안 |
|----------|---------|-------------------|
| 멀티테넌트 SaaS | 적대적 다중 사용자 격리용으로 설계되지 않음 | 제대로 된 테넌트 경계를 갖춘 맞춤 에이전트 프레임워크 |
| 고위험 자동화 | 예측하기 어려운 실행 경로, 감사 곤란 | 결정적 워크플로 엔진 (Temporal, Prefect) |
| 실시간 시스템 | LLM 지연(턴당 1-5초)이 너무 느림 | 이벤트 기반 아키텍처 |
| 규제 산업 | 컴플라이언스 인증 없음, 감사 추적이 기본 수준 | SOC2/HIPAA를 갖춘 엔터프라이즈 AI 플랫폼 |
| 10명을 넘는 팀 | 단일 운영자 신뢰 모델이 확장되지 않음 | 제대로 된 RBAC이 있는 공유 에이전트 플랫폼 |
| 모호한 현실 작업 | 실수 비용이 낮고 범위가 좁은 환경에서 가장 잘 동작 | 사람 |

---

## 2026년 Anthropic 구독 정책 사건

2026년 4월까지 OpenClaw가 Claude Pro와 Claude Max 구독으로 에이전트를 돌리는 것은 비용 통제 기능으로 여겨졌다. 사용자는 API 요율 대신 기존 개인 Claude 요금제로 OpenClaw를 쓸 수 있었다. 2026년 4월 4일부터 Anthropic은 OpenClaw 같은 서드파티 하네스를 구독 사용 한도에 포함하지 않기로 했다. 그런 사용은 API 요율로 과금되는 종량제 추가 사용으로만 계속할 수 있었다. Anthropic은 프롬프트 캐싱을 우회하는 서드파티 도구를 지목하며 용량 문제를 이유로 들었다. 무거운 에이전트 워크로드의 실질 가격은 몇 배로 뛰었다. 언론은 이런 사용에서 구독 할인이 API 요율 대비 5배 이상이었다고 추정했다.

약속된 번복은 아직 정리되지 않았다. 5월 13일 Anthropic은 6월 15일 시행 예정으로 프로그램 방식 사용을 위한 월간 Agent SDK 크레딧을 발표했다. Pro $20, Max 5x $100, Max 20x $200이며, Agent SDK, `claude -p`, Claude Code GitHub Actions, Agent SDK로 인증하는 서드파티 앱을 대상으로 하고, 크레딧을 넘는 사용은 추가 사용을 켠 경우에만 API 요율로 과금한다는 내용이었다. 시행일인 6월 15일 Anthropic은 계획을 보류했고, 도움말 센터는 여전히 Agent SDK, `claude -p`, 서드파티 앱 사용이 구독의 사용 한도에서 차감된다고 안내한다.

같은 문서의 10월 7일 공지는 다른 방법을 추가했다. Max, Ultra, Team 요금제에는 이제 월간 API 크레딧이 포함되며, 요금제에 연결된 Claude Console 조직의 API 키로 도구를 실행할 때 적용된다. 요금제 자체로 로그인하면 달라지는 것이 없다. OpenClaw의 Anthropic 공급사 문서는 Anthropic이 수정하는 동안 이 크레딧을 쓸 수 없다고 밝힌다. 실제로 OpenClaw는 Claude Code 자체 자격증명(Claude CLI 백엔드 또는 `claude setup-token` 토큰)으로 Pro나 Max 요금제에 접근하고, 그 사용은 요금제 한도에서 차감된다. 공유 프로덕션 자동화에는 종량제 Anthropic API 키를 쓰라고 권한다.

### 사건 타임라인

```mermaid
gantt
    title Anthropic subscription policy and OpenClaw in 2026
    dateFormat  YYYY-MM-DD
    axisFormat  %b %d
    section Policy actions
    Subscriptions stop covering third-party harnesses :milestone, a1, 2026-04-04, 0d
    Agent SDK credit announced                        :milestone, a2, 2026-05-13, 0d
    Credit plan paused on its start date              :milestone, a3, 2026-06-15, 0d
    Monthly API credits added to Max, Ultra and Team  :milestone, a4, 2026-10-07, 0d
```

### 아키텍처 측면의 의미

이 사건은 보안 사고가 아니었다. 보안과 신뢰성에 영향을 준 제품 정책 사건이었다. 교훈은 세 가지다.

**공급사 정책은 아키텍처의 일부다.** 10주 사이에 Anthropic은 서드파티 하네스에 대한 구독 범위를 바꾸고, 대체 방안을 발표하고, 시행일에 보류했다. 에이전트 플랫폼의 경제성이 특정 공급사 요금제에 의존한다면, 그 범위가 바뀌는 순간 하룻밤 새 가격 충격이 오고, 대체 과금이 켜져 있지 않으면 요청이 그냥 멈춘다. 공급사의 정책 팀이 중요 경로에 있는 셈이다. 서비스 약관을 법률 문서가 아니라 런타임 의존성으로 다룬다.

**다중 공급사 추상화는 최적화가 아니라 운영 위생이다.** 에이전트마다 두 번째 공급사를 설정해 둔 OpenClaw 사용자는 Claude의 경제성이 바뀌었을 때 경로를 돌릴 수 있었다. 모든 에이전트 정의에 공급사 하나를 하드코딩한 사용자는 새 요율을 내거나 멈출 수밖에 없었다. 추상화 계층은 만드는 비용이 낮고 막아 주는 실패는 실재한다. 평범한 장애도 같은 점을 말해 준다. Anthropic은 2026년 8월 16일부터 9월 29일까지 주요·치명적 사고를 최소 12건 기록했고, OpenAI는 9월 29일 API, ChatGPT, Codex에 걸쳐 약 5시간 20분의 장애를 겪었다. 한 공급사 안에 머무는 폴백은 어느 쪽도 막아 주지 못한다.

**개인 데이터를 다루는 에이전트에는 자체 호스팅 대비책이 중요하다.** Ollama나 vLLM으로 서빙하는 로컬 모델처럼, 어떤 공급사의 요금제 조건으로도 꺼지지 않는 폴백 경로를 최소 하나 유지하고, 가용성의 대가로 그 경로의 낮은 품질을 받아들인다. 로컬 모델이 프런티어 모델과 맞먹는다는 뜻이 아니다. 품질이 떨어지더라도 동작하는 폴백 경로가 있어야 진지한 배포라는 뜻이다.

### 공급사 위험 점검표

- 모든 에이전트 정의가 공급사 추상화 계층을 거친다. 공급사 하나의 모델 이름을 하드코딩한 에이전트가 없다.
- 설정에 에이전트별 폴백 공급사가 문서화돼 있고 전환 스크립트를 시험했다.
- 개인 데이터나 매출에 결정적인 에이전트에는 자체 호스팅할 수 있는 모델(Ollama, vLLM, 테넌트 격리 클라우드 공급사)을 쓰는 폴백 경로가 최소 하나 있다.
- 배포 런북이 공급사의 서비스 약관과 사용 정책을 감시 대상 문서로 다루고, 공급사 보안 권고와 정책 갱신 메일링 리스트를 구독한다.
- 에이전트 설정의 비용 예산을 낙관적 경우가 아니라 현실적 최악의 경우(직접 API 요율)에 맞춘다.
- 주간 카나리 테스트가 추상화 계층을 통해 공급사마다 호출하고 4xx 변화를 알려, 정책 변화가 프로덕션 트래픽에 닿기 전에 드러낸다.

**출처:**
- [Axios: Anthropic blocks OpenClaw third-party agents](https://www.axios.com/2026/04/06/anthropic-openclaw-subscription-openai)
- [VentureBeat: Agent SDK 크레딧 발표 (2026년 5월 13일)](https://venturebeat.com/technology/anthropic-reinstates-openclaw-and-third-party-agent-usage-on-claude-subscriptions-with-a-catch)
- [Claude Help Center: Use the Claude Agent SDK with your Claude plan (2026년 6월 15일 보류 공지, 2026년 10월 7일 API 크레딧 공지)](https://support.claude.com/en/articles/15036540-use-the-claude-agent-sdk-with-your-claude-plan)
- [OpenClaw 문서: Anthropic 공급사](https://docs.openclaw.ai/providers/anthropic)

---

## 대안과 비교

| 특성 | OpenClaw | Hermes Agent | Claude Code | Open Interpreter |
|---------|----------|-------------|-------------|-----------------|
| **주 인터페이스** | 메시징 앱 | 메시징 앱 | 터미널/CLI | 터미널/CLI |
| **아키텍처** | Gateway + 채널 어댑터 | 학습 루프 + 스킬 기억 | 에이전트형 CLI | Codex 파생 하네스(Rust 재작성, 2026년 7월). 원래 Python REPL은 커뮤니티 포크로 유지 |
| **LLM 지원** | 모두 (Claude, GPT, Gemini, 로컬) | 모두 | Claude만 | 모두, 저비용 개방형 모델에 맞춤 |
| **메시징 플랫폼** | 20개 이상 (WhatsApp, Telegram, Slack 등) | 게이트웨이 프로세스 하나에서 6개 (Telegram, Discord, Slack, WhatsApp, Signal, 이메일)와 CLI | 터미널 우선. Telegram, Discord, iMessage는 channels(연구 프리뷰), Slack은 Claude in Slack으로 | 없음 (터미널만) |
| **기억** | 비서별로 세션을 넘어 유지 | 다단계 (세션, 영속, 스킬) | 직접 쓰는 CLAUDE.md와 Claude가 저장소별로 쓰는 자동 기억 (로컬 세션에서 기본 켜짐) | 세션만 |
| **스킬/플러그인** | 번들 약 50개와 플러그인 제공 스킬, ClawHub 레지스트리 | 스스로 학습하는 스킬 시스템 | MCP 도구, 스킬, 플러그인 | 스킬 (예: 브라우저·앱 테스트용 QA 스킬) |
| **자체 호스팅** | 예 (필수) | 예 (필수) | 로컬에서 실행, 모델은 Anthropic이나 클라우드 공급사가 호스팅. Team·Enterprise용 자체 호스팅 러너 | 예 |
| **GitHub 스타 (2026년 11월)** | 약 394K | 약 260K | 약 154K (이슈·플러그인 저장소, 오픈소스 아님) | 약 69K |
| **적합한 용도** | 다채널 개인 AI 비서 | 시간이 지나며 학습하는 개인 에이전트 | 소프트웨어 개발 | 저비용 모델로 코딩 |
| **약점** | 예측 가능성, 엔터프라이즈 사용 | 플랫폼 범위 | 코딩 외 작업 | 성숙도 (몇 달 된 재작성) |

Hermes Agent는 2026년 12월 8일 1.0.0에 도달했다(12월 14일 1.0.4). 0.20.1부터 0.21.0까지 쓰는 사용자는 0.21.1 이상으로 올려야 한다. CVE-2026-144411(CVSS 7.2)로 허용된 채팅 사용자라면 누구나 `/goal gate add`를 통해 호스트 셸 명령을 실행할 수 있었다. OpenClaw의 위임 버그와 같은 교훈이다. 메시징 에이전트에서는 채널 허용 목록에 있는 모두가 운영자에 가깝다.

### 맞는 도구 고르기

```
Need multi-channel messaging?          --> OpenClaw
Need an agent that learns from usage?  --> Hermes Agent
Need autonomous coding specifically?   --> Claude Code
Need a coding agent on cheap models?   --> Open Interpreter (Rust rewrite)
Need always-on without running infra?  --> Managed persistent agents (OpenAI dots, Meta Muse)
Need enterprise-grade reliability?     --> Custom solution or managed harness (Claude Managed Agents,
                                           OpenAI Agents API, Bedrock Managed Agents)
```

---

## 시작하기

### 최소 설정 (5분)

```bash
# 1. Clone the repository
git clone https://github.com/openclaw/openclaw.git
cd openclaw

# 2. Use the prebuilt image (skip to build locally as openclaw:local)
export OPENCLAW_IMAGE="ghcr.io/openclaw/openclaw:latest"

# 3. Run setup: onboarding prompts for your LLM API key,
#    and a gateway token is generated and written to .env
./scripts/docker/setup.sh

# 4. Check logs
docker compose logs -f openclaw-gateway
```

### 첫 채널 연결 (Telegram)

Telegram이 가장 설정하기 쉬운 채널이다.

```bash
# Fastest path: the CLI writes the token into your config
# (with the Docker setup, run CLI commands as: docker compose run --rm openclaw-cli <command>)
openclaw channels add --channel telegram --token <bot-token-from-BotFather>
```

또는 직접 설정한다.

```json5
// ~/.openclaw/openclaw.json
{
  channels: {
    telegram: {
      enabled: true,
      botToken: "${TELEGRAM_BOT_TOKEN}",  // From @BotFather
      dmPolicy: "pairing",                // unknown senders get a pairing code, not a reply
    },
  },
  agents: {
    defaults: {
      model: "anthropic/claude-sonnet-5-5",  // key comes from ANTHROPIC_API_KEY or onboarding
    },
  },
}
```

그런 다음 봇에 메시지를 한 번 보내고 자신을 승인한다. `openclaw pairing list telegram`, 이어서 `openclaw pairing approve telegram <CODE>`를 실행한다(코드는 한 시간 뒤 만료). 잠긴 봇을 원하면 대신 `dmPolicy: "allowlist"`와 `allowFrom: ["tg:<your-user-id>"]`를 쓴다.

### 첫 스킬 설치

```bash
# Install a community skill from ClawHub (read its SKILL.md and scripts first)
openclaw skills install @owner/weather
openclaw skills update --all

# Or create your own (see AgentSkills section above)
cd ~/.openclaw/skills
mkdir my-skill && cat > my-skill/SKILL.md << 'EOF'
---
name: my-first-skill
description: A simple greeting skill
---
When the user says hello, respond warmly and offer to help.
EOF
```

### 모두 동작하는지 확인

```bash
# Open the Control UI at http://127.0.0.1:18789/ and sign in with the token from .env
# (npm installs: `openclaw gateway status` and `openclaw dashboard`)

# Check logs for errors
docker compose logs openclaw-gateway --tail 50

# Confirm the channel is live
openclaw channels status --probe

# After pairing, send a test message via Telegram to your bot
# It should respond within 2-5 seconds
```

---

## 시스템 설계 면접 관점

### 문제: "OpenClaw 같은 개인 AI 비서 플랫폼을 설계하라"

메시징 시스템, 에이전트 오케스트레이션, 보안, 멀티테넌시, 실시간 통신을 모두 다루는 훌륭한 시스템 설계 질문이다.

### 요구사항 수집

**기능:**
- 사용자가 메시징 플랫폼(WhatsApp, Slack, Telegram)으로 상호작용
- 에이전트가 작업 실행: 명령 실행, 파일 관리, 이메일 발송, 기기 제어
- 세션과 채널을 넘어 유지되는 기억
- 사용자당 여러 격리된 에이전트 지원
- 확장 가능한 스킬/플러그인 시스템

**비기능:**
- 낮은 지연 (LLM 추론 포함 응답 시간 &lt; 5초)
- 자체 호스팅 가능 (사용자가 데이터를 통제)
- 안전 (샌드박스 실행, 권한 통제)
- 신뢰성 (상시 비서를 위한 24/7 가동)

### 하이레벨 설계

```
                     SYSTEM DESIGN

 ┌──────────────────────────────────────────────────────┐
 │                   API Gateway                         │
 │  ┌────────────┐  ┌────────────┐  ┌────────────┐     │
 │  │ WhatsApp   │  │ Telegram   │  │ Slack      │     │
 │  │ Webhook    │  │ Webhook    │  │ Events API │     │
 │  └─────┬──────┘  └─────┬──────┘  └─────┬──────┘     │
 │        └───────────────┼───────────────┘             │
 │                        ▼                              │
 │              ┌─────────────────┐                     │
 │              │ Message Router  │                     │
 │              │ (user lookup,   │                     │
 │              │  agent binding) │                     │
 │              └────────┬────────┘                     │
 └───────────────────────┼──────────────────────────────┘
                         │
          ┌──────────────▼──────────────┐
          │       Agent Orchestrator     │
          │  ┌───────────────────────┐  │
          │  │ Context Assembler     │  │
          │  │ (memory + skills +    │  │
          │  │  session history)     │  │
          │  └───────────┬───────────┘  │
          │              ▼              │
          │  ┌───────────────────────┐  │
          │  │ LLM Router           │  │
          │  │ (model selection,    │  │
          │  │  fallback, caching)  │  │
          │  └───────────┬───────────┘  │
          │              ▼              │
          │  ┌───────────────────────┐  │
          │  │ Tool Executor        │  │
          │  │ (sandboxed, gated,   │  │
          │  │  audited)            │  │
          │  └───────────────────────┘  │
          └─────────────────────────────┘
                         │
          ┌──────────────▼──────────────┐
          │       Storage Layer          │
          │  ┌──────┐ ┌──────┐ ┌─────┐ │
          │  │Memory│ │State │ │Audit│ │
          │  │Store │ │Store │ │ Log │ │
          │  └──────┘ └──────┘ └─────┘ │
          └─────────────────────────────┘
```

### 핵심 설계 결정

**1. 왜 마이크로서비스가 아니라 단일 Gateway 프로세스인가?**

개인 비서 용도에는 수평 확장이 필요 없으므로 OpenClaw는 단일 프로세스로 돈다. 사용자 한 명에 Gateway 하나다. 분산 시스템의 복잡함(서비스 탐색, 서비스 간 인증, 최종 일관성)이 사라지고, Raspberry Pi에서도 돌 만큼 배포가 단순해진다.

**2. 왜 통합 메시징 API가 아니라 채널 어댑터인가?**

메시징 플랫폼마다 고유한 제약(메시지 크기 제한, 미디어 지원, 입력 중 표시, 읽음 확인)이 있다. 플랫폼별 얇은 어댑터는 핵심 메시지 형식을 정규화하면서 플랫폼 고유 기능을 살린다. GoF의 어댑터 패턴이다.

**3. 도구 실행의 안전은 어떻게 다루는가?**

심층 방어로 접근한다. (a) 에이전트 수준의 도구 허용 목록이 이론상 쓸 수 있는 도구를 정한다. (b) 샌드박스 수준의 정책이 실제로 실행할 수 있는 도구를 따로 제한한다. (c) 상승된 접근에는 사용자별, 채널별 인가가 필요하다. (d) 하위 에이전트의 Docker 격리 덕분에 악성 프롬프트가 모델을 속여도 피해 범위가 갇힌다.

**4. 벡터 데이터베이스 서비스 없이 기억을 어떻게 관리하는가?**

OpenClaw는 기억을 에이전트 워크스페이스의 일반 Markdown 파일로 유지한다(정리된 사실은 `MEMORY.md`, 일일 노트는 `memory/YYYY-MM-DD.md`). 이 파일이 기준 데이터다. 기본 기억 엔진은 내장 SQLite 저장소에 키워드·벡터·하이브리드 검색으로 색인하므로 별도의 벡터 데이터베이스를 돌릴 필요가 없다. LanceDB와 Honcho 백엔드는 선택 플러그인이다. 단일 사용자 에이전트라면 파일 수백 개는 내장 색인에 무리 없이 들어간다. 면접에서의 설계 요점은 사람이 기억을 읽고 비교하고 고칠 수 있으며 색인은 거기서 다시 만들 수 있다는 것이다.

**5. 여러 채널의 세션 연속성은 어떻게 다루는가?**

모든 채널이 같은 Router를 거치고, Router가 플랫폼별 사용자 ID를 통합 내부 신원에 대응시킨다. 기억 저장소의 키는 채널이 아니라 에이전트이므로 대화 도중 WhatsApp에서 Slack으로 옮겨도 컨텍스트가 유지된다. CRM이 이메일, 전화, 채팅을 고객 레코드 하나에 연결하는 것과 개념이 비슷하다.

### 확장 논의

| 규모 | 아키텍처 | 비고 |
|-------|-------------|-------|
| 사용자 1명 | VPS의 단일 프로세스 | OpenClaw의 기본 설계 |
| 사용자 10명 | 사용자마다 Gateway 인스턴스 하나 | 각자 자체 호스팅 |
| 사용자 1,000명 | 관리형 멀티테넌트 플랫폼 | 완전한 재설계 필요: 제대로 된 격리, 공유 인프라, 과금 |
| 사용자 100K명 이상 | 에이전트 풀이 있는 분산 시스템 | 수평 확장, 큐 기반 분배, 공유 스킬 레지스트리 필요 |

"개인 비서"에서 "멀티테넌트 플랫폼"으로의 아키텍처 도약은 크다. OpenClaw는 의도적으로 이 경계를 넘지 않는다. 강점(단순함)이자 한계(대대적 재설계 없이는 SaaS로 확장 불가)다.

2026년 9월에 나온 호스팅 제품들이 그 표의 끝을 보여 준다. OpenAI dots, Meta Muse, Microsoft Copilot Autopilot은 모두 에이전트마다 자체 VM(또는 고객 테넌트 안의 컴퓨터)과 신원을 주고, 메시지마다 승인받는 방식을 선언적 규칙으로 대체한다. 예를 들어 dots는 행동마다 허용, 차단, 승인 요구를 정할 수 있고, 계정을 건드리거나 정보를 공유하는 것은 자동으로 검토하며, 진행 중인 작업이 없으면 읽기 전용 조사로 내려간다. 자격증명은 모델이 절대 읽지 않는 볼트에 있다. 면접에서는 이를 OpenClaw의 단일 프로세스, 단일 운영자 설계와 대비한다. 사용자 100K명으로의 도약은 Gateway를 확장하는 문제가 아니라 신뢰 모델을 바꾸는 문제다.

### 면접관이 물을 만한 후속 질문

**Q: 장기 기억용 벡터 데이터베이스는 어떻게 추가하겠는가?**
사용자 한 명이라면 대체로 필요 없다. 내장 색인(OpenClaw의 SQLite 엔진은 하이브리드 검색을 한다)으로 충분하다. 플랫폼 규모에서는 RAG 파이프라인을 추가한다. 에이전트가 기억을 저장하면 임베딩해 테넌트별로 나눈 벡터 DB(Qdrant, Weaviate)에 넣고, 턴마다 관련 기억 상위 K개를 검색해 컨텍스트에 주입한다. 주의할 점이 두 가지 있다. 사람이 읽을 수 있는 파일을 기준 데이터로 유지해 임베딩 모델이 바뀐 뒤에도 색인을 다시 만들 수 있게 한다. 그리고 검색이 도움이 되기는 하는지 측정한다. MemTrapBench(arXiv 2608.20202, 2026년 8월, 진행 중인 프리프린트)는 충실하게 저장된 관련 기억이 오히려 추론을 왜곡하는 작업을 만들었고, 시험한 모든 기억 전략(모델 계열 2종, 프레임워크 5종)이 기억을 쓰지 않는 것보다 나빴다. 기억 쓰기에 게이트를 두고, 기억 없는 기준선과 비교해 회상을 평가한다.

**Q: 멀티테넌트로 만들려면?**
컨테이너 수준에서 격리한다. 테넌트마다 저장 볼륨, 네트워크 네임스페이스, API 키 설정이 분리된 자체 Gateway 컨테이너를 준다. 테넌트별 네임스페이스가 있는 Kubernetes를 쓰고, 앞에 테넌트 도메인을 컨테이너에 대응시키는 라우팅 계층을 둔다.

**Q: LLM 비용을 통제하는 속도 제한은 어떻게 하겠는가?**
세 단계다. (a) Gateway의 사용자별 메시지 속도 제한, (b) 오케스트레이터가 추적하는 에이전트별 토큰 예산, (c) 단순한 질의를 저렴한 모델로 보내는 모델 라우팅. 예산에 가까워지면 사용자에게 알리고 일·월 상한을 설정할 수 있게 한다. 상한은 알리기만 하지 말고 에이전트를 멈추게 하고(Claude Managed Agents의 세션 예산은 `budget_reached`로 멈춘다), 캐시가 빗나갔을 때의 정가를 기준으로 예산을 잡는다. 콜드 프롬프트 캐시는 이력이 긴 에이전트의 요금을 몇 배로 늘릴 수 있기 때문이다.

---

## 참고 문헌

- OpenClaw Official Documentation: https://docs.openclaw.ai
- OpenClaw GitHub Repository and releases: https://github.com/openclaw/openclaw
- OpenClaw Wikipedia: https://en.wikipedia.org/wiki/OpenClaw
- OpenClaw Skills Documentation: https://docs.openclaw.ai/tools/skills
- OpenClaw Security Architecture: https://docs.openclaw.ai/gateway/security
- OpenClaw Configuration Reference: https://docs.openclaw.ai/gateway/configuration
- OpenClaw Multi-Agent Routing: https://docs.openclaw.ai/concepts/multi-agent
- OpenClaw Sandboxing: https://docs.openclaw.ai/gateway/sandboxing
- OpenClaw advisory GHSA-pw3x-g8v8-fvj2: https://github.com/openclaw/openclaw/security/advisories/GHSA-pw3x-g8v8-fvj2
- Hermes Agent advisory GHSA-8hwc-9vw4-p6q9 (CVE-2026-144411): https://github.com/advisories/GHSA-8hwc-9vw4-p6q9
- OpenClaw Docker Install: https://docs.openclaw.ai/install/docker
- Milvus Blog: Complete Guide to OpenClaw: https://milvus.io/blog/openclaw-formerly-clawdbot-moltbot-explained-a-complete-guide-to-the-autonomous-ai-agent.md
- DigitalOcean: What is OpenClaw: https://www.digitalocean.com/resources/articles/what-is-openclaw
- awesome-openclaw-agents (Community Skills): https://github.com/mergisi/awesome-openclaw-agents

---

*다음: [컴퓨터 사용 에이전트](04-computer-use-agents.md). Anthropic의 코딩 중심 에이전트 접근과의 비교는 [Claude Code 심층 분석](../09-frameworks-and-tools/09-claude-code.md)을 참고한다.*
