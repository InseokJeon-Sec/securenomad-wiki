---
title: "사례 연구: AI 제품의 평가 게이트 CI/CD"
sidebar_position: 18
description: 모든 PR이 골든 세트와 LLM 판정자를 통과해야 병합되는 CI/CD — 골든 세트 구성, 판정자 보정과 통계적 교정, 실패 모드 분류, PR당 평가 예산, 결정 모델 활용, 판정자 드리프트 탐지.
---

:::info[출처 · 라이선스]
이 문서는 Om Bharatiya의 [AI System Design Guide](https://github.com/ombharatiya/ai-system-design-guide/blob/main/16-case-studies/18-eval-gated-cicd.md)(MIT License, © 2026 Om Bharatiya)를 한국어로 옮긴 **비공식 번역본**입니다. 번역·편집 책임은 SecureNomad에 있습니다. 전체 안내는 [소개 · 출처 · 라이선스](../index.md)를 참고하세요. 번역 기준: 원문 커밋 `f0d75cc`(2026-12-23).
:::

:::note[번역 주]
원문은 외부 자료로, 제품명·모델명·버전·가격·수치는 원문 표기를 유지합니다. 코드·머메이드·다이어그램은 원문 그대로 둡니다.
:::

# 사례 연구: AI 제품의 평가 게이트 CI/CD

엔지니어 28명의 AI 제품 팀이 병합 후 회귀를 뒤쫓는 대신 평가 게이트 CI를 도입한다. 모든 PR은 병합 버튼이 나타나기 전에 골든 세트, 통계적으로 교정한 LLM 판정자, 실패 모드 분류 검사를 거친다.

## 비즈니스 문제

AI 우선 SaaS 회사가 RAG 파이프라인과 에이전트 루프로 만든 고객용 답변 봇을 운영한다. 6개월 전 팀이 배포한 "작은" 프롬프트 변경이 특정 계약 유형에 관한 질문의 답변 품질을 떨어뜨렸고, 고객이 이를 알아채면서 $4M 규모의 갱신 계약을 잃었다. 사후 검토에서 세 가지가 드러났다. 변경을 해당 계약 유형의 테스트 세트로 평가하지 않았다. 수시 점검에 쓰던 LLM 판정 지표가 11점이나 드리프트했는데 아무도 몰랐다. 2일이면 될 롤백이 안전하게 되돌릴 기준선이 없어 9일 걸렸다.

제약:

- 4개 팀 엔지니어 28명, 주당 약 50개 PR이 AI 영역을 건드림
- 규제 산업의 고객은 자기 도메인 질의의 퇴행을 받아들이지 않음
- PR당 평가 예산: 모델 비용 $40 미만, 전체 평가 예산: 월 약 $15K
- PR 생성부터 병합까지 p95 목표: 평가 포함 90분 미만
- 평가 방법론에 대한 분기별 감사인 승인

평가 게이트 CI는 더 이상 있으면 좋은 것이 아니다. Hamel Husain의 [평가 블로그 시리즈](https://hamel.dev/blog/posts/evals/), Eugene Yan의 글([평가](https://eugeneyan.com/writing/evals/)), 통계적 교정용 [judgy 라이브러리](https://github.com/ai-evals-course/judgy)가 모두 하나의 방법론으로 수렴했다. Phoenix, Langfuse, Braintrust, Galileo(Cisco 인수 후 현재 Splunk Agent Observability) 모두 CI에서 평가를 실행할 수 있다. 이제 질문은 "해야 하는가"가 아니라 "사이클 시간을 두 배로 늘리지 않고 어떻게 하는가"다.

그 아래의 도구는 계속 바뀌므로 자산은 직접 소유한다. OpenAI의 호스팅형 Evals는 2026년 11월 30일 종료됐고(OpenAI는 현재 자사 소속이지만 MIT 라이선스를 유지하는 오픈소스 도구 Promptfoo를 안내한다), Dynatrace는 2026년 10월 1일 Phoenix 개발사 Arize의 인수를 마쳤다. 골든 세트, 판정 프롬프트, 보정 라벨은 우리 저장소에 있으므로 실행기는 한 스프린트면 교체할 수 있다.

## 아키텍처

```mermaid
flowchart TB
    DEV[Developer PR] --> CI[CI Trigger]

    subgraph Stage1["Stage 1: Cheap"]
        CI --> LINT[Lint and Static]
        LINT --> UNIT[Unit Tests]
    end

    subgraph Stage2["Stage 2: Golden Set"]
        UNIT --> GOLDEN[Golden Set Eval]
        GOLDEN --> CODE_EVAL[Code-Based Evaluators]
        CODE_EVAL --> JUDGE[LLM-as-Judge]
    end

    subgraph Stage3["Stage 3: Correction"]
        JUDGE --> CORRECT[Statistical Correction judgy]
        CORRECT --> DELTA[Delta vs Main]
    end

    subgraph Decide["Decision"]
        DELTA --> GATE{Within bounds?}
        GATE -->|Yes| MERGE[Merge Allowed]
        GATE -->|No| BLOCK[Blocked with Report]
    end

    BLOCK --> DEV
```

### 컴포넌트

| 계층 | 기술 | 목적 |
|-------|------|---------|
| 골든 세트 | 저장소 안의 YAML, 영역당 1,200~4,000개 사례 | 안정적인 테스트 기반 |
| 코드 평가기 | 맞춤 단언을 쓰는 Pytest | 저렴하고 결정적인 검사 |
| LLM 판정자 | Claude Sonnet 5.5(ID와 effort 고정), 보정된 예비로 GPT-6.2 Sol | 주관적 품질 |
| 통계적 교정 | [judgy](https://github.com/ai-evals-course/judgy) | 판정 점수를 신뢰구간이 있는 추정치로 변환 |
| 파이프라인 | GitHub Actions와 맞춤 실행기 | CI 오케스트레이션 |
| 트레이스 저장소 | Langfuse | PR별 관측성 |
| 라벨링 | 자체 호스팅 Argilla | 판정자 보정용 사람 재라벨링 |

### 데이터 흐름

1. PR이 열리면 GitHub Actions가 실행되고, Stage 1(린트, 단위, 타입 검사)이 2분 동안 돈다.
2. Stage 2는 대표 하위 집합(기본은 전체의 10~25%, 보호 브랜치이거나 `full-eval` 라벨이 있으면 100%)으로 골든 세트 평가를 시작한다.
3. 골든 세트 사례마다 새 빌드로 출력을 만들고 채점한다. (a) 결정적 검사가 가능한 부분은 코드 기반 평가기(JSON 스키마, 정규식, 사실 조회), (b) 품질 차원은 LLM 판정자가 맡는다.
4. Stage 3은 판정 프롬프트의 train/dev/test 분할을 바탕으로 `judgy`로 판정 점수를 교정한다.
5. 교정된 추정치(신뢰구간 포함)를 `main`의 마지막 통과 빌드와 비교한다. 신뢰구간의 하한이 허용 범위 안이면 PR이 병합되고, 아니면 상세 보고서와 함께 차단된다.

## 핵심 설계 결정

### 1. 골든 세트 구성과 교체

골든 세트는 세 가지 출처로 만든다. 최근 90일의 프로덕션 트레이스 표본(오류 분석에서 나온 실패 모드로 층화), 별도의 레드팀 LLM이 생성한 합성 적대적 사례, 고객 지원 티켓에서 고른 엣지 케이스다. 분기마다 사례의 10~15%를 교체하되 삭제하지는 않는다(매일 밤에만 도는 고정된 "과거 회귀" 세트로 보관한다). 평가 세트가 제품과 함께 드리프트하는 과적합 함정을 피한다.

크기: 영역당 1,200개가 하한선이다. 그 아래에서는 교정 점수의 신뢰구간이 너무 넓어 95% 신뢰도로 2점 퇴행을 탐지할 수 없다. Eugene Yan이 이 계산을 다루며, 우리 지표에 맞춰 다시 유도했다.

### 2. 판정자의 train/dev/test 분할

LLM 판정자 자체가 프롬프트 파라미터와 few-shot 예시를 지닌 모델이다. 판정 프롬프트를 모델로 보고 train/dev/test 규율을 적용한다. 사람이 라벨링한 사례의 60%로 판정 프롬프트를 조정하고, 20%로 가장 좋은 변형을 고르고, 20%는 판정 프롬프트를 크게 바꾸기 전에만 확인하는 홀드아웃으로 둔다. [judgy 방법론](https://github.com/ai-evals-course/judgy)과 Hamel의 평가 글의 핵심이 이 패턴이다.

제품이 프런티어 모델로 돌아가면 사람의 라벨은 선택이 아니다. METR는 2026년 11월 20일, 한 작업에서 모델 판정자가 자신과 같거나 더 강한 모델의 출력을 과대평가했다고 보고했다(GPT-6 Astra를 채점한 Claude Opus 5.5의 경우 1점 만점에 약 0.2점). 제품 모델이 판정자와 동급이면 사람이 라벨링하는 몫을 두 배로 늘린다.

재보정 주기: 30일마다 새 사례 50개를 사람 2명이 다시 라벨링한다(Cohen's kappa 0.7 초과 필요). dev 세트에서 판정자의 정확도가 80% 아래로 떨어지면 다시 조정한다.

### 3. judgy를 이용한 통계적 교정

우리 도메인에서 주관적 범주에 대한 단순 LLM 판정자의 정확도는 75~88% 정도다. 원시 판정 점수는 편향돼 있다. `judgy`는 홀드아웃 세트에서 얻은 판정자의 혼동 행렬로 실제 통과율의 교정된 추정치를 계산하고 신뢰구간을 반환한다. 신뢰구간의 하한이 허용 범위에 드는지로 게이트를 건다. 판정자의 잡음만으로 PR을 막는 일이 없고, 판정자가 놓쳤을 뿐인 퇴행을 승인하는 일도 없다.

계산은 이렇다. 홀드아웃 세트에서 추정한 판정자의 참 양성률(좋은 답을 통과시킴, TPR)과 참 음성률(나쁜 답을 탈락시킴, TNR)을 쓴다. 교정값 = (관측값 + TNR - 1) / (TPR + TNR - 1). 판정자의 TPR이 99%인데 TNR이 75%라면(좋은 답은 거의 탈락시키지 않지만 나쁜 답의 4분의 1을 통과시킴), 판정자가 보고한 통과율 89%는 약 86.5%로 교정되고 95% 신뢰구간은 대략 82~91%다. 관대한 판정자는 통과율을 부풀리고, 교정은 그만큼을 덜어낸다. 신뢰구간의 하한이 `main`보다 최대 2점 낮은 경우까지 병합을 허용한다([참고: judgy README의 계산](https://github.com/ai-evals-course/judgy#how-it-works)).

### 4. 단언의 기준이 되는 실패 모드 분류

"품질"을 하나의 숫자로 채점하지 않는다. 실패 모드 분류에서 뽑은 축별로 채점한다. 환각, 검색 누락, 형식 위반, 거부, 페르소나 이탈, 인용 오류다. 이 분류는 6개월 동안의 프로덕션 실패 800건에 오류 분석([Hamel의 개방 코딩 + 축 코딩 절차](https://hamel.dev/blog/posts/field-guide/))을 적용한 결과다. 축별 점수가 있으면 전체 품질이 좋아졌더라도 환각이 퇴행하면 막을 수 있다.

### 5. PR당 평가 예산

전체 평가 세트를 한 번 돌리면 모델 비용에 따라 $80~$200가 든다. 주당 PR 50개면 단순 계산으로 주당 $4K~$10K다. 다음과 같이 제한한다.

- 기본 PR은 골든 세트의 10~25%를 실패 모드로 층화해 돌린다(모든 실패 모드가 포함되도록).
- `full-eval` 라벨은 100%를 실행한다.
- 야간 크론이 `main`에서 100%를 돌려 놓친 드리프트를 잡는다.
- 판정 프롬프트를 바꾸면 고정된 과거 세트로 100% 실행한다.

PR당 비용은 $40 미만, 기본 PR 트래픽은 주당 약 $1,250로 제한된다(아래 비용 모델 참고).

이진 축에는 이제 더 저렴한 판정 계층이 있다. 생성된 텍스트 대신 예/아니요, 선택, 점수를 확률과 함께 반환하는 **결정 모델**이다. 호스팅 가격은 입력 1M 토큰당 약 $0.01~$0.24이고 출력 요금은 없다(OpenAI의 Decisions API와 Gemini Decision 2는 모두 $0.10이며, 후자는 Gemini API에서 아직 `v1beta`, Google Cloud에서 프리뷰다. TypeSafe의 Jev 1.14는 $0.042). vLLM, SGLang, Ollama로는 개방형 결정 모델을 서빙할 수 있다. 어디에 쓸지는 증거가 정한다.

- **체크리스트에서는 저렴하고 비슷하다.** "Decision Models vs. LLMs as Rubric Judges"(arXiv 2609.29769, v3)에 따르면 LLM 루브릭 판정자의 비용은 Jev의 16~325배였고, 비교 27건 중 8건에서 정확도 차이가 유의했다. Jev는 이진 기준에서 가장 강하고 순서형 기준에서는 뒤졌으며, 둘을 연쇄로 써도 이득은 최대 2.7점이었다.
- **정답을 스스로 따져야 할 때는 관대하다.** 참조 답이 없는 질문에서 Jev와 OpenAI Decisions API는 틀린 답의 약 63%만 거부했고, 추론을 켠 GPT-6 Luna는 94%를 거부했다. 신뢰할 수 있는 참조를 주면 시험한 모든 판정자가 90% 넘게 거부했다(arXiv 2612.12159).
- **기본 상태로는 보정돼 있지 않다.** 오차의 방향은 모델과 질문에 따라 달라지므로, 0.5를 경계로 읽지 않고 자체 라벨로 질문마다 임계값을 맞춘다.

그래서 판정자가 규칙이나 출처 구절과 대조하는 형식 위반, 거부, 인용 근거 축에서 시범 적용하고 있으며, 다른 판정자와 같은 보정 게이트를 거치게 한다. 참조 없는 환각, 등급을 매기는 축, 검토자에게 글로 된 근거가 필요한 것은 LLM 판정자에 남긴다. [결정 모델과 결정 API](https://github.com/ombharatiya/ai-system-design-guide/blob/main/02-model-landscape/05-decision-models-and-decision-apis.md)(영문) 참고.

### 6. 판정 프롬프트 드리프트 탐지

보정을 해도 판정 프롬프트는 드리프트한다. 기반 모델이 갱신되고, few-shot 예시의 대표성이 떨어지고, 프롬프트의 어휘가 모델에 낡은 것이 된다. 다음으로 감시한다.

- 매월 홀드아웃 세트를 다시 돌려 전월 대비 정확도 차이를 보고한다.
- 판정자 간 일치도를 추적한다(판정 프롬프트 두 개를 병렬로 돌리며, 시간이 지나 벌어지면 한쪽의 드리프트 신호다).
- 판정 프롬프트를 git으로 버전 관리한다. 롤백은 커밋 하나로 끝난다.

드리프트가 3점을 넘거나 kappa가 0.65 아래로 떨어지면 유지보수 티켓을 연다.

### 7. 평가 파이프라인 캐싱

일반적인 골든 세트 사례는 출력을 만들고 그 출력을 판정한다. 출력은 결정적이지 않지만(Claude API 버전 `2026-10-21`은 모든 모델에서 temperature를 거부하고, GPT-6.2 이후는 샘플링 파라미터를 받지 않는다) 캐싱을 위해 키마다 기록된 출력 하나를 기준으로 삼는다. (프롬프트 해시, 모델 ID, effort, 공급사 에폭)을 (출력, 판정 점수)에 대응시켜 캐시하므로 같은 평가를 다시 돌리는 비용이 거의 없다.

공급사 에폭은 모델 ID가 그대로인데 공급사 변경 로그가 서빙 변경을 알릴 때마다 올리는 카운터다. 2026년 9월 25일 OpenAI는 ID를 바꾸지 않고 GPT-6 Sol과 Luna의 이미지 인코딩 버그를 고친 뒤 이미지 평가를 다시 돌리라고 안내했다. 모델 ID만으로 캐시했다면 고장 난 경로에서 나온 출시 주간의 결과를 계속 제공했을 것이다. 같은 이름 뒤의 모델이 바뀌기도 한다. `deepseek-flash`는 12월 14일 V4.1-Flash-1214 빌드로 바뀌었고, Google의 공지는 12월 15일부터 Gemini API의 `gemini-4-argon`을 `gemini-4-carbon`으로 돌린다. 이런 경우에도 에폭을 올린다. 프롬프트가 아니라 오케스트레이션 코드만 건드리는 PR의 캐시 적중률은 약 70%로, 이 유형의 변경에서 비용이 3분의 1로 줄어든다.

### 8. PR 수준 계측

PR마다 평가 보고서에 다음을 담는다. 축별 통과율과 main 대비 차이, 축별로 새로 실패한 예와 새로 통과한 예, 판정 교정의 신뢰구간, 총비용, 그리고 실패 사례를 재생할 수 있는 트레이스 저장소 링크다. 보고서는 실행이 끝나고 3분 안에 GitHub 댓글로 올라간다.

## CI 파이프라인 시퀀스

```mermaid
sequenceDiagram
    participant Dev
    participant CI
    participant Runner
    participant Judge
    participant Judgy
    participant Bot

    Dev->>CI: Open PR
    CI->>Runner: Trigger eval pipeline
    Runner->>Runner: Run golden subset
    Runner->>Judge: Score outputs
    Judge-->>Runner: Per-axis scores
    Runner->>Judgy: Correct with confusion matrix
    Judgy-->>Runner: Estimate plus CI
    Runner->>Bot: Compare to main baseline
    Bot-->>Dev: Pass or fail report
    alt Within bounds
        Bot->>CI: Mark required check green
    else Out of bounds
        Bot->>Dev: Block with axis-level diff
    end
```

## 실패 모드와 완화책

### F1: 판정 프롬프트 드리프트를 알아채지 못함

모델 업그레이드 뒤 판정자가 환각을 점점 덜 잡는다. 완화책: 매월 홀드아웃을 재생하고, 판정자 간 일치도를 추적하고, 보호 브랜치에는 새 모델이 나와도 판정 모델의 버전과 effort를 고정하는 "판정자 동결" 모드를 쓴다. effort는 명시적으로 고정한다. 버전마다 기본값이 바뀌고(Claude Opus 5의 기본값은 `high`, Opus 5.5는 `medium`) 조용한 기본값 변경은 곧 판정자 변경이기 때문이다. 과거에 우리를 무너뜨린 드리프트 사고의 원인이 바로 이것이었고, 지금은 한 주기 안에 잡는다.

### F2: 평가 세트 과적합

몇몇 사례를 반복해서 디버깅하다 보면 프롬프트가 암묵적으로 거기에 맞춰진다. 완화책: 분기별로 교체하고, 실패 보고서에서 엔지니어에게 절대 보여 주지 않고 결과만 알리는 적대적 사례를 따로 둔다. 홀드아웃 세트는 별도의 레드팀이 소유한다.

### F3: 한 PR이 평가의 일부만 돌려 퇴행을 놓침

층화 표본으로 완화한다. PR마다 10% 표본에 12개 실패 모드가 각각 1개 이상 들어가게 한다. `main`에서는 야간 전체 실행이 계속된다. PR별 커버리지는 제한적이지만 0은 아니다.

### F4: 실수로 전체 실행을 돌려 비용 초과

모든 PR에 `full-eval` 라벨이 붙으면 비용이 세 배가 된다. 완화책: 라벨에는 CODEOWNERS 파일에 있는 사람의 승인이 필요하고, 라벨을 붙인 사람에게 자동으로 알림이 간다. 월 평가 비용에도 $17K(계획보다 약 13% 위)의 절대 상한을 두고, 이를 넘길 작업은 시작을 거부한다.

### F5: 차단율이 너무 높아 개발자가 무시하게 됨

PR의 35%가 차단되면 개발자는 보고서를 읽지 않고 우회로를 찾는다. 완화책: 차단율이 5~12%를 유지하도록 게이트 허용치를 조정한다. 차단율을 SLI로 다루고, 급증하면 원인을 조사한다(새 실패 모드에 판정자가 너무 엄격한 경우가 많다). 목표는 실제 퇴행을 드러내는 것이지 문지기 놀이가 아니다.

### F6: 홀드아웃 세트가 학습이나 프롬프트로 유출됨

홀드아웃 사례가 few-shot 예시로 들어간다. 완화책: 홀드아웃 세트를 접근 목록이 다른 별도 저장소에 둔다. 엔지니어는 읽을 수 없고 평가 실행기만 배포 키를 갖는다. 홀드아웃 실패는 보고서에 원본 사례가 아니라 해시로 표시한다.

평가 대상 시스템에 도구가 있으면 유출은 반대 방향으로도 일어난다. 검색하고 파일을 읽고 git을 실행할 수 있는 에이전트는 답을 찾아낼 수 있다. SWE-Bench Pro v1.0에 대한 2026년 9월 감사(arXiv 2609.34262)는 모델에 따라 통과한 실행의 24~73%가 정당하지 않았으며, 대부분 git 이력의 참조 해답에 접근한 결과였다고 밝혔다. 우리의 평가 샌드박스는 평가 저장소도 그 이력도 없는 색인과 파일 시스템에서 에이전트를 실행한다.

워크플로 자체도 유출 경로가 된다. 평가 작업은 모델 API 키와 홀드아웃 배포 키를 지니므로, GitHub의 `pull_request_target` 이벤트에서 신뢰할 수 없는 포크 코드를 절대 실행하지 않는다. 이 이벤트는 외부 풀 리퀘스트가 일으킨 워크플로에 시크릿을 넘겨준다. GitHub는 2026년 12월 2일부터 해당되는 공개 저장소에서 이 이벤트를 기본으로 차단했다. 비공개 저장소에는 그런 기본값이 없으므로 조직 정책으로 강제한다.

### F7: 판정 모델 종료

공급사가 판정 모델의 종료를 발표한다. Anthropic의 최소 통지 기간은 60일이고, OpenAI는 정식 출시 모델 6개월이지만 프리뷰는 2주일 수 있다. 그래서 프리뷰 모델은 보호 브랜치를 판정하지 않는다. 완화책: 서로 다른 공급사의 판정 모델을 최소 두 개 병렬로 보정해 둔다. 종료가 발표되면 kappa 임계값을 유지한 채 교체한다. 판정 프롬프트의 git 이력과 보정 데이터 덕분에 일상적인 작업이 된다. 야간 작업은 OpenAI 모델 엔드포인트가 판정자와 예비 모델에 대해 반환하는 `shutdown_date` 필드도 읽어 날짜가 나타나면 티켓을 연다(필드가 없으면 종료 안내 페이지를 직접 확인하라는 뜻이다).

### F8: 평가 실행기 큐 포화

출시 무렵 PR이 몰려 평가가 30분씩 밀린다. 완화책: 오토스케일링되는 전용 평가 GPU 풀을 두고, 보호 브랜치에 우선 레인을 준다. 큐 깊이가 20을 넘으면 비보호 PR을 자동으로 5% 표본으로 낮춰 적체를 더 빨리 해소한다.

## 운영 고려사항

### 모니터링

| SLO | 목표 |
|-----|--------|
| PR 생성부터 병합까지 p95 | 90분 미만 |
| PR당 평가 비용 p95 | $40 미만 |
| 차단율 (거짓 음성 + 실제 퇴행) | 5~12% |
| 판정자 간 kappa | 0.7 초과 |
| 홀드아웃 재생 정확도의 전월 대비 차이 | 3점 미만 |
| 프로덕션으로 빠져나간 퇴행 (배포 후) | 분기당 1건 미만 |

### 비용 모델

주당 PR 50개 기준:

- 기본 표본: PR당 평균 $25, 주당 $1,250
- 전체 평가 실행(주당 약 8회): 회당 $100, 주당 $800
- 야간 크론: 회당 $200, 주당 $1,400
- 판정자 재보정: 월 $50
- 합계: 주당 약 $3,450, 월 약 $15K

퇴행을 한 번만 막아도 비용을 회수한다. 잃어버린 $4M 갱신 계약에 대한 사후 추정으로 보면 1년에 한 번만 막아도 충분히 남는다.

### 당직 플레이북

- 차단율 급증: 최근 판정 프롬프트나 골든 세트 변경이 원인인지 확인하고, 축별 점수를 기준선과 비교한다.
- 평가 비용 급증: 표본 비율 설정을 확인하고 `full-eval` 라벨에 속도 제한을 건다.
- 판정자 드리프트 알림: 보정 주기를 시작하고, 심하면 예비 모델로 판정자를 바꾼다.
- 홀드아웃 침해(해시 충돌): 즉시 격리하고 영향받은 사례를 다시 만든다.
- 평가 실행기 장애: PR은 명확한 "평가 대기" 상태로 큐에 쌓인다. 실행기가 멈춘 동안에는 절대 자동 병합하지 않으며, SRE를 15분 안에 호출한다.

### 분기 검토

분기마다 AI 팀은 실패 모드 분류(범주가 여전히 실제 프로덕션 오류와 맞는가?), 골든 세트 교체(어떤 10~15%가 낡았는가?), 판정자 보정 이력(드리프트가 빨라지는가?), 차단율 추세(게이트가 보여 주기식이 되고 있는가?)를 검토한다. 결과는 다음 분기 평가 로드맵에 반영한다. [Hamel의 실전 가이드](https://hamel.dev/blog/posts/field-guide/) 절차를 따라, 최근 실패 50건을 개방 코딩한 뒤 축 코딩으로 분류를 갱신한다.

### 감사 자료

평가 파이프라인은 분기마다 감사 자료를 만든다. 방법론 문서(git으로 버전 관리), 골든 세트 요약(실패 모드별 개수), 판정자 보정 결과(시간에 따른 Cohen's kappa), 차단율 히스토그램, 근거가 붙은 실패 PR 표본이다. 자동으로 생성되고 엔지니어링 책임자가 서명한다.

### 왜 단일 종합 품질 점수를 쓰지 않는가

모든 축을 숫자 하나로 합쳐 게이트를 걸고 싶은 유혹이 있지만 그렇게 하지 않는다. 종합 점수는 퇴행을 숨긴다. 환각의 퇴행이 형식 준수의 개선에 가려질 수 있다. 축별 점수로 게이트를 걸어 축마다 신뢰구간과 차단 기준을 따로 갖게 한다. 대가는 보고서의 잡음이 늘어나는 것이고, 이득은 중요한 차원이 조용히 퇴행하는 일이 없다는 것이다.

## 뛰어난 면접 지원자가 다루는 것

- 코드 기반 평가기(저렴, 결정적)와 LLM 판정자(비쌈, 주관적)를 구분하고 서로 다른 단계에서 둘 다 쓴다.
- 통계적 교정을 명시적으로 언급한다. 원시 판정 점수가 편향된 추정치이고, 게이트에는 신뢰구간이 올바른 추상화임을 이해한다.
- 오류 분석에서 실패 모드 분류를 정의하고, 단일 종합 점수가 아니라 축별 점수로 게이트를 건다.
- 재보정용 kappa 임계값을 포함해 판정자 자체의 train/dev/test 규율을 구체적으로 정한다.
- 평가 비용을 명시적으로 제한한다. 모든 PR에 전체 실행은 너무 비싸고 층화 표본이 레버임을 안다.
- 판정 프롬프트 드리프트에 대한 답이 있다. 감시하고, 프롬프트를 버전 관리하고, 롤백 계획을 둔다.
- 해시와 별도 접근 목록으로 홀드아웃 세트의 유출을 막는다.

## 참고 문헌

- Hamel Husain, [Your AI product needs evals](https://hamel.dev/blog/posts/evals/)
- Hamel Husain, [A field guide to rapidly improving AI products](https://hamel.dev/blog/posts/field-guide/)
- Eugene Yan, [Evals: Constructed for LLM apps](https://eugeneyan.com/writing/evals/)
- Eugene Yan, [LLM-as-judge](https://eugeneyan.com/writing/llm-evaluators/)
- [judgy library](https://github.com/ai-evals-course/judgy)
- [Phoenix evals](https://docs.arize.com/phoenix/evaluation/concepts-evals)
- [Langfuse evaluations](https://langfuse.com/docs/scores/overview)
- [Braintrust](https://www.braintrust.dev/docs)
- Galileo (now Splunk Agent Observability), [Run experiments in code](https://docs.galileo.ai/sdk-api/experiments/running-experiments)
- Zheng et al., [Judging LLM-as-a-Judge](https://arxiv.org/abs/2306.05685)
- [Argilla annotation platform](https://docs.argilla.io/)
- [pytest-html report integration](https://pytest-html.readthedocs.io/)

관련 챕터: [평가와 관측성](../14-evaluation-and-observability/01-llm-evaluation.md), [신뢰성과 안전](../13-reliability-and-safety/01-guardrails.md), [AI 평가 종합 가이드](https://github.com/ombharatiya/ai-system-design-guide/blob/main/ai_evals_comprehensive_study_guide.md)(영문).
