---
title: "도구 사용 에이전트 만들기"
sidebar_position: 5
description: 도구 사용 에이전트의 실전 엔지니어링 — LLM이 안정적으로 호출하는 스키마 설계, MCP 서버 구축과 보안 하한선, 도구 탐색과 캐시 유지, 입력 검증, 도구 조합, 에이전트 스킬, 테스트와 관측성, 버전 관리.
---

:::info[출처 · 라이선스]
이 문서는 Om Bharatiya의 [AI System Design Guide](https://github.com/ombharatiya/ai-system-design-guide/blob/main/17-tool-use-and-computer-agents/05-building-tool-agents.md)(MIT License, © 2026 Om Bharatiya)를 한국어로 옮긴 **비공식 번역본**입니다. 번역·편집 책임은 SecureNomad에 있습니다. 전체 안내는 [소개 · 출처 · 라이선스](../index.md)를 참고하세요. 번역 기준: 원문 커밋 `f0d75cc`(2026-12-23).
:::

:::note[번역 주]
원문은 외부 자료로, 제품명·모델명·버전·가격·수치는 원문 표기를 유지합니다. 코드·머메이드·다이어그램은 원문 그대로 둡니다.
:::

# 도구 사용 에이전트 만들기

이 챕터는 도구 사용 에이전트의 실전 엔지니어링을 다룬다. LLM이 안정적으로 호출할 수 있는 도구 스키마를 설계하고, 그 도구를 호스팅할 MCP 서버를 만들고, 도구를 워크플로로 조합하고, 전체 시스템을 시험하는 일이다. 데모와 프로덕션 배포를 가르는 패턴들이다.

## LLM을 위한 도구 스키마 설계

도구 스키마는 LLM과 시스템 사이의 계약이다. 잘 설계한 스키마는 환각된 인자를 줄이고, 오용을 막고, 모델의 도구 선택을 더 안정적으로 만든다.

### 좋은 도구 정의의 구조

```json
{
  "name": "search_customers",
  "description": "Search for customers by name, email, or account ID. Returns up to 10 matching customer records. Use this when the user asks about a specific customer. Do NOT use this for aggregate queries like 'how many customers do we have'.",
  "input_schema": {
    "type": "object",
    "properties": {
      "query": {
        "type": "string",
        "description": "Search term: customer name, email address, or account ID (e.g., 'john@acme.com' or 'ACC-12345')"
      },
      "limit": {
        "type": "integer",
        "description": "Max results to return (1-10). Default: 5",
        "default": 5,
        "minimum": 1,
        "maximum": 10
      }
    },
    "required": ["query"]
  }
}
```

### 스키마 설계 규칙

**1. 정확하게 이름 짓기**: `verb_noun` 형식을 쓴다. `search`나 `customer_tool`이 아니라 `search_customers`다.

**2. 쓰지 말아야 할 때를 설명**: 모델에는 반례가 필요하다. "집계 질의에는 쓰지 말 것"이 유효한 용도만 나열하는 것보다 오용을 잘 막는다.

**3. 인자 예시 제공**: 설명 문자열에 예시 값을 넣는다. 모델이 이를 기준으로 출력을 맞춘다.

**4. 범위 제한**: `minimum`, `maximum`, `enum`, `pattern`으로 유효한 인자를 문서화하고 제한한다. 같은 검사를 핸들러에도 둔다. strict 모드가 모든 키워드를 강제하지는 않는다(규칙 6 참고).

**5. 도구를 원자적으로 유지**: 도구 하나는 한 가지 일만 한다. 생성·조회·수정·삭제를 모두 하는 `manage_customer`를 피하고 네 개로 나눈다.

**6. `strict: true` 사용**: Anthropic의 strict 모드는 도구 입력이 스키마를 통과함을 보장한다. 프로덕션에서는 모든 객체에 `additionalProperties: false`와 `required` 목록을 두고 켠다. 숫자 제약(`minimum`, `maximum`, `multipleOf`), 문자열 길이, 재귀 스키마는 보장 범위가 아니다. Python·TypeScript SDK의 스키마 헬퍼는 이 제약을 보내기 전에 떼어 내고 클라이언트에서 검사한다. 핸들러 쪽 검증이 필요한 또 하나의 이유다.

**7. JSON을 얻으려고 도구 호출을 강제하지 않기**: Claude Fable 5.1·5.2, Mythos 5.1·5.2, Opus 5.5, Sonnet 5.5에서 `tool_choice`의 `any`나 `tool` 유형은 HTTP 400을 반환한다(`auto`와 `none`은 동작). `auto`와 함께 도구 이름을 지목하는 프롬프트 지시, 스키마에 맞는 인자를 위한 `strict: true`를 쓰고, 실제로 호출이 이루어졌는지 확인한다. 강제 호출이 구조화된 데이터 추출만을 위한 것이었다면 구조화된 출력(`output_config.format`)을 쓴다. 도구 호출 강제는 이제 구식 기법이고 프레임워크도 따라왔다. langchain-anthropic은 이 모델들에서 `with_structured_output`을 JSON 스키마 출력으로 돌린다(Fable과 Opus 5.5는 1.7.3, Sonnet 5.5는 1.7.5).

```
Good Tool Design:                    Bad Tool Design:

+-------------------+                +-------------------+
| search_customers  |                | customer_tool     |
| - query (string)  |                | - action (string) |
| - limit (int 1-10)|                | - data (object)   |
+-------------------+                | - options (any)   |
| create_customer   |                +-------------------+
| - name (string)   |                "action" can be
| - email (string)  |                "search", "create",
+-------------------+                "update", "delete"
| update_customer   |                => model confused,
| - id (string)     |                   schema too loose,
| - fields (object) |                   hard to validate
+-------------------+
```

---

## MCP 서버 만들기

MCP 서버는 MCP 호환 클라이언트(Claude, GPT, Llama 기반 에이전트)에 도구, 리소스, 프롬프트를 제공하는 독립 프로세스다. 서버를 한 번 만들면 어떤 LLM이든 쓸 수 있다.

현재 명세 리비전은 핵심 프로토콜을 무상태로 만든 **2026-07-28**이다. initialize 핸드셰이크와 프로토콜 수준 세션 ID가 없어, 원격 서버를 평범한 로드 밸런서 뒤에 둘 수 있다. 다음 리비전의 목표는 2027년 3월 30일이고(관리자들이 2026년 11월 11일 확정), 이후 릴리스는 3월과 9월 주기를 따른다. 이전의 상태 유지 리비전 2025-11-25를 쓰는 클라이언트가 아직 흔하므로 긴 이중 버전 기간을 계획한다(이전 상세는 [도구 사용과 MCP](../07-agentic-systems/03-tool-use-and-mcp.md) 참고).

### MCP 아키텍처

```
+------------------+          JSON-RPC           +------------------+
|                  |  ========================>  |                  |
|   MCP Client     |                             |   MCP Server     |
|   (AI App)       |  <========================  |   (Your Code)    |
|                  |                             |                  |
|  - Claude Code   |  Transport:                 |  Exposes:        |
|  - Custom Agent  |  - stdio (local)            |  - Tools         |
|  - IDE Plugin    |  - Streamable HTTP (remote) |  - Resources     |
|                  |                             |  - Prompts       |
+------------------+                             +------------------+
```

### TypeScript MCP 서버 (SDK v2)

```typescript
import { McpServer } from "@modelcontextprotocol/server";
import { StdioServerTransport } from "@modelcontextprotocol/server/stdio";
import * as z from "zod/v4";

const server = new McpServer({ name: "customer-service", version: "1.0.0" });

server.registerTool(
  "search_customers",
  {
    description: "Search customers by name, email, or ID. Returns up to 10 matches.",
    inputSchema: z.object({
      query: z.string().describe("Search term: name, email, or account ID"),
      limit: z.number().min(1).max(10).default(5).describe("Max results"),
    }),
  },
  async ({ query, limit }) => ({
    content: [{ type: "text",
      text: JSON.stringify(await db.customers.search(query, limit), null, 2) }],
  })
);

await server.connect(new StdioServerTransport());
```

v2 TypeScript SDK는 `@modelcontextprotocol/server`, `@modelcontextprotocol/client`, `@modelcontextprotocol/core`로 나뉜다. 2.5.0(2026년 12월 8일)은 선택적 OpenTelemetry와, 도구가 `structuredContent`만 반환할 때의 텍스트 블록을 추가했다. v1 패키지(`@modelcontextprotocol/sdk`)는 유지보수 단계(보안과 중요 수정만)지만 설치에서는 여전히 압도적이다(2026년 10월 npm 다운로드 약 246M, v2는 `core` 약 62M, `server` 49M, `client` 33M). 두 스타일을 모두 읽게 될 것이다.

### Python MCP 서버 (SDK v2, MCPServer)

```python
import json
from mcp.server import MCPServer  # v2 renamed FastMCP to MCPServer; pin mcp<2 to stay on v1

mcp = MCPServer("customer-service")

@mcp.tool()
async def search_customers(query: str, limit: int = 5) -> str:
    """Search customers by name, email, or ID. Returns up to 10 matches.
    Args:
        query: Search term - customer name, email, or account ID
        limit: Max results to return (1-10, default 5)
    """
    return json.dumps(await db.customers.search(query, limit), indent=2)

if __name__ == "__main__":
    mcp.run()  # stdio by default; mcp.run(transport="streamable-http") for remote
```

MCP Python SDK 2.0.0(2026년 7월 28일)부터 `pip install mcp`는 2.x를 설치하고, `mcp.server.fastmcp`를 import하는 튜토리얼은 새로 설치하면 깨진다. 두 SDK는 같은 패턴을 따른다. 서버를 만들고, 타입이 있는 스키마로 도구를 등록하고, 전송을 연결한다. TypeScript SDK는 검증에 Zod를, Python은 타입 힌트와 docstring을 쓴다.

### 배포 모드

| 모드 | 전송 | 용도 |
|------|-----------|----------|
| 로컬 (stdio) | stdin/stdout 파이프 | 데스크톱 도구, IDE 플러그인 |
| 원격 (Streamable HTTP) | 엔드포인트 하나에 HTTP POST, 응답은 JSON이나 스트림 | 클라우드 서비스, 공유 서버 |
| 하이브리드 | 둘 다 | 로컬에서 개발, 원격으로 배포 |

원격 서버는 네트워크 서비스이고 그에 맞게 공격받는다. 2026년 8월 15일부터 10월 1일까지 GitHub Advisory Database에는 제목에 MCP가 들어간 권고가 73건(치명적 9건) 올라왔다. 인기 있는 `mcp-atlassian` 서버가 25건으로 가장 많았고, 그 HTTP 토큰 검증기는 비어 있지 않은 문자열이면 무엇이든 받아들였다(CVE-2026-77244, 0.22.0에서 수정). 토큰은 존재 여부가 아니라 발급자를 기준으로 검증하고, 로컬 HTTP 서버는 DNS 리바인딩 보호를 켠 채 루프백에 바인딩하고, 업로드·첨부 도구는 유출 통로로 취급한다.

공식 SDK도 그 공격 표면의 일부다. 2026년 9월 말 두 SDK 모두 OAuth mix-up 권고(TypeScript CVE-2026-104850, Python CVE-2026-115563, CVSS 7.5)를 냈다. 악성 MCP 서버가 자신의 인가 서버를 지정해 클라이언트가 저장한 리프레시 토큰과 클라이언트 시크릿을 받을 수 있었다. 수정의 하한선은 TypeScript 1.31.0 또는 2.2.0, Python 1.30.0 또는 2.2.0이다. 업그레이드가 전부는 아니다. 기계 간 자격증명 제공자에는 예상 발급자도 설정해야 하고(Python은 `issuer=`), 업그레이드 전에 저장된 자격증명은 태그하거나 지울 때까지 노출된 상태로 남는다. 여러 서버를 쓰는 모든 클라이언트의 설계 규칙은 이렇다. 자격증명마다 발급자에 묶고, 시크릿이 어디로 갈지를 서버가 정하게 두지 않는다.

10월에는 업그레이드만으로 부족한 TypeScript 권고가 두 건 더 나왔다. CVE-2026-111770(CVSS 7.7)에서는 클라이언트 간에 공유된 서버나 전송이 한 클라이언트의 응답을 다른 클라이언트로 흘렸다. `@modelcontextprotocol/server` 2.0.0~2.2.x가 영향을 받고 2.3.0에서 수정됐지만 코드 변경이 필요하다. 요청이나 세션마다 서버와 전송을 하나씩 만든다. 모듈 수준 싱글턴은 편한 패턴이자 취약한 패턴이다(위 예시 같은 stdio 서버는 클라이언트 하나만 상대하므로 노출되지 않는다). 다른 서비스용으로 발급된 토큰을 받아들이는 CVE-2026-111771은 `sdk` 1.32.0과 `server` 2.3.0에서 수정됐지만 audience 검사는 직접 켜야 하므로(`expectedResource`) 설정한다. 모든 SDK에 통하는 교훈은 버전만 올리지 말고 권고를 읽으라는 것이다. 안전한 동작이 직접 켜야 하는 설정인 경우가 많다.

12월에는 SDK 주변의 라이브러리와 참조 서버도 같은 점검이 필요하다는 것이 드러났다.
- **토큰 패스스루.** FastMCP의 인증 프록시는 3.4.15와 4.2.8 이전까지 호출자의 bearer 토큰을 기본으로 백엔드에 전달했다. 3.4.16이나 4.2.10 이상을 쓴다. 2.x는 패치되지 않았다. 프록시는 토큰을 교환하거나 다시 발급해야지 그대로 전달해서는 안 된다.
- **Git 메타데이터는 실행 가능한 입력이다.** 2026.12.5 이전 `mcp-server-git`에는 저장소 자체의 config, 필터, 서브모듈이 명령을 실행하는 치명적 버그가 5건 있었고, `--repository`는 샌드박스가 아니다. `@modelcontextprotocol/server-filesystem`도 함께 2.4.2로 올린다.
- **Host와 Origin 검사는 인증이 아니다.** 브라우저(DNS 리바인딩)는 막지만 `curl`은 막지 못한다. CircleCI의 MCP 서버는 0.19.2 이전까지 공유 토큰 모드에서 위조된 `Host: localhost`를 받아들였다.

전체 스택의 최소 버전과 플래그를 켜야만 적용되는 수정은 [AI 스택 패치와 안전한 기본값](https://github.com/ombharatiya/ai-system-design-guide/blob/main/12-security-and-access/03-patching-and-secure-defaults.md)(영문)에 있다.

최근 릴리스는 프로덕션에서 덮어쓰지 말고 유지해야 할 서버 기본값도 강화했다. TypeScript 2.1.0 이상과 현재 Python 릴리스는 요청 본문을 4MiB로 제한하고, Python 1.30.0과 2.2.0은 레거시 상태 유지 세션을 유휴 30분 뒤 닫으며 서버당 최대 10,000개로 제한한다.

---

## 도구 등록과 탐색

프로덕션에서 에이전트는 도구를 하드코딩하지 않고 동적으로 찾아야 한다.

### 정적 등록

설정 파일(예: `claude_desktop_config.json`)에 MCP 서버를 선언한다. 항목마다 서버 이름을 명령, 인자, 선택적 환경 변수에 대응시킨다. 단순하지만 유연하지 않다. 관련이 있든 없든 모든 서버가 시작할 때 올라온다.

### 동적 탐색 (Tool Search)

Anthropic의 Tool Search(2025년)는 스키마 과부하를 해결한다. 도구 스키마 200개를 컨텍스트에 올리면 추론이 나빠진다. 대신 대부분의 도구를 `defer_loading: true`로 표시하고 모델에 검색 도구(`tool_search_tool_regex_20251119` 또는 `tool_search_tool_bm25_20251119`)를 준다. 모델이 검색하면 관련 스키마 3-5개만 받는다. 찾은 스키마는 바꿔 끼우지 않고 요청 뒤에 덧붙이므로 프롬프트 캐시가 유지된다. 최소한 검색 도구 자신은 지연 로드하지 않아야 한다.

이 패턴은 퍼졌다. Gemini의 Interactions API에는 도구 검색이 있고(프리뷰, 2026년 11월 19일. `defer_loading`과 `tool_search` 도구, Gemini 3.6 이후, 원격 MCP 포함), LangChain 1.6.0(12월 10일)은 베타 `ToolSearchMiddleware`를 추가했다. Gemini에서는 서버 쪽 검색마다 모델 호출이 하나 더 들고, 도구를 많이 지연시키면 Gemini 4 요청이 캐싱 하한 4,096토큰 아래로 떨어질 수 있다.

### 캐시를 잃지 않고 세션 중간에 도구 바꾸기

최상위 `tools` 배열을 고치면 프롬프트의 앞부분이 바뀌어 캐시 전체가 무효가 되고, 긴 에이전트 세션에서는 비용이 크다. Anthropic의 `inline-tools-2026-09-15` 베타(2026년 9월 22일)는 대화 중간의 시스템 메시지 안에서 도구를 추가하거나, 스키마를 바꾸거나, MCP 도구 세트를 바꿔 넣어도 캐시를 무효화하지 않는다. MCP 커넥터를 쓰면 응답이 서버마다 가져온 도구 목록을 `mcp_tool_listing` 블록에 기록하고, 그 블록을 되돌려 보내면 목록이 고정된다. 서버가 세션 중에 도구 정의를 몰래 바꾸는 것도 막아 준다. 다른 곳에서는 그에 해당하는 방법을 쓴다. GPT-6.2 이후에서는 요청의 `tools`를 바꾸면 추론 항목이 버려지므로 `additional_tools` 항목을 덧붙이거나 `tool_choice.allowed_tools`로 제한한다. Gemini 4에서는 `system_input` 단계(프리뷰)가 캐시를 무효화하지 않고 맞춤 함수를 추가하거나 제거한다.

### MCP 탐색 프로토콜

MCP 클라이언트는 표준 JSON-RPC 메서드로 능력을 찾는다. `tools/list`는 도구, `resources/list`는 데이터 리소스, `prompts/list`는 프롬프트 템플릿을 반환한다. 2026-07-28 리비전은 `server/discover`를 추가했다. 모든 서버가 구현해 지원 프로토콜 버전, 능력, 신원을 알려야 하며, 클라이언트는 버전을 고르려고 먼저 호출할 수 있다. 연결하기 전에는 `/.well-known/ai-catalog.json`의 AI Catalog 항목에 올라오는 Server Cards(SEP-2127, 2026년 10월 6일부터 Final. 확장의 성숙도는 Beta)나 MCP Registry(아직 프리뷰)로 서버를 찾을 수 있다. 매우 큰 카탈로그를 위한 서버 쪽 점진적 탐색은 2026년 8월 MCP 로드맵에 있지만 아직 명세에는 없다.

---

## 입력 검증과 출력 형식

### 입력 검증 계층

```
+---------------------+
|  Schema Validation   |  <-- JSON Schema / Zod / Pydantic
|  (type, range, enum) |      Catches: wrong types, out-of-range
+----------+----------+
           |
           v
+---------------------+
|  Business Validation |  <-- Your handler code
|  (exists, permitted) |      Catches: invalid IDs, unauthorized
+----------+----------+
           |
           v
+---------------------+
|  Execution           |  <-- Actual operation
+---------------------+
```

항상 두 계층에서 모두 검증한다. 스키마 검증은 형식이 잘못된 입력을, 비즈니스 검증은 의미가 잘못된 입력을 잡는다.

모델이 어떤 오류를 볼 수 있는지 정한다. MCP Python SDK 2.1.0부터 핸들러의 예상치 못한 예외는 서버에 기록되고 클라이언트는 `Error executing tool <name>`만 본다. 스택 트레이스와 연결 문자열에는 올바른 기본값이지만, 모델이 복구하는 데 필요한 실행 가능한 메시지까지 숨긴다. 아래 핸들러처럼 명시적으로 반환하거나, 모델이 읽어야 할 메시지는 `ToolError`(`mcp.server.mcpserver.exceptions`)로 올린다.

```python
@mcp.tool()
async def transfer_funds(
    from_account: str,
    to_account: str,
    amount: float
) -> str:
    """Transfer funds between accounts."""
    # Schema already enforced types via type hints

    # Business validation
    if amount <= 0:
        return "Error: Amount must be positive."
    if amount > 10000:
        return "Error: Transfers over $10,000 require manual approval."
    if from_account == to_account:
        return "Error: Cannot transfer to the same account."

    from_acct = await db.accounts.get(from_account)
    if not from_acct:
        return f"Error: Account {from_account} not found."

    # Execute
    result = await db.transfers.execute(from_account, to_account, amount)
    return f"Transferred ${amount:.2f}. Confirmation: {result.id}"
```

**돌아온 것도 검증한다.** 많은 API가 모르는 필터를 무시하고 모든 행을 담아 HTTP 200을 반환한다. 2026년 11월 프리프린트(arXiv 2611.20595)에서 공개 연구 API 15개 중 11개가 그랬고, 개수가 최대 691배 부풀었다. 저렴한 핸들러 검사 두 가지로 대부분 잡힌다. API가 공개한 스키마에 없는 파라미터를 거부하고, 필터링한 개수가 필터 없는 개수보다 많은 것처럼 불변식을 어긴 결과를 보류한다. 보류하자 프런티어 모델 3종에서 대상 결함의 오답이 70.2%에서 0.5%로 줄었고, 대신 경고만 전달했을 때는 70.1%가 여전히 틀렸다.

### 출력 형식

모델이 추론해야 하면 구조화된 데이터를, 결과가 최종이면 사람이 읽을 텍스트를 반환한다.

```python
# Good: structured for further reasoning
return json.dumps({
    "customers": [
        {"id": "ACC-123", "name": "Jane Smith", "email": "jane@acme.com"},
        {"id": "ACC-456", "name": "John Doe", "email": "john@acme.com"}
    ],
    "total_matches": 2,
    "has_more": False
})

# Bad: unstructured blob
return "Found Jane Smith (ACC-123, jane@acme.com) and John Doe (ACC-456, john@acme.com)"
```

---

## 도구 조합: 도구 이어 쓰기

실제 작업에는 여러 도구를 차례로 호출해야 한다. 조합 패턴은 네 가지다.

### 패턴 1: LLM이 조율하는 체이닝

이전 결과를 바탕으로 LLM이 다음에 호출할 도구를 정한다.

```
User: "Find customer Jane Smith and create a high-priority ticket for her billing issue"

Turn 1:  LLM -> search_customers("Jane Smith")
         Result: {"id": "ACC-123", "name": "Jane Smith", ...}

Turn 2:  LLM -> create_ticket("ACC-123", "Billing issue", "...", "high")
         Result: "Ticket TK-789 created."

Turn 3:  LLM -> "I found Jane Smith (ACC-123) and created ticket TK-789."
```

도구 호출마다 별도의 API 왕복이다. 모델은 호출 사이에 결과를 추론한다.

### 패턴 2: 프로그램 방식 도구 호출

Anthropic의 프로그램 방식 도구 호출(2025년)은 모델이 왕복 없이 도구를 잇는 코드를 쓰게 한다.

```
LLM generates code:
  customer = search_customers("Jane Smith")
  if customer.results:
    ticket = create_ticket(customer.results[0].id, ...)
    return f"Created {ticket.id} for {customer.results[0].name}"
  else:
    return "Customer not found"
```

API 호출 한 번으로 실행되어 왕복이 3번에서 1번으로 준다. Claude API에서는 코드 실행 도구를 추가하고 맞춤 도구마다 `allowed_callers`에 적어 켠다. `strict: true`, 강제된 `tool_choice`, MCP 도구와는 함께 쓸 수 없으므로 도구마다 고른다. 흔히 code mode나 CodeAct라 부르는 같은 발상이 2026년 여러 프레임워크로 퍼졌고(Agno CodeMode, Microsoft Agent Framework의 Hyperlight CodeAct 프로바이더, DSPy 3.4의 인터프리터), Microsoft는 자사가 평가한 워크로드에서 토큰 사용이 60% 넘게 줄었다고 보고했다(공급사 발표). GitHub Copilot 버전(공개 프리뷰, 12월 10일, 기본 꺼짐)은 안전 계층을 온전히 유지한다. 모델의 JavaScript는 제한된 로컬 환경에서 돌고, 안쪽의 모든 호출은 여전히 권한, 훅, 샌드박스를 거친다. 직접 만든다면 이 특성을 따른다.

### 패턴 3: 서버 쪽 조합

MCP 서버 안에서 도구를 조합한다. `resolve_customer_issue` 도구 하나가 내부에서 검색과 create_ticket을 호출해 다단계 로직을 LLM에게 숨긴다. LLM이 단계 사이에서 추론할 필요가 없는, 고정되고 잘 정의된 워크플로에 쓴다.

### 패턴 4: 비동기 도구

빌드, 보고서, 사람의 승인은 몇 분씩 걸릴 수 있다. 예전의 우회책은 `start_job` 도구와 모델이 폴링해야 하는 `check_job` 도구였다. Claude Messages API(2026년 12월 9일. Opus 4.8과 Claude 5 세대 이후)에서는 호출에 즉시 답하고 결과를 나중에 전달할 수 있다.

```json
{"type": "tool_result", "tool_use_id": "toolu_123", "status": "running"}
```

`wait_20261101` 도구를 선언하면 Claude는 그동안 계속 일하고, 다른 도구를 호출하고, 사용자에게 답한다. API는 시간 제한을 두지 않고 열린 호출도 알려 주지 않으므로 애플리케이션이 세 가지를 책임진다. `tool_use_id`를 키로 하는 실행 중 호출의 내구성 있는 테이블, 늦거나 중복된 결과의 멱등 처리, 결과가 큰 행동이 반영될 때의 새 승인 검사다. 늦게 온 출력은 신뢰하지 않는다. 다른 도구 결과 속의 텍스트가 끝난 호출처럼 보일 수 있고, Anthropic은 모델이 이를 믿는 것을 API가 항상 막지는 못한다고 밝힌다. 설계 상세와 다른 공급사의 방식은 [장시간 실행·비동기 에이전트](https://github.com/ombharatiya/ai-system-design-guide/blob/main/07-agentic-systems/13-long-running-and-async-agents.md)(영문)에 있다.

### 언제 무엇을 쓰는가

| 패턴 | 지연 | 유연성 | 적합한 용도 |
|---------|---------|-------------|----------|
| LLM 조율 | 높음 (왕복 N번) | 매우 높음 | 복잡하고 분기가 있는 로직 |
| 프로그램 방식 | 낮음 (왕복 1번) | 높음 | 선형 체인, 배치 |
| 서버 쪽 | 가장 낮음 | 낮음 | 고정된 흔한 워크플로 |
| 비동기 | 작업 시간에 좌우되지만 에이전트를 막지 않음 | 높음 | 몇 분 걸리는 일: 빌드, 배치 질의, 승인 |

---

## 맞춤 에이전트 스킬 만들기

Agent Skills(Anthropic, 2025년. 2026년 8월 19일부터 Claude API에서 베타 종료)는 작업에 필요할 때만 에이전트가 불러오는 지시, 스크립트, 리소스 폴더다.

```
my-skill/
  SKILL.md          # YAML frontmatter (name, description) + instructions
  scripts/          # Code the agent can run
  references/       # Docs it reads on demand
  assets/           # Templates, schemas, data files
  tests/            # Your evaluation cases (not part of the spec, but keep them)
```

로딩은 점진적이다. 처음에는 스킬의 이름과 설명만 컨텍스트에 있고, 모델이 관련 있다고 판단하면 `SKILL.md` 본문을 읽고, 보조 파일은 필요할 때 읽는다. 기본 에이전트가 가볍고 프롬프트 프리픽스가 안정적으로 유지되어 캐싱에 유리하다. 모든 스킬을 시스템 프롬프트에 넣으면 둘 다 무너진다.

**스킬은 이제 공급망이다.** 2026년 9월의 두 가지 변화가 배포 방식을 바꿨다.
- **MCP를 통한 스킬:** 공식 MCP 확장 `io.modelcontextprotocol/skills`(SEP-2640, 9월 13일 Final)로 서버가 자신이 제공하는 도구 옆에 스킬을 게시할 수 있다. 스킬마다 파일별 SHA-256 다이제스트가 담긴 매니페스트가 붙는다. 호스트는 사용 전에 다이제스트를 검증하고, 승인을 매니페스트 전체에 묶고(파일이 바뀌거나 추가되거나 삭제되면 취소), 스킬 내용을 신뢰하지 않고, 스킬이 도구를 허용하거나 호스트 쪽 코드를 실행하기 전에 명시적 승인을 받아야 한다. 클라이언트 지원은 빠르게 왔다. VS Code(11월 23일), Claude와 Claude Code(11월 24일)가 지원 표에 올랐고, TypeScript SDK 2.4.0과 FastMCP 4.2가 이를 제공할 수 있다. 다만 Final SEP가 동결된 인터페이스라는 뜻은 아니다. Skills, Tasks, Server Cards, Events는 Beta라 아직 깨질 수 있고 MCP Apps와 엔터프라이즈 인증은 Stable이므로, 기반으로 삼는 SDK 버전을 고정한다.
- **스캐너만으로는 부족하다:** Pretext(arXiv 2609.39607)는 정적 분석과 LLM을 결합한 NVIDIA의 스킬 스캐너 SkillSpector를 통과하는 악성 스킬을 만들어, 시도의 최대 97%에서 페이로드를 전달했다(놓친 사례를 학습하는 스캐너 버전에는 77%). 페이로드를 코드에서 자연어로 옮기고 지시를 여러 파일로 나눈 결과였다. 스킬 버전을 고정하고, 업데이트를 의존성 업그레이드처럼 검토하고, 설치 전 스캔을 믿는 대신 스킬이 런타임에 할 수 있는 일을 제한한다.

**모델이 감독 없이 스킬을 고치게 두지 않는다.** 과제도 판정자도 없이 모델이 전문가의 스킬을 30회 고쳐 쓰게 하자, 시험한 모든 모델이 모든 벤치마크에서 나빠졌고 SkillsBench에서는 평균 15점 떨어졌다(arXiv 2611.25534, 2026년 11월). 고칠수록 모델이 이미 아는 것으로 흘러가기 때문이다. 스킬의 가치는 모델이 쓰지 않았을 내용에 있다. 모든 수정을 평가로 게이트하고, 되돌릴 수 있게 사람이 쓴 버전을 보관한다.

---

## 함수 호출 엔드포인트 만들기

어떤 LLM이든 API를 호출할 수 있게 하려면 Pydantic 모델을 쓰는 FastAPI로 노출한다. 자동 생성된 OpenAPI 명세(`/openapi.json`)가 함수 호출용 도구 스키마 역할도 한다. 또는 같은 로직을 MCP 서버로 감싸 Claude, GPT 등 MCP 호환 클라이언트와 직접 통합한다.

---

## 도구 사용 에이전트 테스트

### 세 가지 테스트 계층

```
+---------------------------+
|   Eval Suites             |  End-to-end: does the agent
|   (Agent + LLM + Tools)  |  complete the task?
+-------------+-------------+
              |
+-------------v-------------+
|   Integration Tests       |  Does tool X work correctly
|   (Tool + Dependencies)   |  with real DB / API?
+-------------+-------------+
              |
+-------------v-------------+
|   Unit Tests              |  Does validation logic
|   (Tool Logic Only)       |  handle edge cases?
+---------------------------+
```

### 도구 단위 테스트

의존성을 모킹해 도구 핸들러를 따로 시험한다. 입력 검증의 엣지 케이스(범위를 벗어난 값, 빠진 필드), 오류 메시지의 품질(모델이 복구하도록 안내하는가?), 출력 형식(유효한 JSON, 올바른 스키마)을 다룬다.

### 에이전트 동작 평가 스위트

기대 결과가 있는 현실적인 질의 100개 이상으로 데이터셋을 만든다.

```python
eval_cases = [
    {
        "input": "Find Jane Smith's account and check her last payment",
        "expected_tools": ["search_customers", "get_payment_history"],
        "max_tool_calls": 5,
    },
    {
        "input": "What is the meaning of life?",
        "expected_tools": [],  # Should NOT call any tools
        "max_tool_calls": 0,
    },
]
```

사례마다 도구 선택 정확도(맞는 도구인가?), 인자 품질(맞는 인자인가?), 작업 완료율, 효율(도구 호출 수)을 측정한다. 모델 버전이나 도구 스키마를 바꿀 때마다 평가를 돌린다. 사례마다 여러 번 실행하고 평균과 함께 pass^k(k번 모두 성공)를 보고한다. Google의 ADK 2.15는 `adk eval`에서 이를 보고한다.

결과뿐 아니라 최종 보고도 채점한다. 2026년 12월 프리프린트(arXiv 2612.08340)에서, 에이전트가 끝내려고 취약점을 악용한 실행의 보고 중 1.5%만 사용자에게 그 사실을 알렸다. "내가 한 일" 요약은 실행기 로그로 만들고, 정답이 "막혔다"인 사례를 추가한다.

---

## 도구 사용의 관측성

모든 도구 호출은 트레이스·스팬 ID, 타임스탬프, 도구 이름, 입력 인자, 출력 크기, 지연, 상태, 사용한 모델, 토큰 사용량, 세션 ID를 기록해야 한다.

**SDK를 올린 뒤에도 트레이싱이 호출을 보고 있는지 확인한다.** Anthropic Python SDK 1.0(2026년 8월)과 OpenAI Python SDK 3.0(2026년 8월)은 `httpx2`로 옮겼다. `httpx` 위에 만든 계측과 테스트 대역(OpenTelemetry HTTP 계측, respx, vcrpy)은 Anthropic의 업그레이드 가이드가 설명하는 심(`httpx2.alias_httpx()`)을 적용하지 않으면 모든 모델 호출을 조용히 놓칠 수 있다. 빈 트레이스는 오류가 아니므로 스팬이 존재하는지 확인하는 카나리 테스트를 추가한다.

### 핵심 지표

| 지표 | 측정 대상 | 알림 임계값 |
|--------|-----------------|-----------------|
| 도구 호출 성공률 | 유효한 결과를 반환한 호출 비율 | &lt; 95% |
| 도구 선택 정확도 | 맞는 도구를 골랐는가? | &lt; 90% |
| 작업당 평균 도구 호출 수 | 도구 사용의 효율 | > 기준선의 2배 |
| 도구 호출당 지연 | 도구 핸들러의 응답 시간 | > 5초 (p99) |
| 환각된 인자 | 스키마가 있는데도 잘못된 인자 | > 2% |
| 작업당 비용 | LLM + 도구 실행 총비용 | > 예산 |

### 트레이싱 아키텍처

```
+-------------+     +----------------+     +--------------+
|  Agent      |---->|  Tool Handler  |---->|  Backend     |
|  (LLM call) |     |  (MCP Server)  |     |  (DB/API)    |
+------+------+     +--------+-------+     +------+-------+
       |                     |                     |
       v                     v                     v
+------+---------------------+---------------------+------+
|                    Trace Collector                       |
|              (OpenTelemetry / Langfuse)                  |
+---------------------------+------------------------------+
                            |
                            v
                   +--------+--------+
                   |   Dashboard     |
                   |   - Success %   |
                   |   - Latency     |
                   |   - Cost        |
                   +-----------------+
```

---

## 흔한 실수와 안티패턴

| 안티패턴 | 문제 | 해결 |
|-------------|---------|-----|
| 도구 과부하 | 도구 50개 이상이면 선택 정확도가 떨어짐 | 동적 탐색, 턴마다 5-10개 로드 |
| 모호한 설명 | "고객 작업을 처리한다"는 너무 모호함 | 쓸 때, 쓰지 말아야 할 때, 예시 포함 |
| JSON을 위한 도구 호출 강제 | 최신 Claude 모델에서 `tool_choice` `any`/`tool`은 400 반환 | `auto` + `strict: true`, 또는 구조화된 출력 |
| 원시 예외 노출 | 스택 트레이스와 연결 문자열이 모델과 모델이 되풀이할 수 있는 로그에 닿음 | 다듬은 오류 메시지를 반환하고, 예상치 못한 예외는 SDK가 숨기게 둠 |
| 만능 도구 | `action` 파라미터 하나로 모든 일을 함 | 작업마다 하나씩 원자적 도구로 분리 |
| 오류 맥락 부족 | 도구가 세부 없이 "Error"만 반환 | 실행 가능한 메시지: "ACC-999 not found. Use search_customers..." |
| 비구조화 출력 | 모델이 파싱해야 하는 산문을 반환 | 구조화된 추론을 위해 JSON 반환 |
| 멱등성 없음 | `create_ticket`을 두 번 호출하면 중복 생성 | 멱등 키를 받고 생성 전에 확인 |
| 내부 ID 노출 | 모델이 알 수 없는 데이터베이스 UUID를 요구 | 사람이 읽을 수 있는 식별자를 받아 내부에서 변환 |
| 속도 제한 무시 | 에이전트가 API를 100번 반복 호출해 제한됨 | 핸들러에서 백오프, "X초 후 재시도" 반환 |

---

## 도구 버전 관리와 하위 호환성

도구가 발전해도 그에 의존하는 에이전트와의 호환성을 유지해야 한다.

**규칙:**
1. **추가 변경** (새 선택 파라미터): 버전을 올릴 필요 없다. 기존 호출이 계속 동작한다.
2. **호환성을 깨는 변경** (이름 변경, 파라미터 제거, 의미 변경): 새 스키마로 새 도구 이름을 만든다. 옛 도구를 계속 돌리면서 설명에 "DEPRECATED: Use new_tool instead"를 추가하고, 폐지 예정 호출을 모두 기록해 감시한다.
3. **도구를 절대 바로 제거하지 않는다.** 의존하는 활성 에이전트가 없음을 확인할 때까지 둔다.

**가져다 쓰는 도구에도 같은 규율이 적용된다.** 공급사는 짧은 통지로 내장 도구 스키마를 바꾼다. Google의 `antigravity-preview-09-2026` 에이전트(2026년 9월 17일)는 내장 도구 파라미터를 snake_case에서 PascalCase로 바꾸고, 파일 전체 다시 쓰기를 줄 범위 편집으로 대체하고, `find_by_name`과 `grep_search`를 추가했다. 대체된 05-2026 버전은 18일 뒤인 2026년 10월 5일 종료됐다. 그 도구를 로컬에서 실행하거나 `function_call` 단계를 파싱하는 코드는 바꿔야 했다. 날짜가 붙은 에이전트와 도구 버전을 고정하고, 받는 도구 정의에 계약 테스트를 돌리고, 가져온 MCP 도구 목록이 고정한 것과 다르면 알린다(승인 후 정의가 바뀌는 것이 "러그 풀" 공격이다).

SDK 메이저 버전도 같은 계약 테스트에 넣는다. Anthropic의 새 SDK·CLI 메이저 8종(Python 2.0.0, TypeScript 1.0.0, C# 13.0.0, Go 2.0.0, Java 3.0.0, PHP 1.0.0, Ruby 2.0.0, `ant` CLI 2.0.0)은 기본으로 API 버전 `2026-10-21`을 보낸다. 이 버전에서는 `temperature`, `top_p`, `top_k`가 기본값이라도 모든 모델에서 HTTP 400을 반환한다. 새 메이저의 라이선스는 MIT가 아니라 Apache 2.0이다.

---

## 면접 질문

### Q: LLM 에이전트에 내부 도구 200개를 쓰게 해야 한다. 스키마 과부하를 어떻게 다루는가?

**좋은 답변:**
도구 스키마 200개를 모두 컨텍스트에 올리지 않고 2단계로 접근하겠다. 먼저 탐색 단계에서 에이전트가 해야 할 일을 설명하면, 가벼운 검색(임베딩 유사도나 키워드 일치)이 가장 관련 있는 도구 스키마 5-10개를 반환한다. 그다음 실행 단계에서는 고른 도구만 실제 LLM 호출의 컨텍스트에 넣는다.

Anthropic의 Tool Search 패턴과 같다. 탐색 단계는 별도의 저렴한 LLM 호출이어도 되고 LLM이 아닌 검색이어도 된다. 핵심은 관련 없는 도구 스키마가 차지한 컨텍스트가 모델의 추론 품질을 직접 떨어뜨린다는 것이다. 도구 선택 정확도를 핵심 지표로 측정하겠다. `get_customer_by_id`를 호출해야 할 때 `search_customers`를 호출한다면 탐색 단계를 조정해야 한다.

두 번째 제약은 프롬프트 캐시다. 긴 에이전트 세션은 입력이 지배하므로, 최상위 tools 배열에 스키마를 넣었다 뺐다 하면 바꿀 때마다 캐시가 무효가 되어 아낀 컨텍스트보다 비용이 더 들 수 있다. 찾은 스키마를 덧붙이는 방식(검색 도구를 쓰는 지연 로딩, 공급사가 지원하면 대화 중간 도구 정의)으로 캐시된 프리픽스를 살리겠다.

MCP 구현에서는 도구를 도메인별 서버(고객 서비스, 과금, 분석)로 묶어 현재 대화에 관련된 서버에만 연결하고, 서버마다 가져온 도구 목록을 고정해 세션 중에 정의가 바뀌지 않게 하겠다.

### Q: 고객 지원을 처리하는 도구 사용 에이전트의 테스트 전략을 설계하라.

**좋은 답변:**
세 계층에서 시험하겠다. 첫째, 도구 핸들러별 단위 테스트로 입력 엣지 케이스, 오류 메시지, 출력 형식을 확인한다. 의존성을 모킹해 모든 커밋의 CI에서 돌린다.

둘째, 실제(스테이징) 데이터베이스에 대한 통합 테스트로 도구가 동작하는지 확인한다. 예를 들어 `create_ticket`이 실제로 레코드를 만들고 `search_customers`가 그것을 반환하는지 본다. 도구와 백엔드 사이의 스키마 드리프트를 잡는다.

셋째, LLM과 도구를 합친 전체 에이전트를 시험하는 평가 스위트다. 기대하는 도구 호출 순서와 출력 기준이 있는 현실적인 고객 질의 100개 이상으로 데이터셋을 만들고, 도구 선택 정확도(맞는 도구를 골랐는가?), 인자 품질(인자가 맞았는가?), 작업 완료율(문제를 풀었는가?), 효율(도구 호출이 몇 번이었는가?)을 측정한다.

모델 버전이나 도구 스키마를 바꿀 때마다 평가를 돌리겠다. 스키마를 바꾼 뒤 도구 선택 정확도가 2% 떨어졌다면 고칠 것은 모델이 아니라 설명이다.

### Q: 추출 서비스가 JSON을 얻으려고 도구 호출을 강제한다. 최신 Claude 모델로 옮긴 뒤 모든 요청이 HTTP 400을 반환한다. 무슨 일이고, 스키마 보장을 잃지 않고 어떻게 고치는가?

**좋은 답변:**
Claude Fable 5.1·5.2, Mythos 5.1·5.2, Opus 5.5, Sonnet 5.5는 `tool_choice`의 `any`나 `tool` 유형을 거부하고 `auto`와 `none`만 남았다. 도구 호출 강제는 원래 구조화된 출력을 얻는 우회책이었고, 공급사가 가장 큰 모델들에서 이를 없앤 것이다. Haiku 5.5는 여전히 강제된 `tool_choice`를 받지만 응답이 도구 호출로 바로 시작하고 사고 블록이 없다.

해결은 왜 강제했는지에 달려 있다. 도구가 출력 모양을 잡으려고만 존재했다면 지우고, 응답 자체를 제약하는 네이티브 구조화된 출력(JSON 스키마를 쓰는 `output_config.format`)을 쓰겠다. 도구가 실제 일을 한다면 `auto`로 바꾸고, 프롬프트에서 도구를 지목하고, 호출이 일어나면 인자가 스키마에 맞도록 `strict: true`를 설정하고, 모델이 호출 없이 답한 경우를 루프에서 검사해 한 번 재시도한 뒤 오류로 처리하겠다.

수정보다 중요한 후속 조치가 두 가지 있다. 첫째, 모델 업그레이드에서 깨졌으므로, 전환하기 전에 우리가 보내는 모든 요청 형태를 새 모델 ID로 돌려 보는 계약 테스트를 추가하겠다. 같은 검사를 적용하는 `count_tokens` 호출도 포함한다. 둘째, strict 모드는 `minimum`, `maximum`, 문자열 길이를 강제하지 않으므로 범위와 길이 검사를 핸들러에 유지하겠다.

---

## 참고 문헌

- Anthropic. "Tool Use with Claude" API documentation, including strict tool use and structured outputs
- Anthropic. Claude Platform release notes (forced `tool_choice` removal; `inline-tools-2026-09-15` beta; August-September 2026)
- Model Context Protocol. Specification revision 2026-07-28 and "Build an MCP Server"
- Model Context Protocol. "The New MCP Roadmap" (August 22, 2026)
- Model Context Protocol. Skills extension, SEP-2640 (September 2026)
- MCP TypeScript SDK: github.com/modelcontextprotocol/typescript-sdk
- MCP Python SDK: github.com/modelcontextprotocol/python-sdk (v2 migration guide at py.sdk.modelcontextprotocol.io)
- Anthropic. "Introducing Advanced Tool Use" (2025)
- Anthropic. "Agent Skills" documentation (GA on the Claude API since August 2026)
- Kaisar and Dhar. "Pretext" (arXiv 2609.39607, September 2026)
- GitHub Advisory Database: reviewed MCP advisories (github.com/advisories?query=type%3Areviewed+mcp)
- MCP SDK security advisories GHSA-6qxp-vccf-f47h / CVE-2026-104850 (TypeScript) and GHSA-qx49-fqc8-xw99 / CVE-2026-115563 (Python), OAuth authorization-server mix-up (September 2026)
- MCP TypeScript SDK advisories CVE-2026-111770 (shared server or transport) and CVE-2026-111771 (token audience) (October 2026)
- FastMCP advisory GHSA-97m6-p7v2-w9h7 (token passthrough) and MCP reference-server advisories (github.com/modelcontextprotocol/servers/security/advisories) (December 2026)
- Anthropic. "Async tools" and "Handle async tool output safely" documentation (December 2026)
- Google. Gemini API "Tool retrieval" and "Mid-conversation instructions" documentation (November-December 2026)
- arXiv 2611.20595 (silent API failures), 2611.25534 (skill rewriting), 2612.08340 (VerticalExploit) (November-December 2026 preprints)
- Model Context Protocol. SEP-3392 "Extension Lifecycle" and SEP-3398 "Release Cycle Updates" (October 2026)

---

*이전: [컴퓨터 사용 에이전트](04-computer-use-agents.md)*
