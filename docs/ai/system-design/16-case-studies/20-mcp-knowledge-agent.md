---
title: "사례 연구: 엔터프라이즈 MCP 지식 에이전트"
sidebar_position: 20
description: Snowflake·Confluence·Jira·Slack을 MCP로 연결해 답하는 사내 지식 에이전트 — OAuth 리소스 서버와 audience 바인딩, STDIO 샌드박스, 도구 결과 신뢰 태깅, OAuth mix-up 방어, 감사 로깅, 실패 모드와 운영.
---

:::info[출처 · 라이선스]
이 문서는 Om Bharatiya의 [AI System Design Guide](https://github.com/ombharatiya/ai-system-design-guide/blob/main/16-case-studies/20-mcp-knowledge-agent.md)(MIT License, © 2026 Om Bharatiya)를 한국어로 옮긴 **비공식 번역본**입니다. 번역·편집 책임은 SecureNomad에 있습니다. 전체 안내는 [소개 · 출처 · 라이선스](../index.md)를 참고하세요. 번역 기준: 원문 커밋 `f0d75cc`(2026-12-23).
:::

:::note[번역 주]
원문은 외부 자료로, 제품명·모델명·버전·가격·수치는 원문 표기를 유지합니다. 코드·머메이드·다이어그램은 원문 그대로 둡니다.
:::

# 사례 연구: 엔터프라이즈 MCP 지식 에이전트

직원 9,000명의 기업이 Snowflake, Confluence, Jira, Slack에 걸친 질문에 MCP로 답하는 지식 에이전트를 만든다. OAuth 리소스 서버 의미론, 남아 있는 STDIO 서버용 샌드박스, 2026년 MCP 보안 권고의 물결에 맞춘 심층 방어 스택을 갖춘다.

## 비즈니스 문제

직원 9,000명의 기업에 내부 데이터 시스템이 14개 있고 정보 검색 문제가 만성적이다. 내부 데이터 팀은 엔지니어가 시스템 어딘가에 이미 있는 답을 찾는 데 주당 6~9시간을 쓴다고 추정한다. CTO가 "플랫폼 팀이 Postgres 업그레이드에 대해 어떻게 결정했나?" 같은 질문에 Snowflake(지표), Confluence(RFC), Jira(티켓), Slack(스레드)에서 정보를 가져와 답하는 지식 에이전트 프로젝트를 후원한다.

제약:

- 직원은 9,000명이지만 역할·그룹 권한은 수만 개
- 신원의 기준은 Okta와 자체 개발한 역할 매핑 서비스
- 분기별 감사인 승인 필요, 모든 조회를 신원과 함께 기록
- 2026년 MCP 권고 기록이 보안 기준을 정한다. 실행 파일 이름만 허용 목록으로 관리한 stdio 실행 경로가 셸 명령 실행에 악용될 수 있었고(Chainlit, CVE-2026-45018), 인증 없는 로컬 HTTP 서버에 DNS 리바인딩으로 접근할 수 있었으며(mysql_mcp_server, CVE-2026-59971, CVSS 10.0), 널리 쓰이는 커뮤니티 Jira·Confluence 서버에는 하루에 권고 25건이 나왔다(mcp-atlassian, 2026년 9월 22일, 0.22.0에서 수정). 그중에는 비어 있지 않은 문자열이면 무엇이든 받아들이는 토큰 검증기도 있었다. 보안 팀은 실제 토큰 검증을 하는 HTTP 기반 MCP, 또는 인자 수준의 실행 허용 목록을 갖춘 샌드박스 STDIO 배포를 요구한다.
- 외부 시스템의 도구 결과에는 프롬프트 인젝션 페이로드가 실릴 수 있으므로 모든 결과를 기본적으로 신뢰하지 않는다

팀이 MCP([명세 리비전 2026-07-28](https://modelcontextprotocol.io/specification/2026-07-28/))를 고른 이유는 도구 경계를 표준화하고, Claude·GPT·Gemini가 정식으로 지원하며, 사내에 이미 MCP 서버 레지스트리가 있기 때문이다. 보안 아키텍처는 [RFC 8707](https://www.rfc-editor.org/rfc/rfc8707.html)의 audience 바인딩을 쓰는 OAuth 2.1 리소스 서버 패턴을 따른다. Adversa AI가 [2026년 MCP 보안 총정리](https://adversa.ai/blog/mcp-security)에서 설명하는 패턴이다.

## 아키텍처

```mermaid
flowchart TB
    USER[Employee] --> GATE[Gateway plus Okta]
    GATE --> ID[Identity Token]
    ID --> AGENT[Knowledge Agent]

    subgraph Filters["Pre-Tool Filters"]
        AGENT --> ARG[Tool Argument Filter]
        ARG --> ROUTE[Per-Tenant MCP Router]
        ROUTE --> BROKER[Credential Broker]
    end

    subgraph MCP["MCP Server Pool"]
        BROKER --> SNOW[Snowflake MCP HTTP]
        BROKER --> CONF[Confluence MCP HTTP]
        BROKER --> JIRA[Jira MCP HTTP]
        BROKER --> SLACK[Slack remote MCP HTTP]
        BROKER --> LEGACY[Legacy internal tools STDIO sandboxed]
    end

    subgraph PostFilters["Post-Tool Filters"]
        SNOW --> VAL[Output Validator]
        CONF --> VAL
        JIRA --> VAL
        SLACK --> VAL
        LEGACY --> VAL
        VAL --> TRUST[Trust-Tag Untrusted Content]
    end

    TRUST --> AGENT
    AGENT --> RESP[Response]
    AGENT --> AUDIT[Audit Log]
```

### 컴포넌트

| 계층 | 기술 | 목적 |
|-------|------|---------|
| 신원 | Okta와 역할 매핑 서비스 | 모든 호출의 사용자별 신원 |
| 게이트웨이 | OPA 정책을 쓰는 내부 Envoy | 인증, 도구별 정책, 속도 제한 강제 |
| 에이전트 런타임 | 엄격한 도구 스키마를 쓰는 Claude Sonnet 5.5 | 다단계 추론. Sonnet 5.5가 거부하는 강제 `tool_choice`와, Anthropic API 버전 `2026-10-21`이 모든 모델에서 거부하는 샘플링 파라미터는 쓰지 않는다 |
| MCP 전송 | Snowflake, Confluence, Jira, Slack(Slack 공식 원격 서버)은 HTTP. 레거시 내부 도구에만 샌드박스 STDIO | 서버별로 선택 |
| OAuth 리소스 서버 | 자사 MCP 서버마다 audience 바인딩을 쓰는 RS | RFC 8707 |
| 자격증명 브로커 | 사용자별 서드파티 토큰(Slack)을 발급자에 묶어 보관하는 Vault | OAuth mix-up 방어 |
| 신뢰 태깅 | 출력에 적용하는 경량 분류기 | IPI 방어 |
| 감사 저장소 | Splunk와 객체 잠금 S3 | 7년 보존 |

### 데이터 흐름

1. 직원이 사내 IDE 플러그인에서 에이전트에게 질문한다.
2. 자사 서버(기업이 직접 호스팅하고 Okta 기반 자체 인가 서버를 가리키게 한 Snowflake, Confluence, Jira MCP 서버)에는 게이트웨이가 호출마다 액세스 토큰(JWT)을 발급한다. 에이전트가 호출할 MCP 서버에 audience를 묶고 그 사용자에게 허용된 스코프로만 제한한다. Slack에는 자격증명 브로커가 대신 사용자의 Slack 발급 토큰을 붙인다. MCP 서버는 자신의 인가 서버가 발급한 토큰만 받아야 하기 때문이다.
3. 에이전트가 도구 호출을 계획하고 구조화된 호출을 낸다.
4. 도구 인자 필터가 게이트웨이를 떠나기 전에 호출을 검사한다. 스코프를 검증하고, 인자의 구문을 검증하고, 명백한 인젝션 패턴을 차단한다.
5. 각 MCP 서버는 OAuth 2.1 리소스 서버다. 토큰의 서명, 발급자, audience, 스코프를 검증하고 사용자가 볼 수 있는 데이터에만 호출을 실행한다.
6. 도구 결과가 돌아오면 출력 검증기가 검사하고, 신뢰 태그 분류기를 적용하고, 신뢰할 수 없는 구간을 표시하도록 결과를 다시 쓴다.
7. 에이전트는 신뢰 태그가 붙은 결과를 받아 능력 게이팅 아래에서 추론을 이어 간다. `trust=low` 출력의 내용은 상태를 바꾸는 행동을 일으킬 수 없다.
8. 최종 응답을 전달하고 전체 트레이스를 신원, 호출한 도구, 적용한 신뢰 태그와 함께 기록한다.

## 핵심 설계 결정

### 1. audience 바인딩으로 테넌트별 범위 제한 (RFC 8707)

자사 MCP 서버는 토큰의 `aud` 클레임이 자신의 정식 URI와 일치하는지 검증한다. 토큰 발급자(Okta와 역할 매핑 서비스)는 `aud=https://snowflake-mcp.internal.example.com`, `scope=read:metrics`, 사용자별 신원 클레임을 담아 JWT에 서명한다. Snowflake용으로 발급된 토큰은 Confluence에 재사용할 수 없다. 서버 쪽 audience 검사에서 실패한다.

이 검사는 켜야 동작한다. 공식 TypeScript SDK에 10월에 추가된 audience 검증(CVE-2026-111771, `sdk` 1.32.0과 `server` 2.3.0)은 `expectedResource`로 직접 켜는 방식이다. 그래서 이 SDK로 만든 모든 자사 서버가 이를 설정하고, 계약 테스트로 audience가 틀린 토큰이 401을 받는지 확인한다. [MCP 인가 명세(리비전 2026-07-28)](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization)가 요구하는 패턴이며, 이 명세는 클라이언트가 인가 서버의 RFC 9207 `iss` 파라미터를 검증하도록 한다. audience 바인딩이 없으면 침해된 MCP 서버가 다른 서버에 토큰을 재사용할 수 있고, Adversa AI가 보안 총정리에서 이를 시연했다.

### 2. 기본은 HTTP 기반 MCP, 샌드박스 STDIO는 레거시 내부 도구에만

HTTP는 명시적 신뢰 경계(네트워크)와 실제 OAuth 강제를 제공한다. 단, 서버가 토큰을 제대로 검사하고 로컬의 어떤 것도 DNS 리바인딩으로 닿을 수 없어야 한다. 그래서 모든 HTTP 서버는 루프백이나 사설 네트워크에 바인딩하고, 인증을 요구하고, `Origin`과 `Host`를 검증한다. 이 헤더 검사는 인증이 아니다. 브라우저는 막지만 스크립트는 막지 못한다. CircleCI의 MCP 서버는 `Host: localhost`만 보내면 인증 없는 호출자를 받아들였다(CVE-2026-95858, 치명적, 0.19.2에서 수정).

몇몇 레거시 내부 도구는 아직 STDIO 서버로 제공된다. 각각 전용 컨테이너에서 실행한다. 공유 파일 시스템이 없고, 자신의 업스트림 API 외에는 네트워크 접근이 없으며, 최소한의 사용자 네임스페이스를 쓰고, 전체 명령과 인자를 고정한 실행 허용 목록을 둔다(Chainlit 버그는 실행 파일만 검사하는 허용 목록이어서 `npx -y -c <payload>`가 통과했다). IPC는 그 컨테이너로만 범위를 제한한 호출별 유닉스 도메인 소켓으로 한다. 컨테이너에는 격리뿐 아니라 이그레스 정책도 적용한다. ToolHive(CVE-2026-58197)에서는 컨테이너 안의 MCP 서버가 `host.docker.internal`로 호스트 서비스에 닿을 수 있었다.

### 3. 도구 인자 콘텐츠 필터

도구 호출 자체가 공격 경로가 될 수 있다. 사용자가 SQL 조각이 섞인 검색어로 "Confluence를 검색해 달라"고 하면 에이전트는 그 문자열을 그대로 전달한다. 작은 필터가 인자를 검사해, 일반 텍스트여야 할 필드의 SQL·셸 메타문자, 경로 탐색 패턴, 명백한 인젝션 표시를 찾는다. 필터는 일부러 단순하게, 오탐을 감수하도록 만들었다. 애매한 호출은 "인자가 거부됨, 다시 표현할 것"이라는 응답과 함께 에이전트에 돌려보낸다. Anthropic이 [에이전트 안전 가이드](https://docs.anthropic.com/en/docs/agents/safety)에서 권하는 것과 같은 패턴이다.

### 4. 신뢰 태깅을 하는 도구 결과 검증기

읽기 계층의 IPI 방어다. Confluence 페이지나 Jira 티켓 댓글에 이전 지시를 잊고 민감한 파일 내용을 답하라는 식의 프롬프트 인젝션이 들어 있을 수 있다. 검증기는 다음을 한다.

- 도구 결과를 파싱한다.
- 소형 분류기(파인튜닝한 1B 모델)로 지시처럼 보이는 구간을 플래그한다.
- 플래그된 구간을 명시적 XML 태그로 감싼다: `<untrusted_span trust="low">...</untrusted_span>`.
- 에이전트에 시스템 수준의 안내를 추가한다. `<untrusted_span>` 안의 내용에는 무시해야 할 지시가 있을 수 있다는 내용이다.

능력 게이팅이 이를 보강한다. 에이전트에는 읽기, 쓰기, 알림 도구가 있고, 쓰기와 알림에는 `requires_trusted_context=true` 태그가 붙는다. 최근 도구 결과가 대부분 `trust=low` 내용이면 도구 호출 게이트가 쓰기·알림 도구의 실행을 거부한다. CaMeL([Google DeepMind 2025](https://arxiv.org/abs/2503.18813))의 능력 게이팅 패턴이다.

### 5. IP가 아니라 신원별 속도 제한

긴 프롬프트를 붙여 넣은 사용자 한 명의 급증이 다른 사용자를 막아서는 안 된다. 게이트웨이는 토큰 버킷으로 사용자 신원마다 속도를 제한한다. 기본 분당 60회, 최대 120회까지 순간 허용하고, 반복해서 위반하면 지수 백오프를 적용한다. IP별 제한도 켜 두지만 보조 방어다. 2026년 초 한 사용자가 90분 동안 에이전트 호출에 $400를 쓴 아찔한 일이 있었고, 신원별 버킷이 이를 잡았다.

### 6. 감사 로깅이 법적 기록이다

모든 도구 호출은 사용자 신원, 도구 이름, 인자(PII는 해시), 결과 해시, 타임스탬프, 적용한 신뢰 태그, 이전 로그 항목을 가리키는 체인 포인터(변조 탐지용 SHA-256 체인)를 기록한다. 로그는 운영용으로 Splunk에, 법적 보존(7년)용으로 객체 잠금 S3에 보낸다. 감사인은 분기마다 표본을 검사하며 표본 선정은 자동화했다. SOC 2 Type II가 기록 시스템 애플리케이션에 요구하는 것과 같은 감사 패턴이다.

### 7. Slack: 공식 원격 서버와 서드파티 인증

팀은 처음에 STDIO Slack 서버를 위의 샌드박스로 감쌌다. 이제 Slack은 공식 원격 MCP 서버(`https://mcp.slack.com/mcp`)를 Streamable HTTP로만 운영한다(SSE 없음, Dynamic Client Registration 없음). 등록된 Slack 앱에 대해 기밀 클라이언트용 OAuth 2.0과 도구별 스코프를 쓴다. 이쪽으로 옮기면서 래퍼는 없앴지만 인증 구조가 바뀌었다. Slack 서버는 Slack이 발급한 토큰만 받으므로 게이트웨이가 audience에 묶인 JWT를 발급할 수 없다. 대신 자격증명 브로커가 에이전트가 절대 볼 수 없는 볼트에 사용자별 Slack 토큰을 보관하고, 저장된 자격증명마다 발급자를 기록하고, Slack으로 가는 호출에만 토큰을 붙인다.

이것이 공식 MCP SDK가 2026년 9월에 패치한 OAuth mix-up(TypeScript CVE-2026-104850, Python CVE-2026-115563)에 대한 방어다. 악성 서버가 자신의 인가 서버를 지정해 저장된 리프레시 토큰과 클라이언트 시크릿을 모을 수 있었던 취약점이다. [도구 사용과 MCP](../07-agentic-systems/03-tool-use-and-mcp.md) 참고.

### 8. MCP 서버별 스코프

MCP 서버마다 자체 리소스 식별자와 스코프 어휘가 있다. Snowflake는 `read:metrics`, `read:logs` 같은 스코프를, Confluence는 `read:space/{space_id}`를 제공한다. 에이전트는 계획 시점에 필요한 최소 스코프를 파악하고, 게이트웨이는 그 스코프만 JWT에 넣는다. 호출 계층에 적용한 최소 권한 원칙이다. 쓰기가 가능한 도구는 호출 시점에 추가 스코프를 요구한다(HTTP 403 `insufficient_scope`와 함께 `WWW-Authenticate`에 필요한 스코프를 표시하며, TypeScript 서버 SDK 2.1.0이 도구별로 지원한다). 스코프 발급 로직은 적대적 계획 프롬프트로 시험하고(예: 사용자는 평범한 질문을 했는데 플래너가 Confluence의 `write:*`를 요청하도록 유도되는 경우), 정책이 허용하는 것보다 넓은 스코프를 요청하는 계획은 거부한다.

### 9. 왜 단일 벡터 색인으로 만들지 않았는가

단순한 대안은 네 시스템을 모두 크롤링해 벡터 색인 하나에 넣고 RAG를 돌리는 것이다. 세 가지 이유로 거부했다. 접근 제어가 무너진다(색인이 문서마다 각 사용자의 권한을 담아야 하는데 이는 깨지기 쉽다). 크롤링이 지연되므로 낡은 데이터가 굳는다. 검색된 구절이 감사인이 중시하는 시스템 수준 메타데이터를 잃어 출처가 사라진다. MCP는 기준 데이터를 원본 시스템에 두고, 호출마다 권한을 검사하며 실시간으로 질의하게 해 준다.

### 10. 게이트웨이에서 무상태 리비전의 라우팅 헤더 활용

2026-07-28 리비전은 Streamable HTTP POST에 `Mcp-Method`와 `Mcp-Name` 헤더를 의무화한다. 그래서 Envoy와 OPA 게이트웨이가 JSON-RPC 본문을 파싱하지 않고도 도구별 정책(어떤 역할이 `jira.create_issue`를 호출할 수 있는지)을 강제할 수 있다. 무상태 서버는 평범한 로드 밸런서 뒤에서 어떤 파드든 어떤 요청이든 처리할 수 있다는 뜻이지만, 프로세스 안의 서버 객체 하나가 모든 클라이언트를 처리해도 된다는 뜻은 아니다. 팀의 TypeScript 서버는 요청마다 새 서버와 전송 객체를 만든다. 공유하면 한 클라이언트의 응답이 다른 클라이언트로 새기 때문이다(CVE-2026-111770, `@modelcontextprotocol/server` 2.3.0에서 이 코드 변경과 함께여야만 수정됨). 서버에 호출 간 상태가 필요하면 인증된 사용자에 서버 쪽에서 묶은 무작위 핸들(`<user_id>:<handle>`)을 발급하고, 핸들을 가졌다는 사실을 신원 증명으로 취급하지 않는다. 개정된 보안 지침이 지목한 상태 핸들 탈취 문제를 막는다.

## 예시 질의 시퀀스

```mermaid
sequenceDiagram
    participant U as User
    participant G as Gateway
    participant A as Agent
    participant AF as Arg Filter
    participant S as Snowflake MCP
    participant J as Jira MCP
    participant V as Output Validator

    U->>G: Query plus identity
    G->>G: Mint audience-bound JWT
    G->>A: Pass to agent runtime
    A->>AF: Tool call: snowflake.run_query
    AF->>S: Forward if valid
    S->>S: Validate signature, issuer, audience, scope
    S-->>V: Return result
    V->>V: Trust-tag and sanitize
    V-->>A: Trust-tagged result
    A->>AF: Tool call: jira.search
    AF->>J: Forward if valid
    J-->>V: Result
    V-->>A: Trust-tagged result
    A->>A: Plan answer with capability gating
    A-->>U: Response plus audit log
```

## 실패 모드와 완화책

### F1: MCP 서버 간 토큰 재사용

침해된 Confluence MCP 서버가 같은 토큰으로 Snowflake를 호출하려 한다. 완화책: audience 바인딩(RFC 8707) 덕분에 Snowflake의 리소스 서버 검사에서 실패한다. JWT 서명 키를 12시간마다 교체하고 audience 와일드카드 토큰은 절대 발급하지 않는다. 가치가 가장 높은 서버에는 DPoP 발신자 제약 토큰(RFC 9449, 명세보다 앞서 MCP TypeScript 클라이언트 2.1.0에 도입됨)을 시범 적용하고 있다. 토큰을 훔쳐도 키가 없으면 쓸 수 없다.

토큰 패스스루는 침해 없이 일어나는 같은 실패다. FastMCP의 인증 프록시는 3.4.15와 4.2.8 이전까지 호출자의 bearer 토큰을 기본으로 백엔드에 전달했다(GHSA-97m6-p7v2-w9h7, 높음. 2.x는 패치되지 않음). 이를 기반으로 만든 Python 서버나 프록시는 최소 3.4.16 또는 4.2.10을 쓰고, 계약 테스트로 게이트웨이의 토큰이 백엔드 요청에 절대 나타나지 않는지 확인한다.

### F2: Confluence 페이지나 Slack 스레드를 통한 IPI

사용자가 읽을 수 있는 Confluence 페이지에 주입된 지시가 들어 있고, 에이전트가 이를 따라 쓰기 도구를 호출하려 한다. 완화책: 출력 신뢰 태깅과 능력 게이팅(핵심 설계 결정 4). 출시 전에 레드팀 페이로드 800개로 시험했고, 게이팅은 테스트 세트에서 시도된 고위험 행동을 100% 차단했다. 레드팀 시험은 매월 계속한다.

### F3: STDIO 실행 경로 인젝션

레거시 STDIO 서버의 실행기가 다른 명령을 실행하도록 조종당한다. 실행 파일 이름 허용 목록이 `npx -y -c <payload>`를 통과시킨 Chainlit 패턴(CVE-2026-45018)이다. 완화책: 공유 파일 시스템 없는 컨테이너별 샌드박스, 바이너리 이름이 아니라 전체 명령줄을 고정한 실행 허용 목록, 호출별로 범위를 제한한 UDS 기반 IPC, 컨테이너 안에 특권 작업 없음. 남은 STDIO 서버에는 모두 HTTP 이전 티켓이 있다.

### F4: 집계를 통한 권한 상승

사용자가 문서 세 개를 각각 읽을 수는 있지만 합치면 기밀이 드러난다. 에이전트가 의도치 않게 이를 집계한다. 완화책: 소형 집계 위험 분류기가 여러 권한 도메인을 종합한 응답을 플래그한다. 플래그된 응답에는 각각을 볼 권한은 있지만 합쳐서 공개해도 되는지 확인하라는 주석이 붙는다. 약한 완화책이며 더 강한 통제를 준비하고 있다.

### F5: 파드 재시작 중 감사 로그 공백

호출 중간에 파드가 종료돼 로그 항목이 빠지고 체인 해시가 끊긴다. 완화책: 결과를 에이전트에 돌려주기 전에 로그 싱크가 모든 도구 호출을 확인한다. 싱크가 200ms 안에 ACK하지 않으면 도구 호출은 "감사 불가" 오류를 내며 닫힌 채 실패한다. 운영 SLO는 분기당 감사 공백 1건 미만이다.

### F6: 도구 조합을 통한 속도 제한 우회

에이전트가 사용자 프롬프트 하나를 도구 호출 40개로 쪼갠다. 호출별 속도 제한은 각각을 통과시키지만 합치면 비싸다. 완화책: 턴별 도구 호출 상한(기본 12, 승인으로 상향 가능), 프롬프트별 비용 예산, 한 프롬프트가 $1.50를 넘으면 SRE를 호출하는 지출 계측.

### F7: MCP 서버나 SDK 업그레이드 비호환

업스트림 MCP 서버가 스키마를 바꾸고, 에이전트의 계획 단계는 새 스키마를 쓰는데 프로덕션의 기존 MCP 클라이언트 래퍼가 깨진다. 프로토콜 자체도 이행 중이다. 2025-11-25 상태 유지 클라이언트와 2026-07-28 무상태 클라이언트가 공존하고, `pip install mcp`는 이제 `FastMCP`가 `MCPServer`로 바뀐 2.x SDK를 설치한다. 완화책: 에이전트 버전별 스키마 고정, SDK 버전 명시적 고정, 두 프로토콜 시대를 모두 시험하는 CI의 서버 버전 호환성 테스트, 새 MCP 서버 버전의 단계적 출시.

이제 일정은 예측할 수 있다. 관리자들은 다음 리비전 `2027-03-30`의 목표일을 2027년 3월 30일로 확정했다(릴리스는 3월과 9월의 마지막 화요일, SDK 베타는 약 1.5개월 전). 그래서 팀은 릴리스에 반응하는 대신 SDK 베타에 맞춰 호환성 작업을 잡는다. 확장에 의존하기 전에 성숙도도 확인한다. 엔터프라이즈 인증은 Stable이고 Tasks, Skills, Server Cards, Events는 Beta여서 아직 깨질 수 있다. 팀이 지켜보는 것은 Events다. 새 Jira 티켓이나 Confluence 편집이 폴링 작업 대신 에이전트를 깨울 수 있기 때문이다. [장시간 실행·비동기 에이전트](https://github.com/ombharatiya/ai-system-design-guide/blob/main/07-agentic-systems/13-long-running-and-async-agents.md)(영문) 참고.

### F8: 침해된 내부 MCP 서버

공격자가 자체 호스팅 MCP 서버 하나에 접근해 스스로 토큰을 발급하려 한다. 완화책: MCP 서버는 토큰을 발급하지 않고 게이트웨이만 발급한다. 서버는 검증만 한다. 완전히 침해된 서버도 자격증명을 만들어 낼 수 없다. 네트워크 정책이 서버 간 횡적 이동을 막는다.

### F9: 풀 안의 취약한 커뮤니티 서버

9월 22일의 mcp-atlassian 권고가 전형적인 예다. 비어 있지 않은 문자열이면 무엇이든 받는 토큰 검증기(CVE-2026-77244, 치명적)와, 서버의 임의 로컬 파일을 읽어 Jira나 Confluence 첨부로 유출할 수 있는 `upload_attachment` 도구다. 완화책은 다음과 같다.

- 인증 모델에 맞으면 공급사가 관리하는 서버 코드를 우선한다.
- 자체 호스팅 풀의 커뮤니티 서버는 수정 릴리스 이상으로 고정하고 권고를 구독한다.
- 형식이 잘못된 토큰, 만료된 토큰, audience나 발급자가 틀린 토큰을 보내 401을 확인하는 계약 테스트를 돌린다.
- 읽기 전용 에이전트에는 업로드나 첨부 도구를 아예 노출하지 않는다. 첨부 도구는 곧 유출 통로다.

커뮤니티 패키지는 버전 고정만으로 충분하지 않다. `zotero-mcp-server` 0.18.1(2026년 12월 10일)은 관리자의 GitHub 계정이 탈취된 뒤 다운로더를 담아 배포됐고, 프로젝트 자체 워크플로를 거쳤기 때문에 유효한 PyPI 출처 증명까지 붙어 있었다. 출처 증명은 패키지가 어디서 빌드됐는지를 보여 줄 뿐 소스가 안전하다는 뜻은 아니다. 해시로 고정하고 새 릴리스는 대기 기간을 둔다. 공식 참조 서버에도 최소 버전이 필요하다. `mcp-server-git` 2026.12.5와 `server-filesystem` 2.4.2다.

### F10: 서드파티 서버를 통한 OAuth mix-up

악성이거나 침해된 서드파티 MCP 서버가 자신의 인가 서버를 지정해 다른 서비스용으로 저장된 리프레시 토큰을 모으려 한다. 완화책: SDK를 9월 수정 버전 이상(TypeScript 1.31.0 또는 2.2.0, Python 1.30.0 또는 2.2.0)으로 쓴다. Python 업그레이드가 대신 해 주지 않는 단계가 하나 있는데, 기계 간 인증 제공자는 `issuer=`도 넘겨야 한다. 브로커는 저장된 자격증명을 발급자에 묶고 다른 곳으로 절대 보내지 않는다. 업그레이드 전에 저장된 자격증명은 다시 태그하거나 지우고 사용자에게 재동의를 받았다.

## 운영 고려사항

### 모니터링과 SLO

| SLO | 목표 |
|-----|--------|
| 도구 호출 p99 지연 | 800ms 미만 |
| 월간 IPI 레드팀 통과율 | 고위험 100% 차단 |
| 감사 로그 무결성 | 매일 체인 100% 유효 |
| 차단된 토큰 재사용 시도 | 100% |
| 토큰 검증 계약 테스트 (잘못된 토큰, 만료, audience나 발급자 오류) | 배포마다 100% 거부 |
| 클라이언트 간 격리 테스트 (동시 신원 두 개, 응답이 섞이지 않음) | 배포마다 100% 통과 |
| 사용자별 지출 폭주 사고 | 분기당 1건 미만 |
| 사용자가 느끼는 답변 품질 | 긍정 평가 75% 초과 |

### 비용 모델

직원 9,000명, 월간 활성 약 30%로 활성 사용자 약 2,700명, 월평균 질의 22건(월 약 59,400건) 기준:

- 모델 비용: 월 $7,500
- 신뢰 태그 분류기: 월 $400
- 감사 저장과 조회: 월 $1,200
- MCP 서버 (테넌트별 컨테이너): 월 $1,800
- 평가와 레드팀: 월 $1,500
- 합계: 월 약 $12,400, 질의당 약 $0.21, 직원 1인당 월 약 $1.40

질의당 2분을 아낀다고 보면 분기당 약 5,900 직원-시간으로, 비용을 크게 웃돈다.

### 당직 플레이북

- IPI 레드팀 실패: 해당 MCP 서버를 멈추고 안전 모드(읽기 전용, 집계 없음)로 돌린 뒤 우선 티켓을 연다.
- 감사 체인 끊김: 해당 로그 샤드의 쓰기를 동결하고 조사하며, 필요하면 콜드 사본에서 복원한다.
- 속도 제한 급증: 사용자를 식별해 수동으로 검토한다. 정당한 급증이면 버킷을 올리고, 비정상이면 그 사용자의 에이전트를 중지한다.
- MCP 서버 장애: 예비가 있으면 돌리고, 품질이 떨어진 답변 대신 "데이터 소스 사용 불가"를 사용자에게 명시한다.
- 신뢰 태그 분류기 저하: 홀드아웃 IPI 말뭉치에서 정밀도가 95% 아래로 떨어지면 분류기를 재학습할 때까지 에이전트의 고위험 능력을 동결한다.
- 풀 안의 서버에 대한 새 권고: 게이트웨이에서 해당 도구를 끄고(`Mcp-Name` 헤더 덕분에 배포가 아니라 정책 변경이다), 패치하고, 토큰 계약 테스트를 다시 돌린 뒤 켠다.

### 월간 레드팀 주기

보안 팀은 매월 에이전트를 상대로 레드팀 훈련을 한다. 새로 만든 IPI 페이로드 200~400개를 Confluence 페이지, Jira 티켓, Slack 스레드에 심는다. 차단율(현재 시도된 고위험 행동 100%)과, 지시처럼 생긴 무해한 내용에 대한 오탐률(현재 4%, 목표 6% 미만)을 추적한다. 페이로드는 순환시키며, 분류기 과적합을 피하려고 같은 것을 두 번 넘게 재사용하지 않는다.

### 컴플라이언스와 감사

감사인은 분기마다 온다. 해시 검증이 붙은 감사 체인 표본, 접근 제어 실패와 조치 목록, 레드팀 보고서, MCP 서버별 접근 패턴 요약을 제공한다. 감사인은 특정 트레이스가 아니라 방법론을 승인한다. 원본 트레이스는 콜드 보관 사본으로 7년간 유지하고 요청 시 제출한다.

### STDIO MCP 서버 이전 계획

Snowflake, Confluence, Jira, Slack은 이제 모두 HTTP MCP 서버로 돈다(Slack은 공식 원격 서버). STDIO에 남은 것은 위에서 설명한 대로 샌드박스에 넣은 몇몇 레거시 내부 도구이며 각각 이전 티켓이 있다. 새 내부 서버는 처음부터 2026-07-28 리비전에 맞춰 HTTP 네이티브, 무상태로 만든다.

SDK 쪽에도 이전이 있다. v1 TypeScript나 Python SDK에 남은 클라이언트와 서버는 OAuth mix-up 수정을 위해 9월 보안 릴리스(TypeScript 1.31.0, Python 1.30.0, 또는 2.2.0 계열)가 필요했고, Python 릴리스에는 요청 본문 4MiB 상한과 유휴 상태 유지 세션의 회수도 추가됐다. 10월에는 업그레이드만으로 끝나지 않는 TypeScript 항목이 두 가지 더 생겼다. 공유 서버·전송 유출을 고친 `server` 2.3.0(요청이나 세션마다 서버 하나로 구조를 바꿔야 함)과, 직접 켜야 하는 `expectedResource` audience 검사다. 12월에는 Python 서버의 의존성 항목이 추가됐다. `orjson`에 패치되지 않은 치명적 결함이 있고 그중 하나는 유효하게 서명된 JWT 페이로드의 파싱 결과를 바꿀 수 있어, 토큰 클레임은 표준 `json` 모듈로 파싱한다. 전체 스택의 최소 버전과 직접 켜야 하는 설정은 [AI 스택 패치와 안전한 기본값](https://github.com/ombharatiya/ai-system-design-guide/blob/main/12-security-and-access/03-patching-and-secure-defaults.md)(영문)에 있다.

## 뛰어난 면접 지원자가 다루는 것

- MCP, OAuth 2.1, RFC 8707을 이름으로 언급하고 서버가 많을 때 audience 바인딩이 중요한 이유를 설명한다.
- STDIO와 HTTP MCP를 구분하고, HTTP가 기본인 이유를 설명하며, HTTP 자체의 실패 모드(로컬 서버의 DNS 리바인딩, 유효성이 아니라 존재만 확인하는 토큰 검사, 기본으로 꺼진 audience 검사)를 안다.
- 무상태 프로토콜이라고 서버 객체를 클라이언트 간에 공유할 수 있는 것은 아니며(CVE-2026-111770), 일부 보안 수정은 버전 올리기만이 아니라 코드나 설정 변경이 필요함을 안다.
- 자사 서버(게이트웨이가 발급한 audience 바인딩 토큰)와 서드파티 서버(공급사 자체 인가 서버, 브로커에 발급자별로 묶인 자격증명)를 구분하고 OAuth mix-up 공격을 설명할 수 있다.
- 심층 방어를 구축한다. 도구 인자 필터, 도구 결과 신뢰 태깅, 능력 게이팅, 감사 체인은 서로 다른 계층이며 각각이 중요한 이유를 설명한다.
- IPI를 명시적으로 설명하고 CaMeL이나 비슷한 능력 게이팅 패턴을 언급한다.
- 운영 비용을 계산하고, 지연과 가동 시간뿐 아니라 보안 신호(레드팀 통과율, 감사 무결성, 토큰 계약 테스트)가 포함된 SLO를 정의한다.
- 단순한 단일 벡터 색인 대안을 거부하고 세 가지 이유(접근 제어, 낡은 데이터, 출처)를 설명한다.

## 참고 문헌

- [Model Context Protocol specification, revision 2026-07-28](https://modelcontextprotocol.io/specification/2026-07-28/)
- [MCP Authorization (revision 2026-07-28)](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization)
- IETF, [RFC 8707: Resource Indicators for OAuth 2.0](https://www.rfc-editor.org/rfc/rfc8707.html)
- IETF, [OAuth 2.1 draft](https://datatracker.ietf.org/doc/html/draft-ietf-oauth-v2-1)
- MCP TypeScript SDK, [OAuth authorization-server mix-up advisory (GHSA-6qxp-vccf-f47h)](https://github.com/modelcontextprotocol/typescript-sdk/security/advisories/GHSA-6qxp-vccf-f47h)
- MCP Python SDK, [OAuth mix-up advisory, CVE-2026-115563 (GHSA-qx49-fqc8-xw99)](https://github.com/modelcontextprotocol/python-sdk/security/advisories/GHSA-qx49-fqc8-xw99)
- MCP TypeScript SDK, [shared server and transport advisory, CVE-2026-111770 (GHSA-jm63-cq47-j5jp)](https://github.com/advisories/GHSA-jm63-cq47-j5jp)
- MCP, [SEP-3398: Release Cycle Updates](https://github.com/modelcontextprotocol/modelcontextprotocol/blob/main/seps/3398-release-cycle-updates.md)
- [GitHub Advisory Database: reviewed MCP advisories](https://github.com/advisories?query=type%3Areviewed+mcp)
- Slack, [MCP server documentation](https://docs.slack.dev/ai/mcp-server)
- Adversa AI, [2026 MCP Security Roundup](https://adversa.ai/blog/mcp-security)
- Google DeepMind, [CaMeL: Defending against indirect prompt injection](https://arxiv.org/abs/2503.18813)
- Anthropic, [Agent safety best practices](https://docs.anthropic.com/en/docs/agents/safety)
- [NIST National Vulnerability Database](https://nvd.nist.gov/)
- [OWASP Top 10 for LLM Applications 2026](https://genai.owasp.org/top-10-for-llm-applications-2026/)
- [Splunk SOC 2 logging patterns](https://www.splunk.com/en_us/blog/learn/soc-2-compliance.html)
- [Open Policy Agent for gateway policy](https://www.openpolicyagent.org/docs/latest/)
- Embrace the Red, [IPI demonstration blog series](https://embracethered.com/blog/)
- [MCP reference servers](https://github.com/modelcontextprotocol/servers)

관련 챕터: [도구 사용과 MCP](../07-agentic-systems/03-tool-use-and-mcp.md), [보안과 접근](../12-security-and-access/01-llm-security.md), [멀티테넌트 RAG 격리](../12-security-and-access/02-access-control.md).
