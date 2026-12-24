---
title: AI 기초
sidebar_label: Overview
sidebar_position: 0
slug: /ai
description: LLM의 정의·동작부터 RAG·임베딩·에이전트까지 정리한 AI 지식 자료
---

# AI 기초

AI(특히 LLM, 대규모 언어 모델)를 개념부터 정리한다. 수식 없이 원리 이해에 초점을 둔다.

:::info 섹션 구분
- **AI 기초(여기)**: AI 기술 자체 — LLM의 정의·동작
- **[AI for Security](/security/ai-for-security/overview)**: AI를 보안에 활용하는 쪽
:::

## 학습 경로

### 기초 — 큰 그림과 동작 원리
1. [용어 정리](./foundations/01-terms.md) — AI / 머신러닝 / 딥러닝 / 생성형 AI
2. [LLM이란 무엇인가](./foundations/02-what-is-llm.md)
3. [LLM은 어떻게 동작하나](./foundations/03-how-llm-works.md) — 토큰, 다음 토큰 예측
4. [어떻게 학습되나](./foundations/04-training.md) — 사전학습 · 파인튜닝 · RLHF
5. [환각과 한계](./foundations/05-hallucination.md)

### 활용 — 프롬프트·RAG
6. [프롬프트 기초](./using/06-prompting.md)
7. [RAG (검색 증강 생성)](./using/07-rag.md)
8. [임베딩과 벡터 DB](./using/08-embeddings.md)
9. [파인튜닝 vs RAG vs 프롬프트](./using/09-finetune-vs-rag.md)

### 확장 — 에이전트·로컬 LLM
10. [AI 에이전트 · 툴 · MCP](./advanced/10-agents-mcp.md)
11. [멀티모달](./advanced/11-multimodal.md)
12. [로컬 LLM](./advanced/12-local-llm.md)

### 심화 — 기술 상세
- [토크나이저와 BPE](./deep-dive/tokenizer.md) — 서브워드 분할
- [어텐션과 트랜스포머](./deep-dive/attention.md) — Q·K·V, Scaled Dot-Product, 멀티헤드
- [샘플링과 디코딩](./deep-dive/sampling.md) — temperature·top-k·top-p
- [시스템 프롬프트와 역할 분리](./deep-dive/roles-and-system-prompt.md) — 역할 토큰 열·프롬프트 인젝션·LLM07
- [사전학습과 사후학습(정렬)](./deep-dive/pretraining-and-alignment.md) — SFT·RLHF·표층 정렬·외부 가드레일
- [RLHF와 거부 메커니즘](./deep-dive/refusal-and-jailbreak.md) — 거부 3겹·탈옥 범주·모델 밖 가드레일
- [학습 데이터의 출처와 포이즈닝](./deep-dive/data-provenance-and-poisoning.md) — 데이터 5출처·공격 표면·포이즈닝 3범주·공급망 방어·LLM04
- [임베딩과 벡터DB — 새 공격 표면](./deep-dive/embeddings-and-vector-db.md) — 의미 지도·의미 검색·역추론·오염 문서·접근통제·LLM08
- [RAG 내부 동작](./deep-dive/rag-internals.md) — 청킹·임베딩·ANN·리랭킹
- [파인튜닝과 LoRA](./deep-dive/finetuning-lora.md) — PEFT·LoRA·QLoRA
- [추론 최적화](./deep-dive/inference-optimization.md) — KV 캐시·양자화·배칭
- [멀티 에이전트와 오케스트레이션](./deep-dive/multi-agent-orchestration.md) — 4패턴·역할·분해 공격·신뢰 경계·방어 4겹
- [에이전트 메모리와 상태](./deep-dive/agent-memory-and-state.md) — 메모리 4종·움직이는 금고·메모리 인젝션·방어 4가지
- [샌드박스와 격리 설계](./deep-dive/sandbox-and-isolation.md) — 격리 5층위·네트워크/자격증명 분리·메타데이터 차단·권한 설계 4원칙
- [추론 서빙과 API 게이트웨이](./deep-dive/inference-serving-and-api-gateway.md) — 추론 서빙·게이트웨이 역할·키 유출/LLMjacking·무제한 소비(LLM10)·멀티테넌시·방어 4가지
- [모델 허브와 공급망](./deep-dive/model-hub-and-supply-chain.md) — 공급망 구성요소·pickle vs safetensors·악성/변조 모델(LLM03)·trust_remote_code·방어 4가지
- [AI 위협 모델 전체 조망](./deep-dive/threat-model-overview.md) — 5개 레이어·공격 표면·공통 축·신뢰 경계·위협 모델링 5질문
- [OWASP LLM Top 10 ① (LLM01–05)](./deep-dive/owasp-llm-top10-llm01-05.md) — 전체 지도·인젝션·민감정보 노출·공급망·포이즈닝·출력 처리·방어 관점
- [OWASP LLM Top 10 ② (LLM06–10)](./deep-dive/owasp-llm-top10-llm06-10.md) — 과도한 자율성·시스템 프롬프트 유출·벡터·임베딩 약점·잘못된 정보·무제한 소비·전체 매핑
- [MITRE ATLAS (공격자 관점)](./deep-dive/mitre-atlas.md) — AI판 ATT&CK·전술 흐름·AI 특화 전술·공격 단계 분해·적대적 ML 4갈래·OWASP와 함께 쓰기
- [실제 AI 공격 사례 해부 (방어 관점)](./deep-dive/ai-attack-case-studies.md) — 에이전트 자동 공격·LLMjacking·도구 설명 오염·개발자 토큰 탈취·공통 패턴·ATLAS 매핑·우선순위 대응
- [AI를 방어에 쓰기 (SOC 자동화)](./deep-dive/ai-for-defense.md) — 방어 도구로서의 AI·잘하는 1차 작업·득과 실·방어용 AI도 표적·계단식 신뢰 설계·도입 체크리스트

### 실전 — 직접 만들기
- [① 프롬프트 인젝션 탐지 룰](./hands-on/prompt-injection-detection-rules.md) — 입력 시그니처+출력 행동 2축 설계·가중치 합산 라우팅·혼동행렬 평가·튜닝 루프 (방어·탐지 전용)

### 참고
13. [모델·제공자 지형](./reference/13-model-landscape.md)
14. [용어 사전](./reference/14-glossary.md)
