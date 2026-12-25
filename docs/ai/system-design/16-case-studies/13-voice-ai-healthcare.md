---
title: "사례 연구: 의료용 음성 AI 어시스턴트"
sidebar_position: 13
description: 간호사의 진료 기록을 돕는 음성 AI — HIPAA와 BAA, 클라우드·온프레미스 ASR 선택, 화자 분리, 의료 NER, 침묵 구간 환각 방지, FHIR 연동, 지연 예산, 성과 측정.
---

:::info[출처 · 라이선스]
이 문서는 Om Bharatiya의 [AI System Design Guide](https://github.com/ombharatiya/ai-system-design-guide/blob/main/16-case-studies/13-voice-ai-healthcare.md)(MIT License, © 2026 Om Bharatiya)를 한국어로 옮긴 **비공식 번역본**입니다. 번역·편집 책임은 SecureNomad에 있습니다. 전체 안내는 [소개 · 출처 · 라이선스](../index.md)를 참고하세요. 번역 기준: 원문 커밋 `f0d75cc`(2026-12-23).
:::

:::note[번역 주]
원문은 외부 자료로, 제품명·모델명·버전·가격·수치는 원문 표기를 유지합니다. 코드·머메이드·다이어그램은 원문 그대로 둡니다.
:::

# 사례 연구: 의료용 음성 AI 어시스턴트

## 문제

병원 네트워크가 간호사의 환자 진료 기록을 돕는 **음성 기반 AI 어시스턴트**를 원한다. 간호사가 자연스럽게 말하면 AI가 실시간 전사를 보여 주고 검토용 구조화된 임상 노트를 만든다.

**면접에서 주어진 제약:**
- HIPAA 준수 (PHI 처리)
- 시끄러운 병원 환경에서 동작
- 실시간 전사 (지연 500ms 미만)
- 의학 용어를 정확히 사용해야 함
- 기존 EHR(Epic 또는 이전 이름이 Cerner인 Oracle Health)과 통합
- 녹음에 대한 환자 동의, 주법이 요구하는 경우 AI 사용 고지 (텍사스는 2026년 1월 1일부터 의료 제공자에게 AI 사용 고지를 요구)

이것이 **앰비언트 스크라이브(ambient scribe)** 패턴이며 이제 주류 제품군이다. EHR 공급사가 직접 내장하고 있고(Epic의 AI Charting), 발표된 성과 연구가 현실적인 기대치를 알려 준다(아래 "성공 측정" 절 참고).

---

## 면접 질문

> "환자 방문 중에 간호사가 말을 걸 수 있고 EHR에 구조화된 임상 노트를 생성하는 음성 어시스턴트를 설계하라."

---

## 솔루션 아키텍처

```mermaid
flowchart TB
    subgraph Capture["Audio Capture"]
        MIC[Nurse's Device] --> VAD[Voice Activity Detection<br/>silence never reaches ASR]
        VAD --> STREAM[Audio Stream]
    end

    subgraph Transcription["Real-Time Transcription"]
        STREAM --> ASR[Streaming Medical ASR<br/>BAA cloud or on-prem]
        ASR --> RAW[Live Transcript<br/>with word confidences]
    end

    subgraph Processing["Clinical Processing (after the encounter)"]
        RAW --> DIARIZE[Speaker Diarization<br/>Nurse vs Patient]
        DIARIZE --> NER[Medical NER<br/>Symptoms, Meds, Vitals]
        NER --> STRUCTURE[Note Structurer<br/>LLM under BAA, structured outputs]
        STRUCTURE --> CHECK[Grounding and<br/>Completeness Checks]
    end

    subgraph Output["EHR Integration"]
        CHECK --> REVIEW[Nurse Review Screen]
        REVIEW --> APPROVE{Approved?}
        APPROVE -->|Yes| EHR[(Epic / Oracle Health<br/>via FHIR)]
        APPROVE -->|Edit| EDIT[Nurse Edits]
        EDIT --> EHR
        EDIT --> DIFF[(Draft-to-Signed Diff<br/>quality signal)]
    end
```

---

## 핵심 설계 결정

### 1. ASR을 어디서 실행하는가: BAA 아래의 클라우드, 또는 온프레미스

**답:** HIPAA는 온프레미스 처리를 요구하지 않는다. 안전장치와 함께, PHI를 다루는 모든 공급사와의 **업무 제휴 계약(BAA)** 체결을 요구한다. 상용 앰비언트 스크라이브는 대부분 클라우드로 제공된다. 따라서 선택은 합법성이 아니라 병원 정책, 병동의 연결 상태, 비용, 정확도에 달려 있다.

| 옵션 | 예 | HIPAA 태세 | 비용 | 주의할 점 |
|--------|----------|---------------|------|-----------|
| BAA 아래의 클라우드 스트리밍 STT | OpenAI `gpt-live-transcribe`(분당 $0.017). AssemblyAI `assemblyai-stt-3-7-realtime`(시간당 $0.30, 2026년 11월 18일. 회의·통화·자막용이며, 시간당 $0.45인 `-agent` 변형은 턴 전환에 맞춰 튜닝됨). ElevenLabs Scribe v3 Live(셀프서비스 시간당 $0.22) | BAA와 무보존. OpenAI의 파일 전사 엔드포인트는 데이터를 보존하지 않지만 스트리밍은 별도의 Realtime 엔드포인트에서 실행되므로 보존 여부를 확인한다. ElevenLabs는 셀프서비스 가격이 적용되지 않는 Enterprise에서만 BAA를 체결하며 무보존을 요구한다 | 분 단위, GPU 불필요 | 정확히 그 엔드포인트가 BAA 범위인지 확인한다. 스트리밍 가림 처리에 빈틈이 있다(AssemblyAI는 최종 턴만 가리고 오디오는 가리지 않음). AssemblyAI Universal-3.5 Pro Realtime은 2027년 2월 1일 종료 전에 이전한다 |
| 의료 특화 클라우드 STT | ElevenLabs `scribe_v3_live_medical`(실시간, 2026년 11월 23일, ElevenAgents 안에서 `turn_v3` 턴 모델에 묶임) 또는 Scribe v2 Medical(배치). Deepgram `nova-3-medical`(임상), 약품명이 많은 워크플로에는 `nova-3-pharma`(2026년 9월 17일). AssemblyAI Medical Mode(`"domain": "medical-v1"`, Universal-3.6 Pro Realtime에 시간당 +$0.15, 누락되는 임상 엔티티 약 20% 감소, 공급사 발표. 3.7 모델에서의 제공 여부는 확인 필요) | 동일한 BAA 요구사항 | 분 단위 | 임상 어휘가 더 낫다. 자체 병동 녹음으로 검증한다 |
| 온프레미스 스트리밍 모델 | NVIDIA `nemotron-3.5-asr-streaming-0.6b`(OpenMDW 라이선스, 상업적 사용 허용. 청크 크기 80~1,120ms 선택 가능) | 오디오가 네트워크를 벗어나지 않음 | GPU 서버와 운영 비용. 활용률이 높을 때만 저렴함 | 업데이트, 확장, 장애 조치, 정확도 평가를 직접 책임진다. 완성된 녹음을 두 번째로 처리할 때는 Cohere Transcribe 2(Apache 2.0, 2026년 12월 7일)가 파일 전체를 다루는 개방형 선택지다 |

**이 설계의 선택:** 기본은 무보존 조건의 BAA 아래 의료 특화 클라우드 STT다. 보안 정책이 오디오 반출을 금지하거나 병동 연결이 불안정한 곳에는 온프레미스 스트리밍 모델을 쓴다. 둘 다 하나의 인터페이스 뒤에 두어 파이프라인의 나머지를 건드리지 않고 사이트별로 전환할 수 있다. 온프레미스 모델의 청크 크기가 지연 조절 장치다. 작을수록 지연이 줄고 정확도를 잃는다. 환자 오디오는 수십 년 동안 민감하므로, 공급사 점검표에서 BAA 옆에 양자내성 TLS 지원을 넣는다. [AI 스택 패치와 안전한 기본값](https://github.com/ombharatiya/ai-system-design-guide/blob/main/12-security-and-access/03-patching-and-secure-defaults.md)(영문) 참고.

**왜 로컬 GPU의 Whisper Large v3가 아닌가.** 몇 년 전에는 이 설계의 기본값이었지만 지금은 이유가 있다.

- 네이티브 스트리밍이 아니어서 500ms 전사 예산을 맞추려면 청크로 나누는 우회책이 필요하다.
- 이제 정확도에서 개방형 모델에 뒤진다. Open ASR Leaderboard(2026년 10월 스냅샷) 평균 WER이 5.78%로, Qwen3-ASR-1.7B의 4.31%, parakeet-tdt-0.6b-v2의 4.70%보다 높다.
- **침묵 구간에서 환각을 일으킨다**. Careless Whisper 연구(FAccT 2024)는 전사의 약 1%에서 완전히 지어낸 구절을 발견했고, 그중 38%가 유해했으며, 말하지 않는 구간이 긴 화자에게 더 많이 나타났다. 임상 진료는 간호사가 환자를 살피는 동안의 침묵으로 가득하다.

OpenAI의 호스팅형 Whisper도 사라진다. `whisper-1`은 `gpt-4o-*-transcribe` 모델과 함께 2027년 2월 26일 종료된다(대체 모델: `gpt-transcribe`, `gpt-live-transcribe`).

### 2. 화자 분리: 누가 무엇을 말했는가

**답:** 노트는 "환자가 두통을 호소함"과 "간호사가 환자의 찡그림을 관찰함"을 구분해야 한다. 다음을 쓴다.

```python
# Pyannote for speaker diarization
diarization = pipeline("audio.wav")
# Output: [(0.0, 1.5, "SPEAKER_0"), (1.5, 4.2, "SPEAKER_1"), ...]

# Map speakers based on voice profile
roles = identify_roles(diarization, known_nurse_voiceprint)
# Output: {"SPEAKER_0": "nurse", "SPEAKER_1": "patient"}
```

간호사의 기기는 역할 식별을 위해 설정 시 음성 지문을 등록한다. 음성 지문은 일리노이 BIPA와 텍사스 법에서 **생체 식별자**이므로, 등록에는 서면 동의, 보존 일정, 간호사 퇴사 시 삭제가 필요하다. 환자는 절대 등록하지 않는다. 공급사의 내장 화자 분리를 쓴다면 수명 주기를 확인한다. OpenAI의 `gpt-4o-transcribe-diarize`는 2027년 2월 26일 종료된다.

### 3. 구조화된 추출을 위한 의료 NER

**답:** 산문만이 아니라 구조화된 데이터가 필요하다. 의료 NER은 다음을 추출한다.

```mermaid
flowchart LR
    TRANSCRIPT["Patient says she has had<br/>a headache for 3 days,<br/>took Tylenol 500mg twice"]
    
    TRANSCRIPT --> NER[Medical NER]
    
    NER --> SYMPTOMS[Symptoms:<br/>headache, 3 days duration]
    NER --> MEDS[Medications:<br/>Tylenol 500mg, 2 doses]
    NER --> VITALS[Vitals: None mentioned]
```

NER에는 LLM이 아니라 파인튜닝한 BioBERT 모델을 쓴다. NER은 빠르고 결정적이어야 하기 때문이다.

---

## 시끄러운 환경 처리

병원은 시끄럽고, 위험한 실패는 뭉개진 단어가 아니라 아무도 말하지 않은 문장이 확신에 차서 나오는 것이다. 여러 전략을 함께 쓴다.

1. **지향성 마이크**: 간호사 기기의 마이크가 가까운 말소리에 집중한다
2. **VAD 게이팅**: 침묵과 비음성은 ASR에 닿지 않는다. 지어낸 구절이 몰리는 긴 침묵을 모델에서 떼어 놓는다
3. **화자 격리**: 배경 음성을 억제해 옆 침대의 대화가 노트에 들어가지 않게 한다(예: AssemblyAI의 Voice Focus는 시간당 $0.10 추가)
4. **신뢰도 임계값**: ASR 신뢰도가 &lt;0.7이면 추측하지 않고 해당 구간을 간호사 검토 대상으로 플래그한다
5. **어휘 편향**: 의학 용어와 병동의 의약품 목록을 ASR에 핵심 용어로 전달한다(예: Google의 `gemini-transcribe-1`은 1,000개 용어의 어휘를 받는다)

---

## 구조화된 노트 형식

LLM은 SOAP 형식의 노트를 만든다.

```python
note_prompt = f"""
Generate a clinical SOAP note from this encounter transcript.

Transcript:
{transcript_with_speakers}

Extracted entities:
- Symptoms: {symptoms}
- Medications: {medications}
- Vitals: {vitals}

Output format:
S (Subjective): Patient's reported symptoms
O (Objective): Nurse's observations and measurements
A (Assessment): Clinical impression
P (Plan): Next steps, orders
"""
```

산문을 파싱하지 말고 공급사의 구조화된 출력으로 JSON 스키마에 맞춰 생성한다. 검토 전에는 **근거 검사**를 실행한다. 초안의 모든 임상 진술은 전사 구간을 가리켜야 하고, 근거가 없는 진술은 검토 화면에서 강조 표시한다. 노트 모델은 ASR과 같은 BAA·무보존 조건으로 실행한다. 그래서 Claude Fable 5.2는 여기에 쓸 수 없다. 30일 보존을 요구하고, 이를 우회하는 Enterprise Frontier Safeguards 경로는 HIPAA 대상이 아니다. 노트 구조화에는 어차피 Opus나 Sonnet급 모델이면 충분하다. 호스팅 모델 라인은 한 해에도 몇 번씩 바뀌므로 모델 이름은 설정으로 둔다.

---

## EHR 통합 (FHIR)

출력은 EHR이 읽을 수 있는 형식이어야 한다.

```json
{
  "resourceType": "DocumentReference",
  "status": "current",
  "type": {
    "coding": [{"system": "http://loinc.org", "code": "34746-8", "display": "Nurse note"}]
  },
  "subject": {"reference": "Patient/12345"},
  "author": [{"reference": "Practitioner/nurse789"}],
  "content": [{
    "attachment": {
      "contentType": "text/plain",
      "data": "base64-encoded-soap-note"
    }
  }],
  "context": {
    "encounter": {"reference": "Encounter/visit456"}
  }
}
```

---

## 지연 예산

제약에는 "실시간"이라고 되어 있지만 실시간이어야 하는 경로는 하나뿐이다. 예산을 나누는 것이 스태프급 엔지니어다운 판단이다.

| 경로 | 예산 | 결정 요인 |
|------|--------|--------------|
| 간호사 화면의 실시간 전사 | 부분 결과 500ms 미만 | 스트리밍 STT의 부분 결과. 병동 오디오로 p95를 측정하고 부분 결과와 확정 텍스트를 구분한다. 공급사 수치는 정의가 서로 다른 경우가 많다. AssemblyAI는 Universal-3.6 Pro Realtime의 턴 종료 지연 중앙값을 537ms로, 3.7 에이전트 모델의 최종 전사를 말이 끝난 뒤 86ms로 보고한다(둘 다 공급사 발표, 음성 에이전트 통화 기준). 문장 중간에 멈춘 간호사는 턴을 끝낸 것이 아니므로, 500ms 요구사항은 부분 전사를 기준으로 적는다 |
| 진료 종료 후 초안 노트 준비 | 60초 미만 | 화자 분리, NER, LLM 구조화, 근거 검사를 전체 전사에 한 번 실행 |
| 간호사 검토와 서명 | 사람의 시간 | 모델이 아니라 검토 화면이 병목이다 |

노트를 문장마다 만들지 않고 진료 후 **비동기로** 생성하면, 구조화 단계가 대화 전체(정정, 나중에 잰 활력 징후)를 볼 수 있고 LLM이 지연에 민감한 경로에서 완전히 빠진다.

---

## 성공 측정

**품질: 초안과 서명본의 차이.** 간호사의 모든 수정은 라벨이 붙은 교정이다. SOAP 절별, 병동별, 간호사별 편집 거리를 추적한다. 공급사나 모델을 바꾼 뒤 급증하면 퇴행 경보다. 근거 검사의 미근거 진술 비율과 함께 본다.

**가치는 라이선스 수가 아니라 실제 사용에 달려 있다.** 5개 대학 의료 시스템을 다룬 JAMA 연구(2026년 4월, 업계 보도 요약 기준)에서 앰비언트 스크라이브는 8시간 근무당 기록 시간을 평균 16.0분, 많이 쓰는 사용자(방문의 절반 이상)에서는 27.3분 줄였다. 그러나 도입자 중 많이 쓰는 사용자는 32%뿐이었고, 근무 외 EHR 시간은 유의하게 줄지 않았다. 앞선 JAMA Network Open 연구(2025년 10월, n=263)에서는 30일 뒤 번아웃이 51.9%에서 38.8%로 떨어졌다. 두 연구 모두 입원 병동 간호사가 아니라 외래 의사와 전문 진료 인력을 대상으로 했으므로 직접 측정해야 한다. 근무당 기록 시간, 근무 외 기록, 간호사별 사용량을 본다.

---

## 면접 후속 질문

**Q: 의학 약어와 전문 용어는 어떻게 처리하는가?**

A: 약어(PRN, BID, SOB)를 전체 용어에 대응시키는 맞춤 어휘 목록을 유지한다. 이를 ASR 모델(인식 향상)과 LLM 프롬프트(노트에서 올바르게 풀어 쓰기) 모두에 넣는다.

**Q: 간호사가 문장 중간에 정정하면?**

A: 정정 패턴("아니, 제 말은...", "잠깐, 그게 아니라...")을 탐지해 정정된 내용만 쓴다. 충돌이 있으면 나중 진술을 우선하도록 LLM에 지시한다. 노트를 실시간이 아니라 진료 후에 구조화하는 또 하나의 이유다.

**Q: AI가 중요한 정보를 놓치지 않게 하려면?**

A: 추출된 엔티티가 모두 노트에 들어갔는지 확인하는 "완전성 검사"를 둔다. NER이 "흉통"을 찾았는데 SOAP 노트에 언급이 없으면 간호사 검토 대상으로 플래그한다. 자살 사고, 학대, 그 밖의 의무 신고 사유가 언급되면 에스컬레이션하는 "안전 필수" 탐지기도 실행한다.

**Q: 출시 6개월 뒤, 이 시스템이 안전하고 비용을 들일 가치가 있다는 것을 어떻게 증명하는가?**

A: 안전은 근거 검사의 미근거 진술 비율, 절별 초안-서명본 편집 거리, 서명된 노트 표본을 오디오와 대조하는 월간 인간 감사로 보인다. ASR 환각이 몰리는 긴 침묵이 있는 진료는 더 꼼꼼히 본다. 오디오를 직접 받는 모델로 이 감사를 사전 선별할 수 있다. GPT-6.3 Astra는 최대 20분 녹음을 오디오 입력 시간당 약 $0.58에 받지만, 오디오 입력이 BAA 범위에 드는지 먼저 확인한다. 가치는 근무당 기록 시간과 간호사별 근무 외 기록을 실제 사용 빈도별로 나눠서 본다. 발표된 절감 효과가 많이 쓰는 사용자에게 몰려 있기 때문이다. 사용률이 낮다면 해결책은 더 나은 모델이 아니라 워크플로와 교육이다.

---

## 면접용 핵심 정리

1. **HIPAA는 서버실이 아니라 BAA를 뜻한다**: 무보존 조건의 BAA 아래 클라우드 ASR도 HIPAA를 충족할 수 있고, 온프레미스는 정책이나 연결 상태에 따른 선택이다
2. **침묵은 위험 요소다**: 음성 모델은 침묵 구간에서 환각을 일으키므로 VAD로 ASR을 게이팅한다
3. **화자 분리는 필수다**: 누가 말했는지가 임상적으로 중요하고, 간호사 음성 지문에는 생체정보 동의가 필요하다
4. **하이브리드 추출을 쓴다**: 구조에는 빠른 NER, 산문 생성에는 LLM, 근거는 전사 구간
5. **항상 사람이 검토한다**: 초안과 서명본의 차이를 품질 지표로 기록한다

---

*관련 챕터: [실시간 음성 에이전트](https://github.com/ombharatiya/ai-system-design-guide/blob/main/18-voice-and-audio-agents/01-realtime-voice-agents.md)(영문), [모델 분류](../02-model-landscape/01-model-taxonomy.md), [신뢰성 패턴](../13-reliability-and-safety/03-reliability-patterns.md)*
