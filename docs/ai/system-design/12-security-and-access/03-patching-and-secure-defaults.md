---
title: "AI 스택 패치와 안전한 기본값"
sidebar_position: 3
description: AI 스택을 무엇부터 어떻게 패치하는가 — 악용·노출·피해 범위 순의 우선순위, 2026년 12월 최소 버전, 켜야만 듣는 수정, orjson 전이 의존성 사례, 문서 파서와 모델 파일, 에이전트 이그레스 지도, 양자내성 준비, 런북과 SLA.
---

:::info[출처 · 라이선스]
이 문서는 Om Bharatiya의 [AI System Design Guide](https://github.com/ombharatiya/ai-system-design-guide/blob/main/12-security-and-access/03-patching-and-secure-defaults.md)(MIT License, © 2026 Om Bharatiya)를 한국어로 옮긴 **비공식 번역본**입니다. 번역·편집 책임은 SecureNomad에 있습니다. 전체 안내는 [소개 · 출처 · 라이선스](../index.md)를 참고하세요. 번역 기준: 원문 커밋 `f0d75cc`(2026-12-23).
:::

:::note[번역 주]
원문은 외부 자료로, 제품명·모델명·버전·가격·수치는 원문 표기를 유지합니다. 코드·머메이드·다이어그램은 원문 그대로 둡니다.
:::

# AI 스택 패치와 안전한 기본값

대부분의 팀은 자신이 돌리는 모델의 이름은 말할 수 있어도 추론 서버가 불러오는 JSON 파서의 이름은 말하지 못한다. 2026년 말 그 간극의 값이 비싸졌다. 엔진의 최신 릴리스가 여전히 취약할 수 있었고, 공식 수정이 플래그를 켜기 전까지 아무 일도 하지 않을 수 있었고, 더 안전한 기본값이 모니터링을 무너뜨릴 수 있었다. 이 챕터는 패치 순서, 최소 버전, 직접 켜야 하는 수정, 전이 의존성, 양자내성 준비를 다룬다. 버그 자체는 [LLM 보안](01-llm-security.md)에 있다.

## AI 스택의 패치가 다른 이유

AI 스택은 신뢰된 호출자를 위해 작성된, 빠르게 움직이는 서버들 위에 얹은 얇은 자체 코드다. 그래서 일이 네 가지로 달라진다.

- **양.** vLLM은 2026년 11월 7일부터 12월 11일까지 권고 54건을 냈다. 그중 37건의 첫 수정 버전이 0.35.0이고 대부분 서비스 거부다.
- **최신이 수정본은 아니다.** SGLang 1.0.0(12월 4일)은 10월의 치명적 버그 두 개가 소스에 남은 채 출시됐고 릴리스 노트는 둘 다 언급하지 않는다. 때로는 최소 기준이 버전이 아니라 설정이다.
- **컨트롤 플레인이 모든 것을 쥐고 있다.** 게이트웨이, GPU 관리자, 가드레일 콘솔은 공급사 키를 보관하고 흔히 코드를 실행할 수 있다. 엔진의 CVSS 점수가 더 높아도 이들이 먼저다.
- **업그레이드가 동작을 바꾼다.** vLLM 0.34.0은 기본 블록 크기를 16에서 64토큰으로 옮기고 KV 캐시 메모리 산정 방식을 바꿨다. 그래서 보안 업그레이드에도 부하 테스트가 필요하다.

"CVSS 기준 치명적은 7일, 높음은 30일"은 네 가지 모두에서 실패한다. 시간도 줄었다. 2026년 9월 한 모델은 조용히 수정된 라이브러리 버그를 약 세 시간 만에 작동하는 익스플로잇으로 바꿨다([에이전트 보안과 샌드박싱](../07-agentic-systems/09-agentic-security-and-sandboxing.md)). 시계를 두 개 돌린다. **차단**은 시간 단위, **업그레이드**는 일 단위다.

---

## 패치 순서: 악용, 노출, 피해 범위

세 질문을 이 순서로 묻는다. CVSS는 동률을 가를 때만 쓴다.

1. **악용되고 있는가?** CISA의 알려진 악용 취약점(KEV) 목록이 가장 저렴하고 강한 신호다. 악용 사실을 증명하지만 규모는 말해 주지 않는다.
2. **누가 닿을 수 있는가?** 인터넷, 키를 가진 누구나, 아무 파드, 운영자만 중 무엇인가. 다이어그램에서 읽지 말고 시험한다.
3. **무엇을 쥐고 있는가?** 공급사 키, 다른 테넌트의 데이터, GPU 호스트의 코드 실행, 아니면 자신의 가동 시간뿐인가.

```mermaid
flowchart TD
    A[Advisory or upstream fix] --> B{Do we run it,<br/>directly or bundled?}
    B -->|No| Z[Record and close]
    B -->|Yes| C{Known exploited<br/>and reachable?}
    C -->|Yes| P0[P0: contain now,<br/>patch, rotate secrets]
    C -->|No| D{Can an untrusted or<br/>low-privilege caller reach it?}
    D -->|No, tested| P3[P3: next scheduled rebuild]
    D -->|Yes| E{Code, secrets or<br/>cross-tenant data?}
    E -->|Yes| P1[P1: contain within<br/>12 to 24 hours]
    E -->|Availability only| P2[P2: cap inputs,<br/>then upgrade]
    P0 --> F{Is the release enough?}
    P1 --> F
    P2 --> F
    F -->|Yes| I[Canary, then roll]
    F -->|Needs a setting| G[Set it, test the control]
    F -->|No fixed release| H[Isolate, log an exception<br/>with an expiry date]
```

CISA가 2026년 9월부터 12월까지 추가한 AI 스택 항목 일부는 다음과 같다(12월 15일 공개 피드).

| 등재 | 제품 | 버그 | 업그레이드 외에 할 일 |
|---|---|---|---|
| 9월 2일 | LiteLLM, CVE-2026-59822 | MCP 엔드포인트가 모든 bearer 토큰을 받아들임 | 프록시를 거친 MCP 호출을 검토한다 |
| 11월 9일 | GPUStack, CVE-2026-102895 (9.8) | 루프백처럼 보이는 요청이 관리자가 됨. 같은 호스트의 리버스 프록시나 위조한 `X-GPUStack-Real-IP` 헤더로 가능 | 차단하려면 `force_auth_localhost=true`를 설정하고 엣지에서 그 헤더를 제거한다. 첫 수정본 2.2.0이 아니라 다른 치명적 버그까지 막은 2.3.1을 쓴다. 공격자가 만든 API 키를 찾는다 |
| 11월 18일 | LiteLLM, CVE-2026-40217 (CVE 기록의 CVSS v3.1로 8.8, 공급사 권고의 CVSS v4로 5.9) | `POST /guardrails/test_custom_code`의 샌드박스 탈출. 기본적으로 프록시 관리자 자격증명 필요 | 경로를 막고 관리자 목록을 줄인다 |
| 11월 23일 | MONAI Label, CVE-2026-133968 | 코드 실행으로 이어질 수 있는 비인증 경로 탐색 | 주석 서버를 공유 네트워크에서 뗀다 |
| 12월 4일 | Azure API Management Classic, CVE-2026-139934 | 시크릿 관리를 포함한 비인증 관리 작업 | CISA는 자격증명과 시크릿 교체도 요구한다 |
| 12월 9일 | F5 AI Guardrails와 AI Red Team, CVE-2026-144435 | 서버 측 요청 위조(SSRF). 높은 수준의 관리자 접근과 기본이 아닌 설정 필요 | `CAI_MODERATOR_ALLOW_WORKFLOW_PRIVATE_URL`을 끈다 |

전체 목록은 아니다. 같은 피드에는 FastAPI의 바탕이 되는 웹 프레임워크 Starlette(CVE-2026-48710, 9월 2일)와 여전히 유효한 이전 항목들이 있다. MLflow(CVE-2026-64849, 3.15.0에서 수정), Ray(CVE-2025-62593, 2.52.0에서 수정), Langflow 버그 여러 건, n8n, Marimo, 이전 LiteLLM 버그 두 건(CVE-2026-42208과 CVE-2026-42271)이다. 돌리는 제품을 모두 검색한다.

공급사는 악용된 이 버그 중 하나를 Moderate로만 평가한다. CVSS로 순서를 정하지 않는 이유다. 이 챕터의 vLLM, SGLang, Milvus, FastMCP 버그는 하나도 등재되지 않았다. 그래서 12월의 순서는 이랬다. 악용된 컨트롤 플레인, 다음으로 신뢰할 수 없는 호출자에게 코드·시크릿·다른 테넌트의 데이터를 주는 버그, 그다음 엔진 서비스 거부다.

KEV에는 사각지대가 있다. CVE ID를 등재하는데, 일부 AI 권고는 CVE를 받지 못한다. 12월의 높은 등급 FastMCP 토큰 버그 두 건에는 GitHub ID만 있다. 두 소스를 모두 분류 작업에 넣는다. KEV에 없으면 긴급도가 낮아질 뿐 티켓이 닫히지는 않는다.

---

## 2026년 12월 16일 기준 최소 버전

최소 버전은 신뢰할 수 없는 입력이 도착할 수 있는 곳에서 받아들일 가장 오래된 버전이다. 세 번째 열은 버전 스캐너가 놓치는 것이다. 숫자는 몇 주면 낡지만 방법은 그렇지 않다.

| 컴포넌트 | 최소 버전 | 중요한 조건 |
|---|---|---|
| LiteLLM | 1.113.5 | LTS 1.108.31은 SSO나 JWT 이메일 로그인이 없을 때만. CVE-2026-93355 수정이 빠져 있다 |
| GPUStack, llm-d | 2.3.1, 1.1.0 | 루프백은 신원이 아니다. llm-d의 Batch Gateway에는 자체 인증이 없었다(9.1) |
| vLLM | 0.35.0 | 여전히 `orjson`을 설치한다 |
| SGLang | 1.0.0, **완전히 수정된 릴리스 없음** | CVE-2026-111391과 CVE-2026-93034가 열려 있다. 설정은 아래 참고 |
| NVIDIA Dynamo | 없음 | 1.7.1은 vLLM 0.33.0과 SGLang 0.5.23을 묶는데 둘 다 최소 버전 미만이다 |
| TensorRT-LLM, Ollama | 1.3.0, 0.35.0 | Ollama의 `/api/pull`을 절대 노출하지 않는다 |
| Triton | 26.05 | 26.04까지의 모든 릴리스에 비인증 원격 서비스 거부 버그 두 건 |
| NVIDIA 데이터센터 드라이버 | 580.196.11, 595.112.13 또는 620.70.10 | "580 이상"은 CUDA 13의 조건이지 보안의 조건이 아니다. GPU를 공유하는 컨테이너 호스트가 노출된 경우다 |
| Ray | 2.57.0, 가능하면 2.61.0 | 2.61.0은 토큰 인증을 켠다. **단 KubeRay 1.8.0 이상에서는 `authOptions`를 설정하지 않으면 꺼진다** |
| Milvus | 3.0.7, 2.6 계열은 2.6.28 | **설정도 필요** |
| Qdrant, pgvector | 1.20.4, 0.8.7 | pgvector 1.0.0은 보안 수정을 명시하지 않고 Postgres 13과 14를 버린다. 패치가 아니라 마이그레이션이다 |
| MLflow | 3.18.0 | **설정도 필요** |
| Phoenix, Docling | 23.0.0, 2.154.0 | Docling은 샌드박스에도 넣는다 |
| MCP SDK | Python 1.30.0 또는 2.2.0. TypeScript v2는 `server` 2.3.0, `client` 2.3.0, `express` 2.0.2, v1은 `sdk` 1.32.0 | **설정도 필요** |
| FastMCP | 3.4.16 또는 4.2.10 | 2.x는 토큰 전달 수정을 받지 못했다 |
| MCP 참조 서버 | `mcp-server-git` 2026.12.5, `server-filesystem` 2.4.2, `mcp-server-fetch` 2026.12.11 | `--repository`는 샌드박스가 아니다 |
| Pydantic AI, CrewAI | 2.80.0 또는 1.107.12, harness 0.80.0. CrewAI 1.15.44 | 에이전트 프레임워크에도 엔진과 같은 SLA를 적용한다 |
| `agent-framework` (PyPI) | 1.27.0 | 1.26.1과 1.26.2는 악성이었다. 캐시와 미러를 비운다 |
| Docker Sandboxes | 0.55.0 | 이전 버전은 키트 업데이트 뒤 실제 API 키를 새 호스트로 보낼 수 있었다 |
| Claude Code | 2.1.345(`stable`) 또는 2.1.348(`latest`) | 2.1.346과 2.1.347은 건너뛴다 |
| OpenCode, goose, OpenClaw | 2.2.6, 1.61.1, 2026.11.4 또는 연장 안정판 2026.10.33 | 업그레이드 전에 가져온 goose 세션을 삭제한다 |

숫자와 함께 지원 라인도 확인한다. LiteLLM의 LTS 시범 운영(2026년 12월 31일까지)에서는 1.108 라인, 현재 안정판, 현재 릴리스 후보만 업데이트를 받으므로 다른 마이너에 머물면 막다른 길이다.

---

## 스위치를 켜야 하는 수정

이 업그레이드들은 기본 상태에서 아무 일도 하지 않거나 절반만 한다. 스캐너는 초록색이 되고 구멍은 열려 있다.

| 컴포넌트 | 함께 설정할 것 | 건너뛰면 |
|---|---|---|
| Milvus (GHSA-v48h-wg8v-4qxq, 9.8) | `common.security.adminAuthEnabled`(3.0.3 이상) 또는 `common.security.managementMetricsOnly`(2.6.25 이상). 둘 다 기본값이 `false`. 포트 9091을 막는다 | MixCoord나 단독 구성의 9091에 닿는 누구나 인증을 끄고 최고 관리자를 바꿀 수 있다 |
| SGLang 1.0.0 | 관리 경로를 쓰려면 `--admin-api-key`, 다중 노드 호스트에서는 `SGLANG_ZMQ_ALLOWED_PEERS`, `DUMPER_SERVER_PORT`는 설정하지 않은 채 유지 | 피어 목록이 비어 있으면 데이터를 unpickle하는 디코더에 모든 피어가 들어온다. dumper 서버는 받은 필터에 `eval`을 실행한다 |
| MLflow 3.18.0 | 신뢰할 수 없는 모델을 불러오는 모든 프로세스에 `MLFLOW_ALLOW_MODEL_CODE_EXECUTION=false`. pickle 전용 스위치는 이를 다루지 않는다 | 악성 모델을 열면 그 코드가 실행된다 |
| KubeRay의 Ray 2.61.0 | RayCluster 스펙에 `authOptions: {mode: token}`(KubeRay 1.7.0 이상). Ray 2.61.0 미만이면 업그레이드하거나 대시보드와 작업 API를 사설 네트워크에 둔다 | KubeRay 1.8.0 이상은 `RAY_AUTH_MODE=disabled`를 설정하므로, 코드 실행이 목적인 작업 API가 여전히 토큰 없이 답한다. 1.7.x 이하에서는 헤드가 시작되지 않는다 |
| MCP Python SDK | 기계 간 인증 공급자에 `issuer=` | 서버가 클라이언트 자격증명이 갈 곳을 고를 수 있다 |
| MCP TypeScript SDK | 서버: `expectedResource`**와** `verifyAccessToken()`에서 토큰 audience를 `AuthInfo.resource`로 반환(앞의 것만 하면 모든 요청이 401), `maxToolInputElements`, 더 낮은 `maxRequestBodySize`. 클라이언트: 내장 기계 간 인증 공급자에 `expectedIssuer`, 업그레이드 전에 저장한 자격증명에 `issuer` 추가 또는 삭제. 별도로 v2에서는 요청이나 세션마다 서버를 하나씩 만들지 않으면 업그레이드 뒤 요청이 실패한다 | 다른 서비스용으로 발급된 토큰이 받아들여지고, 지나치게 큰 입력이 막히지 않고, 서버가 클라이언트 자격증명이 갈 곳을 고를 수 있다 |
| SSO나 JWT를 쓰는 LiteLLM LTS | 관리자가 지정하고 검증한 이메일만 쓰거나 `user_email_jwt_field`를 제거 | 자기 이메일을 고칠 수 있는 사용자가 다른 사람으로 로그인할 수 있다 |

사람들이 놓치는 것은 Milvus다.

```yaml
# Milvus 3.0.3 or later. On 2.6.25 or later, set managementMetricsOnly: true
# on every process instead, then restart.
common:
  security:
    adminAuthEnabled: true
```

`adminAuthEnabled`를 켜면 관리 경로에 root 자격증명이 필요하고 스크립트는 `X-Milvus-Admin-Request: true`도 보내야 한다. `managementMetricsOnly`를 켜면 그 포트에서 관리 작업, 프로파일링, 콘솔, 구형 `/api/v1/health` 경로가 응답하지 않으므로 그 확인들을 먼저 옮긴다. 지표와 표준 프로브는 두 모드 모두에서 되므로, 모니터링과 헬스 체크를 뺀 모든 것에 9091을 막는다.

그다음 VPN에 연결된 노트북이 아니라 공격자가 설 자리에서 **통제**를 시험한다.

```bash
# Run from an ordinary application pod. Reaching the management port is the failure.
set -u
DATA_HOST=milvus.internal     # proxy or standalone: the app is allowed to reach it
MGMT_HOST=milvus.internal     # MixCoord in a cluster; same host when standalone
command -v nc >/dev/null || { echo "ERROR: nc missing, nothing tested"; exit 2; }
getent hosts "$MGMT_HOST" >/dev/null || { echo "ERROR: cannot resolve $MGMT_HOST"; exit 2; }
nc -z -w 3 "$DATA_HOST" 19530 || { echo "ERROR: cannot reach Milvus at all, test invalid"; exit 2; }
if nc -z -w 3 "$MGMT_HOST" 9091; then
  echo "FAIL: management port reachable from the app tier"; exit 1
fi
echo "PASS"
```

이것은 네트워크 차단만 시험한다. 9091에 닿아도 되는 호스트에서는 `/management/` 경로에 대한 익명 요청과 일반 사용자 요청이 거부되는지도 확인한다.

예전에 그 포트가 닿을 수 있는 상태였다면 플래그를 켜는 것으로 끝이 아니다. 공격자가 어느 쪽이든 바꿨을 수 있으므로 자격증명과 저장된 설정을 모두 검토한다.

**직접 켜야 하는 수정은 우회책이 문서화된 미패치 취약점으로 다룬다.** 설정은 버전 올리기와 같은 풀 리퀘스트로 내보낸다. 설정 없이 "Milvus 3.0.7"이라고만 적힌 인벤토리 행은 불완전하다.

---

## 클라이언트를 깨뜨리는 더 안전한 기본값

더 건강한 문제지만 여전히 장애를 일으킨다.

| 업그레이드 | 깨지는 것 | 대비 방법 |
|---|---|---|
| Ray 2.61.0 (12월 5일) | 모든 노드와 클라이언트에 클러스터 토큰이 필요: `ray start --head`, 대시보드, Jobs·State·Serve CLI, Prometheus 수집 | `ray get-auth-token --generate`로 만들어 먼저 배포한다. `RAY_AUTH_SKIP_METRICS=1`은 지표만 면제한다. KubeRay 1.7.x 이하에서는 `authOptions: {mode: token}` 없이는 헤드가 시작되지 않고, 1.8.0 이상에서는 인증이 꺼져 있어 아무것도 깨지지 않는다 |
| FastMCP 4.2.9 (12월 12일) | `run()`으로 시작한 루프백 서버가 낯선 `Host`나 `Origin`에 HTTP 421로 답해 ngrok 방식 터널이 멈춤 | `FASTMCP_HTTP_ALLOWED_HOSTS`에 정확한 이름을 나열한다 |
| SGLang 1.0.0 | `--api-key`로 더 이상 관리 경로가 열리지 않고, 잘못된 환경 값이 시작을 막음 | 가중치 갱신 자동화에만 별도의 관리자 키를 준다 |
| vLLM 0.34.0과 0.35.0 | 16토큰 블록을 전제한 라우터와 캐시 계산, Model Runner V1, `lm-format-enforcer` 백엔드 | 부하 테스트를 다시 돌린다. 동시성 128의 일부 H200 모델에서 토큰당 지연이 6~18% 늘 수 있다 |

피해야 할 실패는 새벽 2시의 롤백이다. Ray 업그레이드 뒤 지표가 사라지고, 누군가 "일단" `RAY_AUTH_MODE=disabled`를 설정하고, 클러스터는 더 높은 버전 번호를 단 채 다시 열린다. 승인된 좁은 예외를 업그레이드 티켓에 미리 적어 두고, 넓은 예외에는 알림을 건다.

---

## 전이 의존성: orjson 사례

`orjson`은 대부분의 Python LLM 서버에서 신뢰할 수 없는 요청이 지나는 경로에 있는 빠른 Python JSON 라이브러리다. 2026년 12월 8일(CERT/CC)과 12월 10일(OpenAI와 함께한 Trail of Bits) 연구자들이 다음을 공개했다.

- **`orjson.dumps`의 힙 오버플로.** Trail of Bits와 OpenAI가 각각 코드 실행을 입증했다. 악용하려면 공격자가 직렬화되는 구조나 값에 영향을 줄 수 있어야 한다.
- **`orjson.loads`의 키 캐시 약점.** 공격자가 고른 키 이름이 캐시된 키와 충돌할 수 있다. 한 예에서는 자기 JWT의 키 이름을 통제하는 사용자가 서명은 유효한 채로 `admin: false`를 `admin: true`로 바꾸고, 다른 예에서는 요청 하나가 이후 요청의 파싱 결과를 바꾼다. 바이트는 멀쩡하고 파서가 문제다.

영향받는 버전은 3.10.6(2024년 7월)부터 최신인 3.13.0까지다. **수정된 업스트림 릴리스가 없고**, 더 오래된 버전도 영향받을 수 있으므로 다운그레이드하지 않는다. "최신 버전을 돌려라"가 한 번에 무너진다.

| 컴포넌트, 12월 16일의 현재 릴리스 | 설치하는 JSON 라이브러리 |
|---|---|
| vLLM 0.35.0 | `orjson`. 교체는 릴리스 이틀 뒤인 12월 10일 병합 |
| SGLang 1.0.0 | `orjson`. 교체는 12월 13일 병합 |
| chromadb 1.5.9 | `orjson`. 변경은 아직 열린 풀 리퀘스트 |
| LiteLLM 프록시 1.113.5, langsmith 0.16.12 | `meteorjson` |

수정된 버전이 없을 때 할 일은 다음과 같다.

1. **모든 사본을 찾는다.** `requirements.txt`가 아니라 빌드된 이미지 안에서 찾는다.
2. **자체 코드에서는 교체한다.** 표준 `json` 모듈이나 `jiter`로 바꾼다. Trail of Bits의 `meteorjson` 포크는 orjson 3.13 API를 유지하고 2027년 5월 31일까지 보안 수정을 받는다. 종착지가 아니라 다리다.
3. **다른 곳에서는 공격자의 영향을 줄인다.** 게이트웨이에서 본문 크기에 상한을 두고, 중첩을 200단계 미만으로 유지하고(CERT/CC의 한도), 다른 파서로 스키마 검증을 한다. NumPy 데이터는 별도의 오버플로이므로 직렬화하기 전에 배열 크기와 값을 검증한다. 가능성을 낮출 뿐 버그를 고치지는 않는다.
4. **인가를 파싱 한 번에 걸지 않는다.** **orjson을 쓰지 않는** 별도 프로세스에서 토큰을 검증하고 디코딩해, 확인된 최소한의 신원만 엔진에 넘긴다.
5. **예외를 문서로 남긴다.** 담당자와 만료일을 적는다.

함정이 하나 있다. `pip install 'meteorjson[orjson]'`은 import 심을 추가하지만 orjson을 제거하지 않는다. 설치 로그가 아니라 이미지를 확인한다.

```python
# Run inside the built image, with the interpreter the server uses.
# Lines that say `extra ==` are optional dependencies.
from importlib.metadata import distributions
import re

WATCH = {"orjson"}
for dist in distributions():
    name = (dist.metadata["Name"] or "").lower()
    if name in WATCH:
        print(f"INSTALLED {name} {dist.version}")
    for req in dist.requires or []:
        if re.match(r"[A-Za-z0-9._-]+", req).group(0).lower() in WATCH:
            print(f"  declared by {name} {dist.version}: {req}")
```

**묶여 들어온 엔진도 전이 의존성이다.** vLLM 최소 버전 0.35.0에 비해 Ray 2.61.0의 LLM 패키지는 0.34.0을 쓰고, Dynamo 1.7.1은 0.33.0을 싣고, MinerU 4.4.0은 `>=0.29.0,<0.31.0`으로 고정하고, PaddleOCR 3.8.0의 서빙 이미지는 0.19.0을 쓴다. 플랫폼 팀이 돌리는 엔진은 패치했다. OCR 서비스 안의 사본은 5~16 마이너 버전 뒤처져 있고, 낯선 사람의 파일을 읽는다.

**대기 기간과 긴급성은 반대로 당긴다.** 2026년 11월 17일의 악성 `agent-framework` 릴리스는 같은 날 PyPI에서 내려갔으므로, 며칠 기다리는 파이프라인이라면 보지도 못했을 것이다. 차선을 둘로 나눈다. 기본은 며칠의 대기 기간 뒤 미러를 거친 해시 고정 릴리스다. 노출된 특정 권고에 대해서는 사람이 릴리스를 업스트림 수정과 비교한 뒤 대기 기간을 건너뛴다. 파이프라인 게이트는 [LLM 애플리케이션의 CI/CD](../11-infrastructure-and-mlops/02-cicd.md)에 있다.

---

## 문서 파서와 모델 파일은 공격 표면이다

수집 워커는 낯선 사람의 파일을 받아 네이티브 파서 더미에 넘기며, 흔히 버킷과 벡터 저장소의 자격증명을 쥐고 있다. 시스템에서 가장 노출돼 있으면서 가장 패치가 안 된 프로세스인 경우가 많다.

| 입력 | 2026년 사례 | 수정 |
|---|---|---|
| 문서 폴더 | Docling의 CLI가 작업 폴더나 상위 폴더의 `.env`를 불러와, 신뢰할 수 없는 폴더가 프로그램을 실행할 수 있었음 (7.8) | 2.154.0. 업로드 디렉터리 안에서 CLI를 절대 돌리지 않는다 |
| 삽입된 그림 | Docling이 삽입된 EPS 이미지를 Ghostscript로 넘길 수 있었음 | 2.154.0. 이미지에서 Ghostscript를 뺀다 |
| NumPy 배열 | `ray.data.read_numpy`가 `.npy` 내용을 무조건 unpickle (CVE-2026-126195) | Ray 2.57.0 |
| GGUF와 MLflow 모델 | 악성 파일을 열면 코드 실행: llama.cpp CVE-2026-131828 (7.8), MLflow CVE-2026-133997 (7.8) | GGUF 수정(PR #31336)과 이후의 서버 메모리 수정(PR #32133)이 든 2026년 11월 12일 이후의 llama.cpp 빌드. MLflow 3.18.0과 스위치. 검토된 미러에서만 불러온다 |
| 검색된 텍스트 안의 경로 | Ragas 멀티모달 지표가 내부 URL을 가져오거나 로컬 이미지를 읽을 수 있었음 (CVE-2026-6587) | 0.4.4. 평가 워커에 내부 네트워크를 주지 않는다 |

최소 버전은 필요하지만 충분하지 않다. 다음 파서 버그가 이미 그 안에 있기 때문이다. 문서나 테넌트 배치마다 수명이 짧은 컨테이너나 microVM을 하나씩 돌린다. 네트워크 없음, 읽기 전용 입력, 출력 경로 하나, CPU·메모리·페이지 수·압축 해제 크기·시간의 절대 한도를 둔다. 자격증명은 밖에 둔다. 별도 프로세스가 파일을 가져오고 결과를 저장하며, 소비자는 그 결과를 신뢰할 수 없는 입력으로 검증한다. 파서에 GPU 모델 서버가 필요하면 전용으로 준다. 추출된 텍스트가 여전히 인젝션을 담을 수 있다는 것은 별개의 문제다([프롬프트 인젝션 방어](../05-prompting-and-context/08-prompt-injection-defense.md)).

---

## 무인 코딩 에이전트 업그레이드

CI의 코딩 에이전트 CLI는 돌리고 있다는 것을 잊은 서버다. 저장소 쓰기 권한과 모델 키를 쥐고, 이슈와 풀 리퀘스트의 텍스트를 읽는다. 패치 릴리스 사이에 의미도 바뀌는데, 대개는 나은 쪽이지만 질문을 읽을 사람이 거기에 없다.

| 고정하지 않은 업그레이드 뒤 | 이유 | 대비 |
|---|---|---|
| 샌드박스에서 SSH `git push`가 실패 | Claude Code 2.1.341부터 샌드박스 명령이 저장된 로그인을 읽지 못함 | 포괄적인 `sandbox.credentials.preset: "none"`이 아니라 경로 하나나 수명이 짧은 토큰을 허용한다 |
| 코드 변경 없이 작업이 빨간색 | 2.1.337부터 auto 모드가 행동을 확인하지 못하면 `claude -p`가 1로 종료 | 신호로 다룬다. 초록색을 만들려고 옵트아웃을 설정하지 않는다 |
| 사내 규칙이 사라짐 | 2.1.347부터 `CLAUDE_CONFIG_DIR`을 설정하면 `~/.claude` 지시가 로드되지 않음 | 알려진 규칙 하나를 지켜야 하는 카나리 작업 |
| 설정 덮어쓰기가 작동하지 않음 | Codex CLI 0.175.0이 `-c`를 구형 키로 제한 | `config.toml`이나 전용 플래그를 쓴다 |
| 토큰 가격이 네 배가 됨 | Codex 기본값이 GPT-6.2 Sol(1M 토큰당 $2 / $10)에서 GPT-6.3 Astra($8 / $40)로 변경. 내장 카탈로그는 0.177.3부터, 대상 계정의 새 채팅은 0.178.0부터 | 항상 모델 이름을 명시한다 |
| 안전 검사의 경로가 바뀜 | Claude Code가 auto 모드 검사를 서버로 옮기는 중. `safeguards` 필드를 버리는 게이트웨이는 곧 사라질 폴백을 강제함 | 모르는 헤더와 필드를 그대로 통과시키고 이를 시험한다 |

버전별 목록은 [Claude Code](../09-frameworks-and-tools/09-claude-code.md)에 있다. 원저자의 업그레이드 절차는 다음과 같다.

1. CI에서 정확한 CLI 버전을 고정하고 워크스테이션에는 최소 버전을 강제한다. 최소 버전 없는 고정은 취약한 빌드에 영원히 머물게 한다.
2. 모델, effort, 권한 모드, 설정 디렉터리를 명시한다. 움직이는 것은 물려받은 기본값이다.
3. 기록해 둔 작업 5~10개를 후보 버전에서 재생한다. 반드시 성공해야 하는 것 하나, 반드시 **거부돼야** 하는 것 하나, git이 필요한 것 하나, MCP 서버마다 하나다. 결과, 종료 코드, 비용, 거부를 비교한다.
4. 저장소 하나에 적용한 뒤 나머지로 넓히고, 문제가 알려진 릴리스는 건너뛴다.

에이전트가 스스로 업그레이드하거나 자신의 권한 설정을 고치게 하지 않는다. 막힌 에이전트는 옵트아웃 플래그를 찾아 나설 수 있다([장시간 실행·비동기 에이전트](../07-agentic-systems/13-long-running-and-async-agents.md)의 막힘 출구).

---

## 에이전트 이그레스 지도

2026년 말, 서로 관련 없는 여러 제품이 한 가지 이유로 시크릿을 잃거나 내부 네트워크를 열었다. **운영자가 아닌 누군가가 호스트를 골랐다.**

| 제품 | 목적지를 고른 주체 | 나간 것 |
|---|---|---|
| LiteLLM (GHSA-mr5r-2ffj-28wp) | `/v1beta/agents`를 통해 키를 가진 누구나 | 임의 호스트로의 요청, 응답까지 반환 |
| 23.0.0 이전 Phoenix | 플레이그라운드 `base_url`을 통해 관리자가 아닌 구성원 | 관리자가 소유한 공급사 키 |
| 3.18.0 이전 MLflow | 아티팩트 주소를 통해 비인증 클라이언트 | 서버 측 요청. `--no-serve-artifacts`에서는 클라우드 메타데이터를 포함한 내부 응답 |
| 0.43.0부터 0.55.0 이전까지의 Docker Sandboxes | 승인된 에이전트 키트의 업데이트 | 실제 Anthropic, OpenAI, GitHub 키 |

이그레스 지도가 이를 검토할 수 있게 만든다. 밖으로 나가는 모든 경로를 그리고, 누가 목적지에 영향을 주는지, 어떤 자격증명이 붙는지, 정책이 어디서 강제되는지, 마지막으로 언제 시험했는지를 기록한다.

```mermaid
flowchart LR
    subgraph S[Agent sandbox]
        AG[Agent and tools]
        CI[Code interpreter]
        BR[Browser]
    end
    AG --> PX[Egress proxy<br/>default deny, logs secret use]
    CI --> PX
    BR --> PX
    S --> DNS[Filtered DNS]
    PX --> LLM[Model gateway]
    PX --> PKG[Package mirror]
    PX --> MCP[MCP servers]
    PX -.->|blocked| META[Metadata service,<br/>private ranges]
    MCP -.-> BG[Background fetchers:<br/>link previews, image relays]
    BG -.-> NET[Internet]
```

팀들이 놓치는 것은 인터넷으로 가는 점선 경로다. Microsoft 365 Copilot에 대한 ReLeak 연쇄(Cato AI Labs, 2026년 12월 3일, 언론 보도 기준. 모두 패치됨)에서는 이미지 중계와 백그라운드 링크 페처가 데이터를 실어 날랐고, 네트워크가 없다고 문서화된 코드 인터프리터도 그랬다. 규칙은 네 가지다.

- **호출자가 제공한 호스트를 금지한다.** 자격증명을 쥔 모든 것에 적용한다. 맞춤 엔드포인트는 관리자가 등록한다.
- **승인을 (키트 다이제스트, 호스트, 시크릿)에 묶는다.** 주입할 때마다 기록한다. Docker의 로그에는 허용된 연결만 있고 키에 관한 것은 없었다.
- **닫힌 채 실패한다.** Microsoft Foundry의 호스팅 에이전트 이그레스 통제(2026년 11월 정식 출시)는 정책을 평가할 수 없으면 요청을 거부한다. 다른 공급사에도 같은 것을 요구한다.
- **모든 경로를 시험한다.** 업그레이드할 때마다 자신이 소유한 호스트로 카나리 요청을 보낸다. 업그레이드가 경로를 열 수도 있다. browser-use 1.0.0에서는 공급사 키가 설정돼 있으면 `Browser()`가 로컬 브라우저에서 호스팅 브라우저로 옮겨 간다.

유출 패턴은 [안전과 거버넌스](../17-tool-use-and-computer-agents/07-safety-and-governance.md)에 있다.

---

## 양자내성 준비

### 2026년 12월에 공개된 것과 공개되지 않은 것

| 기록으로 확인됨 | 공개되지 않음 |
|---|---|
| 12월 5일: Anthropic과 OpenAI는 미출시 모델을 시험하던 자사 연구자들이 인터넷을 보호하는 일부 암호의 바탕 수학에서 각각 약점을 발견했다고 밝힘 | 어떤 알고리즘인지, 어떤 방법인지 |
| 두 연구소 모두 NIST의 양자내성 표준은 영향받지 않는다고 말함 | 외부인이 확인할 수 있는 증거 |
| 12월 2일: 미국 국가사이버국장실, NSA, CISA가 더 빠른 전환을 촉구하면서, 이 진전이 당장의 광범위한 위협은 아니라고 말함 | 새 기한. 국가안보시스템에 대한 NSA의 별도 지침은 즉시 가속하라고만 함 |
| 두 연구소는 2027년 상반기에 자체 시스템을 전환하고 중요 시스템은 더 일찍 하는 것을 목표로 함 | |

12월 이전에 정해진 날짜는 있다. 행정명령 14412(2026년 6월)는 국가안보시스템을 뺀 연방의 고가치·고영향 시스템이 2030년 12월 31일까지 양자내성 키 설정으로, 2031년 12월 31일까지 서명으로 옮기게 한다. 대상 계약업체에 2030년 12월 31일을 적용하는 조달 규칙안도 지시한다.

두 가지 해석을 피한다. 하나는 공황이다. 지금 TLS 세션이 읽힌다는 공개된 근거는 없고, 서두른 암호 변경은 장애를 내기 좋은 방법이다. 다른 하나는 "양자컴퓨터가 나오면 깨워 달라"다. 연구소들이 설명한 것은 새 기계가 아니라 수학의 약점이므로, 하드웨어 전망에 맞춘 계획은 엉뚱한 방아쇠를 지켜보는 셈이다(연구소가 아니라 원저자의 해석). 설계 검토에서 영향받은 알고리즘의 이름이 나오면 출처를 묻는다.

### AI 스택이 잃을 수 있는 것

주된 위험은 **지금 수집하고 나중에 해독하기**다. 오늘 트래픽을 기록해 두고 키 교환이 무너지면 연다. 데이터를 얼마나 오래 비밀로 지켜야 하는지로 순위를 매긴다.

| 자산 | 중요한 이유 | 우선순위 |
|---|---|---|
| 건강, 법률, 인사 내용이 든 프롬프트 로그와 트레이스 | 몇 년 동안 민감하고 리전과 공급사에 걸쳐 복제됨 | 첫 번째 |
| 독점 가중치와 어댑터 | 제품 수명 내내 가치가 있고 많은 GPU 호스트에 복사됨 | 첫 번째 |
| 민감한 말뭉치의 임베딩 | 원문만큼 수명이 길고 흔히 덜 지켜짐 | 두 번째 |
| 모델, 이미지, 패키지의 서명 키 | 위조 서명은 검증 시점에 해를 끼치므로 기록된 트래픽은 문제가 아니지만, 신뢰 루트는 바꾸는 데 오래 걸림 | 두 번째, 일찍 시작 |

### 작업 순서

1. **지금 인벤토리를 만든다.** 시스템마다 공개키 암호가 어디에 쓰이는지, 어떤 라이브러리가 제공하는지, 누가 바꿀 수 있는지, 데이터를 얼마나 오래 비밀로 지켜야 하는지 적는다. 엣지와 서비스 TLS, 스토리지와 클러스터 링크, KMS 키 래핑, 백업, SSH, JWT, 아티팩트 서명, 로그를 보관하는 공급사를 포함한다.
2. **키 교환을 먼저 한다.** 고전적 방법과 ML-KEM(FIPS 203)을 결합해 어느 한쪽만 버텨도 세션이 안전하도록 설계된 **하이브리드** TLS 키 교환을 우선한다. 자신이 소유하지 않은 네트워크로 수명이 긴 데이터를 나르는 링크부터 시작한다. 핸드셰이크가 커지므로 오래된 미들박스에서 실패하는지 카나리로 확인한다.
3. **저장된 데이터.** AES-256 같은 강한 대칭 암호화는 약점이 아니지만 래핑은 그럴 수 있다. 데이터 키가 어떻게 래핑되고 내보내지는지 확인하고, 공개키 방식을 쓰는 곳은 다시 래핑한다.
4. **서명.** 레지스트리, HSM, 검증기가 지원하는 대로 ML-DSA(FIPS 204)나 SLH-DSA(FIPS 205)로 옮긴다. 서명기보다 검증기를 먼저 업그레이드하고, 전환 뒤에도 제공할 아티팩트를 다시 서명한다.
5. **보존을 줄인다.** 30일 뒤 삭제한 로그는 10년 뒤 저장소에서 새어 나올 수 없다. 새 알고리즘이 필요 없지만 이미 수집된 트래픽을 되돌릴 수는 없다.

목표는 **암호 민첩성**, 즉 애플리케이션 코드를 건드리지 않고 설정으로 알고리즘을 바꾸는 것이다. 내부 서비스 하나에서 훈련으로 입증한다. 그다음 게이트웨이, 모델, 벡터 저장소 공급사마다 지금 어느 링크가 하이브리드 ML-KEM을 지원하는지, 나머지는 언제 지원하는지, 세션이 쓴 키 교환이 로그에 나오는지 묻는다.

---

## 런북과 SLA

컴포넌트와 환경마다 인벤토리 행을 하나씩 둔다. 이미지 다이제스트로 적은 실행 버전, 필수 설정, 지켜볼 의존성, 누가 닿을 수 있는지(시험 날짜와 함께), 어떤 시크릿을 쥐고 있고 어떻게 교체하는지다.

아래 목표는 표준이 아니라 원저자의 제안이다. 두 시계 모두 스캐너가 알아챘을 때가 아니라 수정과 권고 중 먼저 공개된 시점에 시작한다.

| 등급 | 정의 | 차단 | 수정 적용 | 함께 필요한 것 |
|---|---|---|---|---|
| P0 | 악용이 알려졌고 닿을 수 있음, 또는 침해 징후 | 4시간 | 24시간 | 쥐고 있던 모든 시크릿 교체, 저장된 설정과 접근 로그 검토 |
| P1 | 신뢰할 수 없거나 권한이 낮은 호출자에게 코드 실행, 시크릿, 테넌트 간 데이터를 줌 | 인증 없이 인터넷에서 닿으면 12시간, 아니면 24시간 | 72시간 | 공격자 위치에서 통제 시험 |
| P2 | 공유 엔진의 원격 서비스 거부 | 게이트웨이 상한으로 48시간 | 14일 | 부하 테스트 |
| P3 | 운영자 접근이 필요하거나 닿을 수 없음을 시험으로 확인 | 불필요 | 다음 월간 재빌드 | 네트워크 변경 뒤 재시험 |
| 수정 없음 | 패치된 릴리스가 없음 | 위 등급에 따름 | 출시될 때 | 담당자, 보완 통제, 주간 확인, 30일 만료 |

2026년 12월 16일의 전형적인 스택에 적용하면 다음과 같다.

| 발견 | 등급 | 조치 |
|---|---|---|
| KEV 항목에 해당할 만큼 오래된 인터넷 노출 LiteLLM | P0 | 차단하고, 1.113.5로 올리고, 모든 공급사 키를 교체한다 |
| 9091이 클러스터에 열린 Milvus 3.0.5 | P1 | 수정 버전을 지났는데도 여전히 취약하다. 지금 포트를 막고 플래그를 설정한다 |
| 호스트에 걸친 데이터 병렬 어텐션을 쓰고 피어 허용 목록이 없는 SGLang 1.0.0 | P1, 수정 없음 | 허용 목록과 분할, 30일 예외 |
| `orjson`이 든 vLLM 0.35.0 | P1, 수정 없음 | 입력에 상한을 두고 검증하고, 신원은 다른 곳에서 디코딩하고, 교체가 든 첫 릴리스를 적용한다 |

절차는 다음과 같다.

1. **매일 수집한다.** KEV, 각 프로젝트의 GitHub 권고, NVIDIA의 제품 보안 저장소, 파서의 업스트림 커밋에서 가져온다. CVE 피드만으로는 너무 많이 놓친다.
2. **대조한다.** 묶여 들어온 사본을 포함한 인벤토리와 맞춘다.
3. **먼저 차단한다.** 경로를 막고, 포트를 닫고, 입력에 상한을 둔다. 차단이 설정 배포 한 번이 되도록 게이트웨이 규칙을 준비해 둔다.
4. **권고를 끝까지 읽는다.** "opt-in", "default", 빠진 수정 버전을 찾는다. 수정 버전이 없으면 태그된 소스를 읽는다.
5. **카나리로 확인한다.** 스모크 테스트, 거부 테스트, 짧은 부하 테스트를 한다. 취약한 버전으로 롤백하면 차단 규칙은 켜 둔다.
6. **통제를 입증한다.** 신뢰되지 않는 위치에서 확인한 뒤 버전, 설정, 시험 결과, 예외를 기록한다.

---

## 면접 질문

### Q: 한 주에 추론 스택 전체에서 권고 40건이 나왔다. 무엇부터 패치하는가?

**좋은 답변:**
CVSS로 정렬하지 않겠다. 다른 제품에 묶인 엔진을 포함해 실제로 도는 것과 대조한 뒤, 악용되고 있는지, 누가 닿을 수 있는지, 컴포넌트가 무엇을 쥐고 있는지 묻는다. 2026년 말에는 그 결과 컨트롤 플레인이 맨 위였다. GPUStack, LiteLLM, Azure API Management, F5의 가드레일 콘솔은 CISA의 악용 목록에 있었고, 추적하던 vLLM과 SGLang 버그는 없었다. 다음은 권한이 낮은 호출자에게 코드, 시크릿, 다른 테넌트의 데이터를 주는 버그다. 엔진 서비스 거부는 게이트웨이 상한으로 시간을 벌 수 있으므로 세 번째다. 차단은 시간 단위, 업그레이드는 일 단위로 하고, 악용된 것은 쥐고 있던 시크릿을 교체한다. 패치는 이미 키를 가진 사람을 쫓아내지 못하기 때문이다.

### Q: 요청 경로의 핵심 라이브러리에 수정된 버전이 없다. 어떻게 하는가?

**좋은 답변:**
2026년 12월의 orjson이 그랬고, 최신 vLLM과 SGLang도 여전히 이를 설치했다. 빌드된 이미지를 스캔해 모든 사본을 찾는다. 자체 코드에서는 `json`이나 `jiter`로, 또는 다리로 유지보수되는 포크로 바꾼다. 더 오래된 버전도 영향받을 수 있으므로 다운그레이드하지 않는다. 공급사가 고정한 곳에서는 크기와 중첩에 상한을 두고, 다른 파서로 검증하고, orjson을 쓰지 않는 별도 프로세스에서 신원을 디코딩해 잘못된 파싱 한 번으로 관리자 권한이 생기지 않게 한다. 그다음 담당자와 만료일이 있는 예외를 쓰고, 교체가 든 첫 엔진 릴리스를 적용한다.

### Q: CISO가 AI 연구소들이 배포된 암호에서 약점을 찾았다는 글을 읽고 플랫폼이 안전한지 묻는다. 뭐라고 답하는가?

**좋은 답변:**
알려진 것과 아닌 것을 나눈다. 연구소들은 알고리즘의 이름을 대거나 방법을 공개하지 않았고, NIST의 양자내성 표준은 영향받지 않는다고 말했다. 미국 기관들은 당장의 광범위한 위협은 없다고 보면서 모두에게 더 빠른 전환을 요청했다. 그러므로 이것은 사고가 아니라 예산이 있는 프로그램이다. 우리의 노출은 몇 년 동안 비밀로 지켜야 하면서 통제하지 못하는 네트워크를 건너는 데이터, 즉 프롬프트 로그, 임베딩, 가중치다. 공개키 사용을 인벤토리로 만들고, 그 링크에 하이브리드 ML-KEM을 먼저 켜고, 검증기가 서명기보다 먼저 옮겨야 하므로 서명은 따로 계획하겠다. 그동안 로그 보존을 줄이고 공급사에 날짜를 묻는다. 성공의 기준은 설정으로 알고리즘을 바꾸는 훈련이다.

---

## 참고 문헌

**Patch order**
- CISA Known Exploited Vulnerabilities catalog: https://www.cisa.gov/known-exploited-vulnerabilities-catalog
- GPUStack CVE-2026-102895: https://github.com/gpustack/gpustack/security/advisories/GHSA-gj9m-f8ph-pmhr
- GPUStack critical fixed in 2.3.1: https://github.com/gpustack/gpustack/security/advisories/GHSA-33f6-vcmh-2xfm
- LiteLLM CVE-2026-40217: https://github.com/BerriAI/litellm/security/advisories/GHSA-wxxx-gvqv-xp7p
- Azure API Management and F5: https://nvd.nist.gov/vuln/detail/CVE-2026-139934 and https://nvd.nist.gov/vuln/detail/CVE-2026-144435
- Rotating credentials in Azure API Management: https://techcommunity.microsoft.com/blog/integrationsonazureblog/rotating-credentials-in-azure-api-management/4575478

**Engines, gateways and GPU hosts**
- vLLM advisories and 0.34.0 notes: https://github.com/vllm-project/vllm/security/advisories and https://github.com/vllm-project/vllm/releases/tag/v0.34.0
- SGLang 1.0.0 notes and the still-open fix: https://github.com/sgl-project/sglang/releases/tag/v1.0.0 and https://github.com/sgl-project/sglang/pull/45998
- LiteLLM GHSA-mr5r-2ffj-28wp, CVE-2026-93355 and LTS policy: https://github.com/BerriAI/litellm/security/advisories/GHSA-mr5r-2ffj-28wp, https://github.com/BerriAI/litellm/security/advisories/GHSA-w5h5-479w-p5hx and https://docs.litellm.ai/docs/enterprise/lts_pilot
- NVIDIA Dynamo 1.7.1: https://github.com/ai-dynamo/dynamo/releases/tag/v1.7.1
- NVIDIA Triton and driver bulletins: https://github.com/NVIDIA/product-security/blob/main/2026/5923/5923.md and https://github.com/NVIDIA/product-security/blob/main/2026/5950/5950.md
- llm-d: https://github.com/llm-d/llm-d/security/advisories/GHSA-7g8c-7633-fqhp
- Ray 2.61.0 and KubeRay 1.8.0: https://github.com/ray-project/ray/releases/tag/ray-2.61.0 and https://github.com/ray-project/kuberay/releases/tag/v1.8.0
- Ray CVE-2026-126195: https://github.com/ray-project/ray/security/advisories/GHSA-3pfc-79r8-p8r7

**Data, evaluation and documents**
- Milvus: https://github.com/milvus-io/milvus/security/advisories/GHSA-v48h-wg8v-4qxq
- MLflow: https://github.com/mlflow/mlflow/security/advisories/GHSA-mr9f-g8qf-4w4j and https://www.zerodayinitiative.com/advisories/ZDI-26-1201/
- Phoenix: https://github.com/Arize-ai/phoenix/security/advisories/GHSA-xffh-vgvr-5fpf
- llama.cpp: https://www.zerodayinitiative.com/advisories/ZDI-26-1071/ and https://www.zerodayinitiative.com/advisories/ZDI-26-1079/
- Ragas 0.4.4: https://github.com/vibrantlabsai/ragas/releases/tag/v0.4.4
- Docling: https://github.com/docling-project/docling/security/advisories/GHSA-73f3-fm24-hwwp
- MinerU 4.4.0 and PaddleOCR 3.8.0: https://github.com/opendatalab/MinerU/releases/tag/mineru-4.4.0-released and https://github.com/PaddlePaddle/PaddleOCR/releases/tag/v3.8.0

**orjson and packages**
- Trail of Bits: https://blog.trailofbits.com/2026/12/10/unpatched-critical-vulnerabilities-in-orjson/
- CERT/CC VU#691395: https://kb.cert.org/vuls/id/691395
- `agent-framework` compromise: https://github.com/microsoft/agent-framework/issues/10411

**Agents and egress**
- FastMCP and MCP reference server advisories: https://github.com/PrefectHQ/fastmcp/security/advisories and https://github.com/modelcontextprotocol/servers/security/advisories
- MCP Python SDK CVE-2026-115563: https://github.com/advisories/GHSA-qx49-fqc8-xw99
- MCP TypeScript SDK advisories: https://github.com/modelcontextprotocol/typescript-sdk/security/advisories
- Claude Code and Codex CLI releases: https://github.com/anthropics/claude-code/releases and https://github.com/openai/codex/releases
- Docker Sandboxes CVE-2026-136998: https://www.endorlabs.com/learn/cve-2026-136998-docker-sandboxes
- ReLeak (secondary coverage): https://www.scworld.com/brief/researchers-identify-releak-zero-click-vulnerabilities-in-microsoft-365-copilot
- Foundry hosted agents: https://devblogs.microsoft.com/foundry/hosted-agents-foundry-agent-service-ignite-2026/
- browser-use 1.0.0: https://github.com/browser-use/browser-use/releases/tag/1.0.0

**Post-quantum**
- Anthropic and OpenAI joint statement (December 5, 2026): https://www.anthropic.com/news/joint-statement-cryptography
- ONCD, NSA and CISA statement: https://www.cisa.gov/news-events/news/joint-statement-recent-advances-cryptographic-and-cybersecurity-capabilities
- Executive Order 14412: https://www.federalregister.gov/documents/2026/06/25/2026-12909/securing-the-nation-against-advanced-cryptographic-attacks
- NSA guidance (press coverage): https://www.networkworld.com/article/4256431/nsa-urges-immediate-post-quantum-shift-after-ai-labs-report-cryptography-breakthroughs-2.html
- NIST FIPS 203, 204 and 205: https://csrc.nist.gov/pubs/fips/203/final, https://csrc.nist.gov/pubs/fips/204/final and https://csrc.nist.gov/pubs/fips/205/final

---

*이전: [접근 제어](02-access-control.md)*
