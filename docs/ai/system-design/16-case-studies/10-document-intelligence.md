---
title: "사례 연구: 문서 인텔리전스 파이프라인"
sidebar_position: 10
description: 월 5만 건의 계약서에서 핵심 조건을 추출하는 파이프라인 — 파싱 VLM과 프런티어 VLM의 계층형 라우팅, 병렬 추출기, 필드 간 검증, 파서 보안, 200쪽 문서 처리, 비용 분해.
---

:::info[출처 · 라이선스]
이 문서는 Om Bharatiya의 [AI System Design Guide](https://github.com/ombharatiya/ai-system-design-guide/blob/main/16-case-studies/10-document-intelligence.md)(MIT License, © 2026 Om Bharatiya)를 한국어로 옮긴 **비공식 번역본**입니다. 번역·편집 책임은 SecureNomad에 있습니다. 전체 안내는 [소개 · 출처 · 라이선스](../index.md)를 참고하세요. 번역 기준: 원문 커밋 `f0d75cc`(2026-12-23).
:::

:::note[번역 주]
원문은 외부 자료로, 제품명·모델명·버전·가격·수치는 원문 표기를 유지합니다. 코드·머메이드·다이어그램은 원문 그대로 둡니다.
:::

# 사례 연구: 문서 인텔리전스 파이프라인

## 문제

리걸테크 회사가 **월 50,000건의 계약서**를 처리해 핵심 조건(당사자, 날짜, 의무, 해지 조항)을 추출하고 검색 가능한 데이터베이스에 넣어야 한다.

**면접에서 주어진 제약:**
- 문서 길이 2~200쪽
- 스캔 PDF와 네이티브 디지털 문서 혼재
- 다국어 (영어, 독일어, 프랑스어, 스페인어)
- 추출 정확도: 핵심 필드 95% 이상
- 비용 목표: 문서당 $0.50 미만

---

## 면접 질문

> "100쪽짜리 계약서 PDF를 받아 당사자, 발효일, 해지 조건, 지급 조건 같은 구조화된 데이터를 JSON으로 추출하는 파이프라인을 설계하라."

---

## 솔루션 아키텍처

```mermaid
flowchart TB
    subgraph Intake["Document Intake"]
        PDF[Contract PDF] --> CLASSIFY{Native or Scanned?}
        CLASSIFY -->|Native| PARSE[PyMuPDF Parser]
        CLASSIFY -->|Scanned| OCR[Parsing VLM<br/>all scanned pages]
        OCR -->|hard pages: stamps,<br/>handwriting, broken tables| VLM[Frontier VLM<br/>Gemini 4 Hydrogen]
    end

    subgraph Structure["Structure Recovery"]
        PARSE --> MARKDOWN[Markdown Conversion]
        OCR --> MARKDOWN
        VLM --> MARKDOWN
        MARKDOWN --> SECTION[Section Detection<br/>Headers, Clauses]
    end

    subgraph Extract["Extraction Layer"]
        SECTION --> PARALLEL{{"Parallel Extractors"}}
        PARALLEL --> E1[Parties Extractor]
        PARALLEL --> E2[Dates Extractor]
        PARALLEL --> E3[Obligations Extractor]
        PARALLEL --> E4[Termination Extractor]
    end

    subgraph Validate["Validation"]
        E1 --> MERGE[Merge Results]
        E2 --> MERGE
        E3 --> MERGE
        E4 --> MERGE
        MERGE --> VALIDATE[Cross-Field Validation]
        VALIDATE --> OUTPUT[Structured JSON]
    end
```

---

## 핵심 설계 결정

### 1. 계층형 파싱: 모든 페이지는 파싱 VLM, 어려운 페이지는 프런티어 VLM

**답:** 스캔한 계약서에는 도장, 손글씨 메모, 복잡한 레이아웃(표, 다단)이 흔하다. 전통적 OCR(Tesseract)은 깨진 출력을 낸다. 비전-언어 모델은 레이아웃을 "보고" 표가 보존된 깔끔한 Markdown을 만든다. 2026년의 선택지는 더 이상 OCR 대 프런티어 모델이 아니다. 그 사이에 특화된 파싱 VLM이 있어 읽기 순서와 경계 상자를 반환하며, 비용은 프런티어 호출의 일부에 불과하다.

| 방법 | 100쪽 스캔 계약서 | 100쪽당 비용 | 벤치마크 신호 |
|--------|---------------------------|--------------------|------------------|
| Tesseract | 잡음 많음, 표 깨짐 | 약 $0.02 (CPU) | 레이아웃에서 경쟁력 없음 |
| AWS Textract | 텍스트는 나아지지만 레이아웃은 여전히 어려움 | 약 $0.15 | ParseBench 53.3 (Cohere 실행) |
| 파싱 VLM, API (Cohere parse-v5.0) | HTML 표가 들어간 Markdown, 또는 경계 상자가 있는 블록 | $0.15 (1,000쪽당 $1.50) | ParseBench 79.2 (공급사 실행) |
| 파싱 VLM, 자체 호스팅 (MinerU 4.4, PaddleOCR-VL-1.8, NVIDIA Nemotron 3.5 Parse) | 읽기 순서, 레이아웃 클래스, 경계 상자 | GPU 시간만 | Nemotron 3.5 Parse(2026년 10월 17일, 약 0.63B, OpenMDW-1.1): ParseBench 단일 패스 72.74, 삼중 패스 75.20, Nemotron Parse 2.0은 63.91(NVIDIA 실행. Cohere와 실행 환경이 달라 위 행과 비교 불가). PaddleOCR-VL-1.8(2026년 12월 3일): OmniDocBench v1.6에서 97.44%(공급사 발표). 라이선스를 각각 확인할 것(예: jina-ocr-v1은 CC BY-NC) |
| 프런티어 VLM (Gemini 4 Hydrogen, $1.50 / $7.50) | 깔끔한 Markdown. 도장과 손글씨에 가장 강한 폴백 | 약 $0.86 (Gemini 3.8 Flash는 2026년 12월 31일까지 그 절반, 이후 동일) | 프런티어 VLM의 ParseBench: GPT-5.5 84.4, Gemini 3.5 Flash 81.8(Cohere 실행. 현재 모델은 미등재) |

프런티어 행은 [OCR과 레이아웃 챕터](../10-document-processing/01-ocr-and-layout.md)와 같은 페이지당 가정을 쓴다. 추론 토큰을 빼고 입력 약 1.7K 토큰(페이지 이미지와 프롬프트), 출력 약 800토큰이다. 100쪽 스캔의 모든 페이지를 프런티어 모델로 돌리면 추출을 시작하기도 전에 $0.50 예산을 넘긴다. 그래서 파이프라인이 라우팅한다. 스캔 페이지는 모두 파싱 VLM을 거치고, 신뢰도가 낮거나 레이아웃 검사에 실패한 약 15%의 페이지(도장, 손글씨, 깨진 표)만 프런티어 VLM으로 올린다. MinerU 4.x는 같은 발상을 파서에 내장해, 디지털 PDF용 모델 없는 추출부터 어려운 문서용 "advanced" 티어까지 네 단계 품질을 제공한다.

자체 호스팅 행의 NVIDIA 실행 Nemotron 수치를 빼면 여기의 ParseBench 수치는 모두 Cohere의 출시 글(공급사 실행)에서 나왔다. 따라서 프런티어 VLM과 Cohere Parse의 3~5점 차이는 참고로만 보고 자체 계약서로 다시 측정한다. Nemotron 3.5 Parse는 라우터가 쓸 수 있는 조절 장치도 더한다. 단일·이중·삼중 패스로 GPU 시간과 정확도를 맞바꾸며, Docling은 v2.141.0부터 이를 지원한다(2.154.0 이상을 쓸 것, 아래 참고).

파서 워커는 비용 항목일 뿐 아니라 공격 표면이다. Reducto의 자체 호스팅 릴리스 v1.12.21(2026년 10월 29일)에는 보안 권고가 실렸다. 파드가 클라우드 인스턴스 메타데이터 서비스에 접근할 수 있는 노드에서는, 신뢰할 수 없는 Office 파일을 LibreOffice로 파싱할 때 노드의 인스턴스 역할에 닿을 수 있었다. 이 파이프라인의 계약서는 모두 신뢰할 수 없는 입력이므로, 파서 워커는 메타데이터 접근 없이(IMDSv2 홉 제한 1, 또는 네임스페이스에서 169.254.169.254 차단) 노드 역할도 없이 실행한다. 이후 두 사례가 더 나왔다. 2.154.0 이전 Docling은 작업 폴더의 `.env` 파일을 읽어, 신뢰할 수 없는 폴더가 프로그램을 실행할 수 있었다(GHSA-73f3-fm24-hwwp, 높음). 그리고 파서 이미지는 오래된 엔진을 함께 묶어 배포한다. PaddleOCR 3.8.0은 vLLM 0.19.0을 담고 있고 MinerU 4.4.0은 vLLM을 0.31.0 미만으로 고정하는데, 둘 다 보안 하한선 0.35.0에 크게 못 미친다. 파서 서비스는 신뢰할 수 없는 클라이언트가 닿을 수 있는 네트워크에 두지 않는다.

### 2. 병렬 추출기 대 단일 패스

**답:** 모든 필드를 한 번에 요구하는 프롬프트는 특화된 추출기보다 결과가 나쁘다. 추출기마다 초점을 좁힌 프롬프트와 스키마를 둔다.

```python
parties_schema = {
    "type": "object",
    "properties": {
        "party_a": {"type": "object", "properties": {
            "name": {"type": "string"},
            "role": {"type": "string"},
            "address": {"type": "string"}
        }},
        "party_b": {"type": "object", "properties": {...}}
    }
}

# Each extractor runs in parallel
async def extract_all(document: str):
    results = await asyncio.gather(
        extract_parties(document, parties_schema),
        extract_dates(document, dates_schema),
        extract_obligations(document, obligations_schema),
        extract_termination(document, termination_schema)
    )
    return merge_results(results)
```

### 3. 필드 간 검증

**답:** 추출 오류는 불일치로 드러나는 경우가 많다.
- `effective_date`가 `termination_date`보다 늦으면 무언가 잘못됐다
- `party_a` 이름이 `obligations`에 다른 철자로 나오면 검토 대상으로 플래그한다
- `payment_amount`는 추출됐는데 `payment_frequency`가 null이면 불완전하다

---

## 200쪽 문서 처리

컨텍스트 윈도 문제는 이렇게 푼다.

```mermaid
flowchart LR
    subgraph Chunking["Smart Chunking"]
        DOC[200-page Contract] --> DETECT[Section Detector]
        DETECT --> SECTIONS[Logical Sections<br/>Recitals, Terms, Exhibits]
    end

    subgraph Process["Selective Processing"]
        SECTIONS --> FILTER{Relevant Section?}
        FILTER -->|Yes| EXTRACT[Extract Fields]
        FILTER -->|No| SKIP[Skip / Store Reference]
    end

    subgraph Merge["Result Assembly"]
        EXTRACT --> RESULTS[Partial Results]
        SKIP --> REFS[Section References]
        RESULTS --> FINAL[Final JSON]
        REFS --> FINAL
    end
```

**핵심 통찰:** 200쪽 전부에 추출할 필드가 있는 것은 아니다. 별첨(첨부된 원본 문서)은 처리하지 않고 참조로 저장한다. "Terms and Conditions" 절은 문서의 80%를 차지하는 경우가 많지만 핵심 필드도 대부분 여기에 있다.

---

## 다국어 처리

독일어 계약서는 영어 계약서와 구조가 다르다. 언어별 추출기를 유지한다.

```python
EXTRACTORS = {
    "en": {
        "parties": EnglishPartiesExtractor(),
        "dates": StandardDatesExtractor(),
        "termination": EnglishTerminationExtractor()
    },
    "de": {
        "parties": GermanPartiesExtractor(),  # Handles "GmbH", "AG" patterns
        "dates": GermanDatesExtractor(),       # DD.MM.YYYY format
        "termination": GermanTerminationExtractor()  # "Kündigung" patterns
    }
}
```

---

## 비용 분해

2026년 12월 정가 기준이다.

| 단계 | 100쪽 문서당 비용 |
|-------|----------------------|
| 파싱, 스캔 문서만: 모든 페이지에 파싱 VLM($0.15), 어려운 약 15쪽에 Gemini 4 Hydrogen(약 $0.13) | $0.28 |
| 절 탐지 (GPT-6 Luna, 입력 약 50K 토큰) | $0.01 |
| 필드 추출 (GPT-6 Luna 4개 병렬, 문서의 약 10%는 신뢰도 낮은 필드를 $2 / $10 모델로 올림) | $0.03 |
| 검증 | $0.01 |
| **합계 (스캔)** | **$0.33** |
| **합계 (네이티브 PDF)** | **$0.05** |

평균(네이티브 60%, 스캔 40%)은 **문서당 약 $0.16**으로 목표 $0.50보다 낮다. 스캔 경로는 네이티브 경로보다 약 6.5배 비싸고 그 대부분이 파싱이다. 따라서 가장 저렴한 레버는 가능한 한 원본 시스템에서 네이티브 PDF를 받는 것이다.

---

## 면접 후속 질문

**Q: 추출 신뢰도가 낮으면?**

A: 필드마다 신뢰도 점수를 출력한다. 0.8 미만인 필드는 사람의 검토 대상으로 플래그한다. UI는 "검토 큐"를 보여 주고, 사람은 문서 전체가 아니라 불확실한 필드만 확인한다. 사람의 작업이 문서당 평균 30초로 줄어든다. 추출된 필드에는 출처 위치(쪽 번호와 파서의 블록 ID, 경계 상자)도 붙으므로 검토자는 조항을 찾아 헤매지 않고 강조 표시된 조항을 바로 본다. 이제 파서가 이런 위치 정보를 직접 내보낸다. 예를 들어 MinerU는 검증 가능한 인용을 위한 안정적인 쪽·블록 참조를 반환한다.

**Q: 레이아웃이 표준과 다른 계약서는?**

A: 알려진 계약서 템플릿의 "레이아웃 라이브러리"를 유지한다. 절 탐지기는 먼저 알려진 템플릿과 대조하고, 일치하는 것이 없으면 휴리스틱 탐지(번호가 붙은 절, 대문자 제목 등)로 넘어간다. 알 수 없는 레이아웃은 플래그하고, 사람이 검토한 뒤 라이브러리에 추가한다.

**Q: 핵심 용어가 별첨에 정의된 계약서는?**

A: 상호 참조("Exhibit A에 정의된 대로")를 탐지해 해소한다. 본문이 별첨을 참조하면 추출 프롬프트에 해당 별첨 내용을 포함한다. 답이 첨부에 있는데 "null"로 추출되는 일을 막는다.

---

## 면접용 핵심 정리

1. **난이도에 따라 페이지를 라우팅한다**: 레이아웃에서는 파싱 VLM이 전통적 OCR을 이기며, 어려운 페이지에만 프런티어 VLM이 필요하다
2. **병렬 특화 추출기가 단일 패스보다 낫다**: 구조화된 추출에서 그렇다
3. **필드 간 검증이 추출 오류를 잡는다**: 데이터베이스에 닿기 전에 걸러낸다
4. **모든 페이지를 처리할 필요는 없다**: 관련 절을 탐지하고 별첨은 건너뛴다

---

*관련 챕터: [OCR과 레이아웃](../10-document-processing/01-ocr-and-layout.md), [구조화된 생성](../05-prompting-and-context/06-structured-generation.md)*
