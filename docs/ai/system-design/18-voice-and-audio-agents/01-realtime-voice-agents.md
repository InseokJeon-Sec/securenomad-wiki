---
title: "실시간 음성 에이전트"
sidebar_position: 1
description: LLM을 감싼 실시간 미디어 시스템으로서의 음성 에이전트 — 체인형 파이프라인·음성-음성 모델·듀플렉스 분리의 세 아키텍처, 턴 감지와 끼어들기, 지연 예산, 분당 비용, 전화망, 세션 한도, 평가, 규제와 고지.
---

:::info[출처 · 라이선스]
이 문서는 Om Bharatiya의 [AI System Design Guide](https://github.com/ombharatiya/ai-system-design-guide/blob/main/18-voice-and-audio-agents/01-realtime-voice-agents.md)(MIT License, © 2026 Om Bharatiya)를 한국어로 옮긴 **비공식 번역본**입니다. 번역·편집 책임은 SecureNomad에 있습니다. 전체 안내는 [소개 · 출처 · 라이선스](../index.md)를 참고하세요. 번역 기준: 원문 커밋 `f0d75cc`(2026-12-23).
:::

:::note[번역 주]
원문은 외부 자료로, 제품명·모델명·버전·가격·수치는 원문 표기를 유지합니다. 코드·머메이드·다이어그램은 원문 그대로 둡니다.
:::

# 실시간 음성 에이전트

음성 에이전트는 LLM을 감싼 준실시간 미디어 시스템이다. 추론은 쉬운 부분이고 어려운 부분은 **타이밍**이다. 오디오를 받고, 사람이 정말 말을 멈췄는지 판단하고, 생각하고, 대화가 살아 있다고 느껴질 만큼 빨리 오디오를 돌려줘야 한다. 타이밍을 놓치면 사용자는 에이전트의 말을 끊고, 같은 말을 되풀이하고, 전화를 끊는다. 이 챕터는 세 가지 아키텍처, 턴 전환과 끼어들기, 지연과 분당 비용, 전화망, 세션 한도, 평가, 규제를 다룬다.

범위에 관한 안내: 전화, 고객 지원, 음성 우선 제품을 만든다면 읽는다. 그렇지 않다면 [에이전트 기초](../07-agentic-systems/01-agent-fundamentals.md)와 [도구 사용](../17-tool-use-and-computer-agents/01-tool-use-landscape.md) 챕터가 옮겨 쓸 수 있는 부분을 다룬다. 아래의 모델 이름, 가격, 지연 수치는 2026년 12월 16일 기준이며 매달 바뀐다. **공급사 발표**로 표시한 수치는 공급사가 낸 것이고, **산출값**으로 표시한 분당 수치는 정가로 계산한 것이다.

## 세 가지 아키텍처

2026년 중반까지의 표준적인 구분은 체인형 파이프라인과 단일 음성-음성 모델의 두 가지였다. 이제 OpenAI의 음성 에이전트 가이드는 세 가지를 제시하고, Google, LiveKit, 그리고 2026년 9월의 여러 논문이 같은 세 번째 형태로 수렴했다.

**1. 체인형 파이프라인 (캐스케이드):** `mic -> VAD -> streaming STT -> turn detection -> LLM -> streaming TTS -> speaker`. 경계마다 오디오가 **텍스트**가 되고, 단계마다 (흔히 서로 다른 공급사의) 교체 가능한 컴포넌트다.

**2. 단일 음성-음성 모델 (S2S):** 모델 하나가 오디오를 듣고, 추론하고, 도구를 호출하고, 오디오를 낸다. 텍스트는 전사용 부가 채널일 뿐이다. 현재의 예는 다음과 같다.
- OpenAI의 Realtime API(`gpt-realtime-2.1`과 `-2.1-mini`, 2026년 7월 6일)
- 기본 빠른 모드의 Google `gemini-4-live`(2026년 12월 2일 출시)
- Amazon Nova 2.5 Sonic(2026년 10월 5일 Bedrock 정식 출시. Nova 2 Sonic과 같은 가격, 256K 컨텍스트, 7개 언어, 제어 가능한 턴 전환, 비동기 도구 호출)
- Realtime 호환 이벤트를 쓰는 xAI의 `grok-voice-3.0`. xAI는 10월에 `grok-voice-latest` 별칭을 `grok-voice-2.0`에서 3.0으로 옮기고 2.0을 폐지 예정으로 돌렸다. 별칭을 쓰던 모두가 코드 변경 없이 업그레이드된 셈이므로, 날짜가 붙은 ID를 고정하고 옮기기 전에 음성 평가를 다시 돌린다.

공급사의 종료 날짜는 앞뒤로 움직이므로 날짜를 베껴 두지 말고 페이지를 주기적으로 확인한다. Google이 11월 17일로 공지했던 구형 음성 프리뷰 종료는 그대로 일어나지 않았다. 2026년 12월 16일 기준 `gemini-3.1-flash-live-preview`에는 날짜가 없고, `gemini-2.5-flash-native-audio-preview-12-2025`와 Vertex AI의 `gemini-live-2.5-flash-native-audio`는 2027년 3월 31일, 구형 TTS 프리뷰 세 개는 빠르면 2026년 12월 18일로 표시된다. OpenAI의 `gpt-realtime`, `gpt-audio`, 4o 실시간·오디오 계열은 2027년 1월 20일 종료되고 `gpt-realtime-2`는 6월 1일 뒤따른다(둘 다 예정). 실시간 세션은 `gpt-realtime-2.1`이나 `-2.1-mini`로, `gpt-audio`와 4o 오디오 워크로드는 `gpt-audio-1.5`로 옮긴다. OpenAI는 모델 엔드포인트에 `shutdown_date`를 제공하므로 CI 검사로 만들 수 있다. 이들은 완전 듀플렉스가 아니라 **턴 기반**이다. Realtime API는 `server_vad`나 `semantic_vad`로 턴을 감지한 뒤 응답한다.

**3. 백엔드에 위임하는 완전 듀플렉스 음성 프런트엔드 (말하는 쪽과 생각하는 쪽):** 듀플렉스 음성 모델이 말하면서 듣고 타이밍(언제 답하고, 맞장구치고, 멈추고, 양보할지)을 책임지며, 추론과 도구 호출은 별도의 텍스트 모델에 넘긴다. OpenAI의 `gpt-live-1.1`(2026년 11월 19일. 같은 가격에 다국어 발음과 전사 개선)이 기준이고, `gpt-live-1`은 이미 폐지 예정으로 2027년 6월 1일 종료된다. **Responses 위임**은 OpenAI 모델을 백엔드로 돌린다(`gpt-6-luna`로 시작하고, 더 어려운 작업에는 OpenAI의 최신 중급 모델 `gpt-6.2-sol`). **클라이언트 위임**은 직접 운영하는 어떤 에이전트에든 작업을 보낸다.

2026년 10월부터 GPT-Live에는 Decisions API 통합(거부 의사나 에스컬레이션을 탐지하는 저렴한 타입 분류기로, 위임이나 전사 델타로 실행. [결정 모델과 결정 API](https://github.com/ombharatiya/ai-system-design-guide/blob/main/02-model-landscape/05-decision-models-and-decision-apis.md)(영문) 참고)과 정식 출시된 prompt-to-voice(텍스트 설명으로 맞춤 음성 생성. 생성은 무료, 발화는 표준 세션 요율)가 내장됐다. 그래서 GPT-Live 스택은 브랜드 음성 때문에 TTS 공급사를 따로 둘 필요가 없다. Gemini 4 Live는 엔드포인트 하나로 형태 2와, 2와 3 사이를 모두 다룬다. `thinking_level`을 생략하면 빠른 대화이고, `LOW`, `MEDIUM`, `HIGH`로 설정하면 계속 말하면서 백그라운드에서 추론한다. `gemini-3.8-live`와 그 Extended Thinking 변형의 공식 대체 모델이며, 둘 다 종료 날짜는 없다. LiveKit Agents 1.8.1(9월 10일)은 `DuplexModel` 인터페이스를 추가했고(1.8.8부터 모델 문자열로 GPT-Live 실행), Pipecat 1.13.0(10월 19일)은 대화용 프런트엔드 LLM(텍스트 또는 음성-음성)과 추론·도구용 백엔드 LLM을 짝짓는 `LLMWithBackend`를 알파로 추가했다. arXiv 2609.19334 같은 프리프린트(텍스트 백엔드로 위임 토큰을 내는 듀플렉스 프런트엔드)가 이 분리를 정식화한다.

```mermaid
flowchart TB
    subgraph P["1. Chained pipeline"]
        direction LR
        P1[Caller audio] --> P2[VAD and audio<br/>turn detector]
        P2 --> P3[Streaming STT]
        P3 --> P4[Text LLM<br/>and tools]
        P4 --> P5[Streaming TTS]
        P5 --> P6[Agent audio]
    end
    subgraph S["2. Single speech-to-speech model"]
        direction LR
        S1[Caller audio] --> S2[S2S model: hears,<br/>reasons, calls tools, speaks]
        S2 --> S3[Agent audio]
        S2 -.-> S4[Transcript<br/>side channel]
    end
    subgraph D["3. Duplex front end plus delegated backend"]
        direction LR
        D1[Caller audio] --> D2[Duplex voice model:<br/>listens while speaking,<br/>backchannels, yields]
        D2 --> D3[Agent audio]
        D2 -->|task plus context revision| D4[Backend agent:<br/>reasoning and tools]
        D4 -->|result or progress update| D2
        D4 --> D5[(Authoritative<br/>app state)]
    end
```

| 차원 | 체인형 파이프라인 | 단일 S2S 모델 | 듀플렉스 프런트엔드 + 백엔드 |
|-----------|------------------|------------------|----------------------------|
| **턴 전환** | 런타임이 제어: VAD, 오디오 턴 모델, 끼어들기 분류기 | 턴 기반 (Realtime의 `server_vad` / `semantic_vad`) | 음성 모델이 언제 말하고, 맞장구치고, 양보할지 결정 |
| **참고 지연** | Pipecat의 예시 분해: 1.044초 | 아래 지연 표의 추론 가능 모델은 첫 오디오까지 0.41~1.35초, 이상치인 StepAudio 3 제외 (Artificial Analysis, 2026년 12월 16일) | OpenAI 보고 턴 전환 0.798초, `gpt-realtime-2.1`은 1.41초 (공급사 발표). Artificial Analysis 측정으로 GPT-Live-1은 Sol 백엔드에서 1.24초, Astra에서 1.34초 |
| **추론과 도구** | 모든 텍스트 모델과 도구 스택 | 음성 모델 자체의 추론. effort가 지연 조절 장치 | 기존 텍스트 에이전트를 포함한 모든 백엔드. 음성이 말하는 동안 도구 실행 |
| **제어 가능성** | 홉마다 텍스트, 모든 컴포넌트 교체 가능, TTS로 문구 그대로 낭독 | 한 공급사의 모델 하나, 음성과 로직이 한 프롬프트 공유 | 말투와 비즈니스 규칙이 별도 프롬프트. 듀플렉스 모델은 대본을 글자 그대로 읽지 못함 (LiveKit의 `DuplexModel` 문서) |
| **비용 모델** | 컴포넌트별 분당 비용의 합 (묶음 기준 분당 약 $0.04~$0.14) | 오디오 토큰. Realtime API에서는 응답마다 대화 전체를 다시 보냄 | 침묵을 포함한 활성 분당 $0.05(GPT-Live)와 백엔드 토큰. WebRTC에서만 선택 가능한 대기 상태는 분당 $0.02 |
| **운율과 언어 섞어 쓰기** | STT 경계에서 감정이 사라지고 텍스트에서 다시 합성. 언어 섞어 쓰기는 각 컴포넌트의 한계에 묶임 | 어조, 웃음, 강조를 듣고 만들며, 문장 중간의 언어 전환을 더 자연스럽게 처리 | 음성 계층에 고유 운율과 맞장구. 백엔드는 텍스트만 봄 |
| **관측성** | 경계마다 텍스트 산출물 | 로그용 전사 스트림 필요 | 백엔드 호출은 텍스트라 기록 가능, 음성 계층은 전사 필요 |
| **대비할 실패** | 엔드포인팅 비용, 직렬로 쌓이는 첫 청크 지연 | 세션 한도, 불투명한 추론 실패 | 발신자가 정정한 뒤의 낡은 백엔드 결과, 손실 있게 압축된 음성 컨텍스트 |

**Anthropic에는 음성 API가 없다.** Claude는 텍스트와 이미지를 받아 텍스트를 반환하므로, 음성 스택에서는 체인형 파이프라인의 LLM이거나 듀플렉스 프런트엔드 뒤의 백엔드다(GPT-Live 클라이언트 위임, 또는 ElevenLabs Agents와 Retell 같은 플랫폼의 LLM 선택지).

---

## 아키텍처 선택

**체인형 파이프라인**은 문구를 그대로 말해야 하거나(동의 대본, 법적 고지, 결제 조건), 컴포넌트별 감사와 가림이 필요하거나, 도메인 특화 STT 모델이 필요하거나, 물량이 매우 많은 자체 호스팅 스택일 때 고른다. 자체 GPU의 개방형 STT와 TTS는 호스팅 분당 요율보다 저렴할 수 있지만, 먼저 아래 5분 통화 예시에서 Gemini 4 Live 빠른 모드의 오디오 약 $0.06과 비교한다. 감사인이 기록을 읽는 곳에서는 여전히 기본값이다.

**단일 S2S 모델**은 작업이 얕고 자연스러움이 가장 중요할 때 고른다. 말벗, 코칭, 통역, 단순 조회다. 가격은 더 이상 예전만큼의 걸림돌이 아니다. 오디오 1M 토큰당 $3 / $12인 Gemini 4 Live는 입력 오디오 분당 약 $0.005, 출력 오디오 분당 약 $0.018이다. 토큰 가격이 같다고 비용이 같은 것은 아니다. Artificial Analysis의 추론 질문에서 High의 Gemini 4 Live는 입력 오디오 시간당 $4.15, Gemini 3.8 Live는 $0.84로 약 5배였으므로, 가격을 말할 때는 사고 수준도 밝힌다. Realtime API에서는 대화를 다시 보내므로 긴 통화일수록 분당 비용이 올라간다. 토큰으로 과금되는 모든 S2S 모델은 분당 환산을 믿기 전에 긴 시험 통화의 사용량 메타데이터를 읽는다.

**백엔드가 있는 듀플렉스 프런트엔드**는 도구, 가드레일, 비즈니스 규칙을 갖춘 텍스트 에이전트가 이미 있거나 작업에 실제 추론이 필요할 때 고른다. 작업 성공률은 음성 계층에 붙은 추론을 따라간다. Artificial Analysis가 돌린 tau-Voice 2.0(2026년 12월 16일 확인)에서 Gemini 3.8 Live Extended Thinking은 65.1%, 기본 모델은 35.6%다. 이 분리는 권한을 둘 깔끔한 자리도 준다. 백엔드가 상태와 도구 권한을, 음성 계층이 타이밍을 책임진다.

**하이브리드는 흔하다.** 듀플렉스 모델은 읽지 않고 바꿔 말하며, 프레임워크는 재생을 멈출 수 있어도 생성은 멈출 수 없으므로, 듀플렉스 프런트엔드에 대본 고지용 TTS 경로를 더한다. S2S 핵심에 로깅과 평가용 병렬 STT 스트림을 붙이기도 한다.

**세 가지 모두에 해당하는 현실 점검:** 기본적으로 지연에서 이기는 것은 없다. 전송, 엔드포인팅 설정, 코덱, 샘플레이트, 그리고 이제 추론 effort가 지배하며, 잘 조정한 캐스케이드는 많은 배포에서 S2S와 대등하다.

---

## 스택

| 계층 | 현재 선택지 (2026년 12월) | 비고 |
|-------|--------------------------------|-------|
| **오케스트레이션** | LiveKit Agents 1.9.3, Pipecat 1.18.0 (오픈소스). Vapi, Retell, Bland, ElevenLabs Agents, Deepgram Voice Agent (관리형) | LiveKit은 S2S 공급사 9곳을 인터페이스 하나 뒤에 두므로 "S2S 공급사가 적다"는 말은 더 이상 맞지 않는다. 마이너·패치 릴리스도 깨지므로 프레임워크 버전을 고정한다. LiveKit 1.9.0(11월 25일)은 자동 응답기 API를 바꿨고, 1.9.2(12월 10일)는 `end_input()` 이후 최종 전사에 10초 기한을 두며, Pipecat 1.16.0은 화자 분리 결과를 `user_id`에서 `speaker`로 옮겼다. LiveKit의 LangChain 플러그인을 쓰면 취약한 `orjson`을 대체한 1.9.2 이상을 쓴다([AI 스택 패치](https://github.com/ombharatiya/ai-system-design-guide/blob/main/12-security-and-access/03-patching-and-secure-defaults.md)(영문) 참고). Mistral은 10월 20일 관리형 Voice Agents(전화, 브라우저, 맞춤 오디오)를 출시했다. 음성 공급사 두 곳이 호스팅 에이전트 런타임을 접으므로 에이전트 로직을 옮기기 쉽게 유지한다. Cartesia는 2027년 1월 1일 Line SDK 에이전트 호스팅을, AssemblyAI는 2027년 2월 1일 Voice Agent API를 종료한다(둘 다 예정) |
| **S2S·듀플렉스 모델** | `gpt-live-1.1`, `gpt-realtime-2.1` / `-2.1-mini`, `gemini-4-live`, Nova 2.5 Sonic, `grok-voice-3.0`. Azure Voice Live(Realtime 호환, `gpt-realtime-2.1` 제공. 11월 확인 시 GPT-Live는 없음) | 개방형 완전 듀플렉스: NVIDIA PersonaPlex(7B, Moshi 기반, 공급사 발표 턴 전환 0.170초). Realtime API 호환이지만 S2S가 아닌 것: ElevenLabs의 Eleven Realtime(`eleven_realtime_v1_mini`와 `_max`, 11월 2일까지 모든 ElevenAgents 워크스페이스에 출시)은 OpenAI의 이벤트와 WebSocket 전송에 맞추면서 LLM, STT, TTS 설정을 한 구성 뒤에 묶어, 클라이언트가 다시 작성하지 않고 공급사를 바꿀 수 있다 |
| **스트리밍 STT** | ElevenLabs Scribe v3 Live(`scribe_v3_live`, 11월 9일. ElevenAgents용 `scribe_v3_live_medical` 변형), Deepgram Flux와 Nova-3, AssemblyAI `assemblyai-stt-3-7-realtime-agent`(11월 18일, 1.9.0부터 LiveKit 플러그인 기본값), OpenAI `gpt-live-transcribe`와 `gpt-transcribe`(`v1/realtime/transcription_sessions`의 확정 턴), Gemini Transcribe Live 1(`gemini-transcribe-live-1`, 12월 10일. 8·16kHz, 10분 세션이라 재연결 필요), Mistral Voxtral Mini Transcribe Realtime 3(프리뷰), Cartesia Ink-2와 `ink-preview`. 자체 호스팅 NVIDIA `nemotron-3.5-asr-streaming-0.6b` | `whisper-1`, `gpt-4o-*-transcribe` 모델, `/v1/audio/translations` 엔드포인트는 2027년 2월 26일 종료. AssemblyAI Universal-3.5 Pro Realtime은 2027년 2월 1일 종료. Deepgram Nova-3 multilingual은 10월 23일 55개 언어로 늘었다(이전 동작이 필요하면 10개 언어 버전을 고정. 자체 호스팅은 아직). 자체 호스팅 릴리스 261020은 Flux를 `.dgv2` 모델 파일만 읽는 런타임으로 옮겨, 컨테이너 버전만 올리는 것이 아니라 모델 파일을 이전해야 한다 |
| **턴 감지** | LiveKit 오디오 `TurnDetector`, Pipecat Smart Turn v3, STT 내장 턴 종료(Deepgram Flux, Cartesia Ink-2) | LiveKit의 전사 기반 감지기는 폐지 예정 |
| **TTS** | ElevenLabs Eleven v4 Turbo(추론 중앙값 약 100ms)와 Flash v2.5(약 75ms), Deepgram Flux TTS(첫 오디오 최저 80ms), AssemblyAI-TTS-1.1(12월 9일, 25개 언어), Fish Audio S3 Pro, Cartesia Sonic 3.6, Gemini 3.8 Flash·Flash-Lite TTS(11월 4일부터 음성 리믹싱으로 맞춤 음성), Mistral Voxtral TTS 3(프리뷰). 지연은 모두 공급사 발표 | `tts-1`, `tts-1-hd`, `gpt-4o-mini-tts`(별칭 포함)는 2027년 1월 6일 종료되고 OpenAI는 대체로 `gpt-realtime-2.1-mini`를 지목하므로, OpenAI만 쓰는 캐스케이드의 TTS 단계는 음성-음성 모델로 끝나게 된다. Pipecat 1.18.0이 이를 `OpenAIRealtimeTTSService`로 감싸는데, 법적 고지에 쓰기 전에 문구 충실도를 확인한다. 독립 선호 순위(Artificial Analysis, 2026년 12월 16일): Qwen-Audio-3.1-TTS-Plus 1357, Eleven v4 Turbo 1345, Fish Audio S3 Pro 1343, Eleven v4 1341은 통계적으로 겹치고, Cartesia Sonic 3.6은 1296, Gemini 3.8 Flash TTS는 1286. 개방형: Chatterbox Flash(MIT), Kokoro-82M(Apache 2.0), Voxtral-4B-TTS(CC BY-NC, 상업적 자체 호스팅 불가) |
| **전송** | 클라이언트 구간은 WebRTC(UDP, Opus), 서버-모델 구간은 WebSocket, 전화망은 SIP | UDP는 헤드 오브 라인 블로킹이 없어 WebRTC가 손실에 더 강하다 |

**파일 기준 STT 정확도.** Open ASR Leaderboard의 2026년 10월 1일 스냅샷은 2025년 수치와 비교할 수 없는 새 8개 데이터셋 평균을 쓴다. 독점 선두는 평균 WER 3.59~4.34%(Zoom, Azure, ElevenLabs Scribe v2, AssemblyAI Universal-3.5 Pro)다. 개방형은 Qwen3-ASR-1.7B가 4.31%(Apache 2.0)로 선두이고, parakeet-tdt-0.6b-v2는 실시간의 약 6,000배 속도에 4.70%, whisper-large-v3는 5.78%다. 정확도를 저렴하게 올리는 방법은 두 가지다. 핵심 용어(이름, SKU)로 편향을 주고, 에이전트의 마지막 질문을 STT에 컨텍스트로 넘긴다(AssemblyAI는 WER이 8.9% 낮아졌다고 보고, 공급사 발표).

**스트리밍 전사.** 스트리밍 STT는 사용자가 말하는 동안 약 50ms마다 부분 결과를 내므로 전사가 발화와 겹친다. STT 지연 세 가지, 즉 부분 전사, 최종 전사, 엔드포인팅을 구분한다. 음성 에이전트는 마지막 것을 최적화한다.

---

## 턴 감지와 끼어들기

**음성 활동 감지(VAD)** 는 프레임마다 음성인지 침묵인지 분류하며 약 10~50ms를 더한다. 개방형 기본값은 여전히 Silero VAD(v6.2.3, 2026년 9월 23일)다. VAD만으로는 문장 중간의 멈춤과 턴의 끝을 구분할 수 없다.

**엔드포인팅은 텍스트에서 오디오로 옮겨 갔다.** 고정된 침묵 시간 제한은 모든 턴에 비용을 물린다. 침묵 800ms를 요구하면 파이프라인이 시작되기도 전에 거의 1초가 붙는다. 2025년의 답은 부분 전사를 읽는 작은 트랜스포머였고, 2026년의 답은 오디오 자체를 읽는다. 전사에서 사라지는 억양과 말끝 흐림을 듣는다.

| 감지기 | 동작 방식 | 사실 |
|----------|--------------|-------|
| LiveKit `TurnDetector` (LiveKit Inference의 `v1`, CPU의 `v1-mini`) | 오디오 턴 종료 모델, 14개 언어 | 켜면 기본 지연이 `min_delay` 0.3초, `max_delay` 2.5초로 준다(0.5와 3.0에서). 텍스트 턴 감지기는 폐지 예정이며 Agents 2.0에서 제거될 예정 |
| Pipecat Smart Turn v3 | Whisper Tiny 인코더 위의 파라미터 8M | CPU에서 약 12ms(공급사 발표), BSD-2. Pipecat 1.15.0(10월 29일)은 결정 모델 같은 분류기가 턴 완료를 판단하는 선택적 `ClassifierUserTurnStopStrategy`를 추가했고, Smart Turn과 결합해 둘이 동의해야 턴이 끝나게 할 수 있다 |
| Deepgram Flux | 턴 종료가 내장된 STT | `eot_threshold` 기본값 0.7, `eager_eot_threshold`(0.3~0.9)는 기본 꺼짐, 감지 약 260ms(공급사 발표) |
| Cartesia Ink-2 | 턴 이벤트가 있는 STT | `turn.eager_end`와 `turn.resume`을 냄 |
| AssemblyAI STT 3.7 Realtime Agent | 턴 종료 감지가 있는 STT | 말이 끝난 뒤 86ms에 최종 전사. 통화 12,460건에서 Universal-3.6 Pro Realtime보다 숫자 오류 80%, 엔티티 누락 53% 감소(공급사 발표) |

**제안과 결정을 분리한다.** VAD, 오디오 턴 모델, STT가 각각 턴의 끝을 선언할 수 있다면 중재자 하나가 결정해야 한다. Pipecat 1.8.0(8월 26일)이 바로 이 중재를 도입했고, 그 과정에서 모든 턴에 숨어 있던 고정 약 0.5초 지연을 고쳤다. 모델만이 아니라 프레임워크도 계측해야 한다는 교훈이다.

**추측 생성은 LLM 비용을 지연과 맞바꾼다.** 이른 턴 종료 신호에 LLM을 시작하고, 발신자가 계속 말하면 결과를 버린다. Deepgram은 이른 턴 종료가 LLM 호출을 50~70% 늘린다고 말한다(공급사 발표). LiveKit은 선제 생성을 기본으로 하고, Pipecat 1.9.0은 턴이 확정될 때까지 추측 응답을 보류한다. 규칙은 이렇다. 추측 토큰은 괜찮지만 추측 부작용은 안 된다. 상태를 바꾸는 도구 호출은 턴이 확정될 때까지 보류한다(Deepgram의 `defer_until_eot`가 자사 에이전트 API에서 이를 한다).

**끼어들기는 VAD 이벤트가 아니라 프로토콜이다.** 에이전트가 말하는 중에 발신자가 말을 시작하면 다음을 한다.

1. **겹침을 분류한다.** "네네"는 끼어들기가 아니라 맞장구다. LiveKit의 적응형 끼어들기 모델(1.5.0부터 기본 켜짐)은 겹침 500ms에서 정밀도 86%, 재현율 100%이고, VAD가 일으킨 끼어들기의 51%를 거부하며, 잘못된 끼어들기 뒤에는 재생을 이어 간다고 보고한다(공급사 발표). 이제 단순 VAD 끼어들기는 넘어서야 할 기준선이다.
2. **모든 곳에서 재생을 멈춘다.** TTS 스트림을 취소하고 통신사 버퍼도 비운다. Twilio Media Streams에서는 `clear`를 보내지 않으면 멈춘 뒤에도 발신자가 버퍼에 남은 오디오를 계속 듣는다.
3. **이력을 실제로 들린 만큼으로 자른다.** 문장 중간에 끊겼다면 LLM 컨텍스트에는 발신자가 들은 말만 있어야 한다. Deepgram Flux TTS는 바로 이를 위해 중단 시 `text_spoken`을 반환한다.
4. **진행 중인 작업을 어떻게 할지 정한다.** GPT-Live에서는 끼어들기 뒤에도 백엔드 작업이 계속되고 애플리케이션이 끝낼지 취소할지 정한다. Gemini Live에서는 `turn_complete=true`로 클라이언트 콘텐츠를 보내면 생성이 무조건 중단된다.

듀플렉스 모델에서는 모델이 끼어들기를 직접 처리한다. LiveKit은 재생을 멈출 수 있지만 모델이 일찍 생성을 멈추게 할 수는 없다.

---

## 지연 예산

자연스러운 사람 대화에서 화자 사이의 간격은 평균 **약 200ms**다. 프로덕션 에이전트는 그 근처에도 못 간다. 2026년의 솔직한 수치는 알아 둘 만하다.

| 측정 | 값 | 출처 |
|-------------|-------|--------|
| 캐스케이드 턴 예시 | 1.044초: 엔드포인팅 0.200 + STT 0.125 + LLM 0.336 + 턴 완료 0.024 + TTS 0.359 | Pipecat 1.9.0 릴리스 노트 (벤치마크가 아닌 예시) |
| 첫 오디오까지의 시간, 추론 가능 음성 모델 | Gemini 4 Live(High) 0.41초, Grok Voice 3.0 0.81초, Gemini 3.8 Live 1.18초, `gpt-realtime-2.1`(high) 1.21초, GPT-Live-1은 low의 Sol 백엔드에서 1.24초, medium의 Astra에서 1.34초, Gemini 3.8 Live Extended Thinking(High) 1.35초, StepAudio 3은 이상치로 8.83초. GPT-Live-1.1은 미등재 | Artificial Analysis (독립, 2026년 12월 16일 확인). 첫 오디오가 추임새일 수 있음 |
| GPT-Live 턴 전환 | 0.798초, `gpt-realtime-2.1`은 1.41초 | OpenAI (공급사 발표) |
| 음성에 맞춘 LLM, 첫 답변 토큰까지의 시간 | Mercury Voice(확산 추론 모델, 2026년 9월 29일 엔터프라이즈 정식 출시): 프로덕션 음성 프롬프트에서 중앙값 320ms, p95 750ms. Inception이 2026년 12월 28일 이후 Mercury API를 종료하므로 공급사 선택지가 아니라 지연 참고치로 본다 | Inception (공급사 발표) |

잘 조정한 완전 스트리밍 캐스케이드의 턴당 예산은 다음과 같다.

| 단계 | 일반적 예산 | 비고 |
|-------|---------------|-------|
| 네트워크 전송 (편도) | 30-80ms | WebRTC/UDP. SIP나 통신사 홉마다 추가 |
| VAD 프레임 판정 | 10-50ms | 지속적으로 실행 |
| 엔드포인팅 / 턴 결정 | 200-300ms | 턴 감지기와 지연 설정이 정함 |
| STT 최종 전사 | 말이 끝난 뒤 50-150ms | 부분 결과는 말하는 동안 이미 스트리밍됨 |
| **LLM 첫 토큰까지의 시간** | **150-400ms, 추론이 있으면 더** | 보통 가장 긴 항목. 이제 추론 effort가 조절 장치 |
| TTS 첫 오디오까지의 시간 | 75-360ms | 첫 청크만. 공급사 수치는 단일 스트림 기준 |
| **종단 간 (첫 오디오까지)** | **약 0.8-1.1초** | 700ms 미만은 추론 없는 빠른 경로가 필요 |

**스트리밍이 없애는 것은 전체 길이 항목이지 첫 청크 항목이 아니다.** 스트리밍이 없으면 전체 전사, 전체 LLM 응답, 전체 오디오를 기다린다. 스트리밍을 하면 그것은 사라지지만, 발신자가 멈춘 뒤 엔드포인팅, 최종 전사, LLM 첫 토큰, TTS 첫 오디오는 여전히 직렬로 돈다. 그래서 Pipecat의 예시가 합이다.

효과가 큰 순서의 레버는 다음과 같다.

- **전부 스트리밍한다.** 부분 전사, 토큰 스트리밍, 첫 구절에서 시작하는 청크 단위 TTS.
- **엔드포인팅을 조정한다.** 긴 침묵 시간 제한 대신 오디오 턴 감지기를 쓰고, 추가 LLM 호출을 감당할 수 있으면 이른 턴 종료와 추측 생성을 더한다. Pipecat의 예시에서 엔드포인팅은 턴의 약 19%, TTS는 약 34%다.
- **추론을 말하는 경로에서 뺀다.** 즉시 응답한 뒤 위임한다. 추론 effort는 이제 지연 조절 장치다. `gpt-realtime-2.1`이 이를 제공하고, Pipecat은 GPT-5.x 음성 호출의 effort를 기본 `none`으로 둔다. 백엔드가 실제로 낮출 수 있는지 확인한다. GPT-6.2 이후에는 `none`이 없고, Claude Opus 5.5는 사고를 끌 수 없으며, Sonnet 5.5의 하한은 `between_tools`다.
- **실제 동시성에서의 첫 오디오 시간으로 TTS를 고른다.** Voxtral-4B-TTS는 H200에서 동시성 1일 때 70ms, 32일 때 552ms다(공급사 발표). 단일 스트림 수치는 용량 계획이 아니다.
- **연결 설정을 계산에 넣는다.** 첫 턴에 얹힌다. LiveKit 1.8.2는 에이전트 시작을 최대 800ms 줄였고, OpenAI의 Realtime API는 WebRTC 왕복을 줄이는 IETF 초안 묶음 WARP를 지원한다(브라우저 지원이 부분적이라 지금은 대부분 네이티브 클라이언트).

발신자가 겪는 것을 측정한다. OpenAI의 음성 가이드는 **쓸모 있는** 음성 답변까지의 중앙값과 p95 시간을, "확인해 보겠습니다" 같은 응답과 따로 추적하라고 권한다.

---

## 분당 비용

음성은 세 가지 다른 방식으로 과금되며, 이를 섞는 것이 가장 흔한 비용 계산 오류다.

| 선택지 | 정가 | 분당 | 요금을 좌우하는 것 |
|--------|------------|------------|----------------------|
| **`gpt-live-1.1`** (와 `gpt-live-1`) | 활성 분당 $0.05, 대기 분당 $0.02, 초 단위 과금 | $0.05와 백엔드 토큰 | 침묵과 백엔드 대기를 포함한 세션 시간. 대기는 WebRTC 전용이고 직접 켜야 한다. `session.wake_policy.type: "speech"`**와** `session.idle_timeout_s`(5~60)를 모두 설정한다. 시간 제한이 없으면 처음 깨어난 뒤 추론이 계속 활성 상태이고, 마이크를 음소거해도 과금이 멈추지 않는다. SIP와 WebSocket 브리지는 유휴 중에도 $0.05를 낸다. 기본 WebRTC 시작은 15초를 미리 과금하므로(실행 시간에서 차감) 미리 만든 세션에는 하한 비용이 있다 |
| **`gpt-realtime-2.1`** | 오디오 1M당 입력 $32 / 캐시 $0.40 / 출력 $64 | 발신자 오디오 분당 약 $0.019, 에이전트 오디오 분당 약 $0.077 (산출값) | 응답마다 대화 전체를 다시 보내므로 캐시 요율이 적용되지 않으면 통화가 길수록 분당 비용이 올라간다 |
| **`gpt-realtime-2.1-mini`** | 오디오 1M당 $10 / $0.30 / $20 | 약 $0.006 / 약 $0.024 (산출값) | 같은 재전송 동작 |
| **Gemini 4 Live** (3.8 Live와 같은 요율) | 오디오 1M당 입력 $3 / 출력 $12, 텍스트 $0.75 / $4.50 | 입력 약 $0.005 / 출력 약 $0.018 | 사고 토큰이 출력으로 과금되므로 대화 시간보다 `thinking_level`이 요금을 좌우 |
| **xAI Grok voice** | 분당 $0.08 (`grok-voice-3.0`, 2.0과 같은 가격) | $0.08 | 분당 정액, 텍스트 입력은 별도 과금 |
| **스트리밍 STT** | `gpt-live-transcribe` $0.017/분, `gpt-transcribe` $0.0045/분(부분이 아닌 확정 턴), ElevenLabs Scribe 실시간 $0.22/시간(11월 17일부터 모든 Scribe 모델, 셀프서비스·Business 요금제), Deepgram Flux English 종량제 $0.0065/분, Growth $0.0057(프로모션 표시, 종료일 없음), Gemini Transcribe Live 1 약 $0.0064/분, AssemblyAI 3.7 에이전트 모델 $0.45/시간, `assemblyai-stt-3-7-realtime` $0.30/시간, Voxtral Mini Transcribe Realtime 3 $0.008/분(프리뷰) | $0.0037-0.017 | 전문 스트리밍 STT가 이제 OpenAI의 확정 턴 요율보다도 낮다. Scribe는 `gpt-live-transcribe`보다 약 4.6배 저렴하다(산출값). OpenAI 안에서는 `gpt-transcribe`의 턴별 최종 결과가 여전히 약 74%를 아낀다. AssemblyAI는 유휴 소켓 시간도 과금한다 |
| **TTS** | Gemini 3.8 Flash TTS 1M당 입력 $0.50 / 출력 $9(12월 31일까지 프로모션, 이후 $1 / $18), Flash-Lite TTS 오디오 출력 1M당 $6(이후 $12), 1M 문자당 Voxtral TTS 3 $13, AssemblyAI-TTS-1.1 $15, Fish Audio S3 Pro $15, Eleven v4 Turbo $40, Eleven v4 $80 | 다양 | 2027년 1월 1일 Gemini 가격 두 배 인상을 예산에 반영 |
| **묶음 플랫폼** | Vapi $0.05/분과 공급사 실비(전화 전 약 $0.08-0.13), Retell 계산 예시 약 $0.13, Bland $0.12-0.14, ElevenLabs Agents 추가 분당 $0.08(급증 시 $0.16)과 Eleven Realtime 토큰(1M당 Mini 입력 $0.20 / 출력 $6.00, Max $1.80 / $9.00), Mistral Voice Agents는 Mistral Small 4 $0.04, 더 큰 모델 $0.08(프리뷰), Deepgram Voice Agent $0.075(LLM과 TTS를 직접 가져오면 $0.050), Cartesia Managed Agents는 2026년 12월 31일까지 음성 포함 $0.03이고 LLM은 별도 과금(1월 요율은 페이지에서 불분명) | LLM 포함 $0.04-0.14 | 플랫폼 요금과 모델 선택. Eleven Realtime에서는 분당 요율이 요금의 일부일 뿐이다 |
| **스트리밍 통역** | `gpt-realtime-translate` $0.034/분, Gemini 4 Live Translate(12월 2일, 70개 이상 언어) 약 $0.037/분 | 세션 분당 $0.034-0.037 | 대상 언어마다 세션 하나이므로 세션 수가 화자 수 × 언어 수로 늘어남 |
| **호스팅과 전화** | LiveKit Cloud와 Pipecat Cloud 약 $0.01/분, Twilio Media Streams $0.0044/분, ConversationRelay $0.07/분 | | |

Realtime 계산은 이렇다. 발신자 오디오는 100ms당 1토큰(분당 600), 에이전트 오디오는 50ms당 1토큰(분당 1,200)이다. 오디오 입력은 텍스트 입력의 8배($32 대 $4), 오디오 출력은 텍스트 출력의 약 2.7배($64 대 $24)다. 캐시된 오디오 입력은 $0.40로 새 입력보다 98.75% 낮으므로, 긴 Realtime 통화가 저렴하게 유지되는지는 프리픽스 캐싱이 결정한다.

**5분 통화**에서 발신자가 2.5분, 에이전트가 2분 말한다고 하자(산출값, 모델 비용만). GPT-Live는 $0.25와 백엔드 토큰이다. `gpt-realtime-2.1`은 새 오디오 약 $0.20와 다시 보낸 대화다. 빠른 모드의 Gemini 4 Live는 통화 내내 발신자 오디오를 스트리밍하면 새 오디오가 약 $0.06이고, 사고를 켰다면 사고 토큰과 사용량 메타데이터에 턴마다 과금된 누적 컨텍스트가 더해진다. Grok은 $0.40다. 묶음 플랫폼에서는 같은 통화가 전화 요금 전에 약 $0.20(Mistral Small 4를 쓰는 Mistral Voice Agents, 프리뷰)에서 $0.70다(산출값). 이제 지배적인 비용은 원시 모델 오디오가 아니라 플랫폼 요금, 백엔드 추론 토큰, 유휴 세션 시간이다. [FinOps와 토큰 경제학](../11-infrastructure-and-mlops/04-finops-and-token-economics.md) 참고.

---

## 전화망

**전화망은 협대역이다.** Twilio Media Streams 오디오는 8kHz mu-law로 고정돼 있다. 16kHz 오디오로 학습한 모델은 여기서 잘못 동작할 수 있다. Pipecat의 Smart Turn v3는 파이프라인이 먼저 16kHz로 리샘플링하기 전까지 8kHz Twilio 오디오에서 틀린 예측을 냈다. 홉마다 샘플레이트를 확인한다. Vonage의 WebSocket 인터페이스는 8, 16, 24kHz의 L16을 지원한다. 광대역은 천천히 오고 있다. Twilio Voice는 2026년 11월 16일 미국부터 지원 통신사와 AMR-WB(HD) 협상을 시작했고(ConversationRelay 포함), SIP용 AMR-WB는 12월 14일 공개 베타에 들어갔다. 아직 많은 통화가 협대역으로 연결되므로 8kHz 테스트를 계속한다.

**이제 모델 공급사에서 바로 SIP를 종단할 수 있다.** OpenAI는 TLS 시그널링과 SRTP 미디어로 SIP 트렁크를 직접 받는다(`sip.api.openai.com`, EU 엔드포인트도 있음). GPT-Live 트렁크에는 SDES-SRTP와 Opus가 필요하다. API로 통화를 수락, 거부, 전환(`refer`), 종료하고, DTMF 키 입력은 별도의 서버 쪽 연결로 들어온다. 발신 통화는 최대 3분 울리고 최대 2시간 연결된다. GPT-Live는 WebSocket으로 8kHz의 원시 G.711 mu-law나 A-law도 받고, xAI의 음성 API도 SIP를 지원한다. 트레이드오프가 있다. 미디어 중계를 없애면 홉이 하나 줄지만, 녹음하고 가리고 동의를 강제할 자리도 사라진다. 그것을 어디에 둘지 정한 뒤에 없앤다. Pipecat 1.17.0(11월 22일)은 자체 프레임워크 프로세스에서 SIP를 종단하는 네이티브 `SIPTransport`로 중간 길을 제공한다.

**자동 응답기 감지는 별도의 오디오 경로다.** GPT-Live 위임은 오디오를 백엔드로 넘기지 않으므로, 음성 사서함 감지에는 통화와 나란히 도는 오디오 처리 감지기가 필요하다(OpenAI는 병렬 Realtime 세션을 제안한다). 이제 프레임워크가 이를 컴포넌트로 제공한다. LiveKit 1.9.0(11월 25일)은 여러 턴짜리 경우(통화 선별, 음성 사서함, IVR 메뉴, 대기열)를 처리하고, Pipecat의 음성 사서함 감지기는 결정 시간 제한이 1초인 분류기이며, ElevenLabs Agents는 Twilio 자동 응답기 감지를 지원한다.

**전화에서의 끼어들기**에는 통신사 버퍼 비우기가 필요하고(위 참고), Twilio ConversationRelay의 `interruptSensitivity` 기본값은 `high`라 시끄러운 회선에서는 조정할 만하다. 2026년 10월 28일 Twilio는 ConversationRelay의 통화 중 동적 설정, WebSocket 애플리케이션 재연결, 에이전트 에코 필터링을 정식 출시했다. 앱 소켓이 끊겨 통화가 끝나는 것과 에이전트가 자기 목소리를 듣는 것이라는 흔한 실패 두 가지를 막아 주므로, 분당 $0.07과 원시 Media Streams를 비교할 때 고려한다. **숫자에는 DTMF가 믿을 만한 대안이다.** 계좌번호와 날짜는 말하는 대신 키로 누르게 한다.

---

## 세션 한도와 상태

모든 공급사가 무언가에 상한을 두고, 긴 통화는 거기에 닿는다.

| 플랫폼 | 한도 | 구축할 것 |
|----------|-------|---------------|
| **OpenAI Realtime API** | 60분 세션, 응답마다 대화 전체 재전송 | 자르고 요약한다. 더 긴 통화는 상태를 심어 재연결한다 |
| **OpenAI GPT-Live** | 128K 컨텍스트. 90%를 넘으면 지시와, 이전 턴의 요약을 포함한 최대 8,192토큰의 이력을 심은 대체 음성 엔진을 시작한다. 지시는 최대 16,384토큰. 공개된 최대 시간은 없지만 `expired` 종료 사유가 있다. 발신 SIP 통화는 최대 2시간 | 슬롯, 예약, 확인된 신원을 애플리케이션 상태로 유지하고 컨텍스트에 버전을 매긴다 |
| **Gemini Live (3.8과 4)** | 컨텍스트 압축이 없으면 오디오만 15분, 오디오와 비디오 2분. 연결 하나는 GoAway 경고와 함께 약 10분. 재개 토큰은 2시간 유효. 클라이언트 메시지나 모델 출력이 120초 동안 없으면 세션이 닫힌다(코드 1008, GoAway 없음, WebSocket ping은 타이머를 초기화하지 않음) | 긴 통화에는 슬라이딩 윈도 압축을 켜고 재연결과 재개를 구축한다. 대기 중에는 닫았다 재연결하거나 침묵을 스트리밍하고(입력으로 과금), 유휴 풀을 미리 데워 두지 않는다 |
| **Amazon Nova Sonic** | Nova 2 Sonic: 연결 한도 8분(AWS가 갱신 패턴을 문서화). Nova 2.5 Sonic 모델 카드에는 시간 제한이 없으므로 직접 측정한다. 기본 할당량은 리전별 계정당 동시 스트림 20개 | 상태 인계가 있는 연결 갱신. 컨택센터 출시 전에 할당량 증가를 요청한다 |

**음성 모델의 컨텍스트는 기준 시스템이 아니라 캐시로 다룬다.** OpenAI의 GPT-Live 문서도 압축된 대화 이력은 예약 기록이 아니라고 말한다. 비즈니스가 의존하는 모든 것(발신자가 확인한 내용, 예약된 것, 누구임을 증명했는지)은 압축, 재연결, 모델 교체를 견디는 애플리케이션 상태에 둔다. 9월부터 생긴 클라이언트 쪽 함정이 두 가지 있다. 백그라운드 사고를 쓰는 Gemini Live(3.8 Extended Thinking, 또는 `LOW` 이상의 Gemini 4 Live)에서는 `turnComplete`가 더 이상 모델이 유휴 상태라는 뜻이 아니다(`interaction_status`를 확인한다). GPT-Live에는 "음성 응답 종료" 이벤트가 없다. 이전 API용으로 쓴 상태 기계는 둘 다에서 깨진다.

통화를 넘는 영속 기억은 텍스트 계층에 둔다. [에이전트 기억과 상태](../07-agentic-systems/05-agent-memory-and-state.md) 참고.

---

## 대화 중의 도구

**비동기 도구는 이제 요령이 아니라 플랫폼 기본값이다.** Gemini Live는 `SILENT`, `WHEN_IDLE`, `INTERRUPTED` 스케줄링 모드로 논블로킹 도구 호출을 지원한다. `LOW`, `MEDIUM`, `HIGH`의 Gemini 4 Live는 논블로킹 함수가 필수이고 응답 스케줄링이 없으며, 빠른 모드는 둘 다 지원한다. `gpt-realtime-2.1`은 일하는 동안 서두 발화를 할 수 있다. LiveKit 1.6.0은 추임새와 취소 가능 플래그가 있는 비동기 도구를 추가했고, Pipecat은 비동기 함수 호출을 지원하며, ElevenLabs Agents는 병렬 도구 호출을 기본으로 켰다(9월 21일). "도구가 도는 동안 무언가 말하기"는 해결됐다. 설계 질문은 다른 곳으로 옮겨 갔다.

- **취소.** 조회나 예약이 진행되는 동안 발신자가 마음을 바꾼다. 모든 도구에 취소 경로가 필요하고 음성 계층이 무엇이 취소됐는지 알아야 한다.
- **중복.** 추측 턴과 확정 턴이 같은 도구를 둘 다 실행한다. 논리적 행동마다 멱등 키를 쓴다(LiveKit은 `on_duplicate="confirm"`을 제공).
- **낡은 결과.** 백엔드가 옛 날짜로 검색하는 동안 발신자가 날짜를 정정한다. 위임마다 컨텍스트 리비전을 찍고 낡은 리비전의 결과는 버린다. OpenAI의 GPT-Live 이전 가이드가 바로 이를 권한다.
- **놓친 위임.** 듀플렉스 계층이 발신자의 답을 전사하고도 백엔드에 넘기지 않는다. LiveKit 1.8.12(11월 13일)는 이를 위해 GPT-Live 모델에 `delegation_recovery=True`를 추가했다. 어떤 스택을 쓰든 발신자가 데이터를 줬는데 백엔드가 받지 못한 턴을 센다.
- **말로 한 주장과 완료된 행동.** OpenAI는 GPT-Live로 옮기는 동안 병렬 도구 호출을 끄고, 음성 확인이 완료된 행동과 일치하는지 확인하라고 권한다. "예약되었습니다"는 모델의 의도가 아니라 예약 결과에서 생성해야 한다.

몇 분씩 도는 도구에 대한 이 패턴의 텍스트 버전은 [장시간 실행·비동기 에이전트](https://github.com/ombharatiya/ai-system-design-guide/blob/main/07-agentic-systems/13-long-running-and-async-agents.md)(영문)에 있다.

단일 S2S 프롬프트에서 GPT-Live로 옮길 때는 프롬프트를 나눈다. 말투는 음성 세션의 지시에, 비즈니스 규칙·도구·권한은 백엔드에 둔다.

---

## 프로덕션 고려사항

**가장 큰 실패는 엔티티 포착이다.** 에이전트가 이름, 이메일, 확인 코드를 잘못 들으면 그 뒤가 모두 실패한다. 2026년 9월의 tau-Elicitation 프리프린트(arXiv 2609.13602)는 텍스트 에이전트라면 완벽히 통과하는 과제에서 음성 구성 네 가지가 이름, ID, 날짜를 정확히 포착하는 견고한 성공률을 0.14~0.41로 측정했다. 확인된 포착 오류 중 고쳐진 것은 24~37%뿐이었다. 철자 말하기, 되읽기, 정정, 확인으로 이어지는 절차는 통화당 21~28초를 대가로 견고한 Pass^3를 14~31점 올렸다. 방어책은 중요한 슬롯의 확인 절차, 숫자용 DTMF, 핵심 용어 편향, 신뢰도 낮은 구간의 재질문이며, 오류 비용이 큰 곳에서는 추가 시간을 받아들인다.

**프라이버시와 보존은 엔드포인트와 공급사마다 다르다.**

| 공급사 | 알아 둘 것 |
|--------|--------------|
| OpenAI | `/v1/realtime`은 남용 감시를 위해 데이터를 30일 보관하며 무보존 대상이 될 수 있다. `/v1/live/sessions`는 제한적으로 대상이다. 파일 전사(`/v1/audio/transcriptions`)는 아무것도 보관하지 않지만 스트리밍 전사는 별도의 Realtime 엔드포인트에서 돌므로 실제 호출하는 엔드포인트를 확인한다 |
| Vapi | HIPAA 모드와 무보존을 동시에 켤 수 없고 HIPAA는 월 $2,000다 |
| ElevenLabs | BAA는 Enterprise 전용이며 무보존이 필요하다 |
| Deepgram | Flux는 엔티티 가림 요청을 거부하고 Nova 스트리밍은 지원한다 |
| AssemblyAI | 스트리밍은 부분이 아니라 최종 턴만 가리고 오디오는 가리지 않는다 |
| LiveKit | 1.7.0이 PII 가림을 오디오 녹음으로 확대했다 |

STT와 플랫폼 선택이 컴플라이언스 태세를 제약하므로 최종 텍스트만이 아니라 부분 전사와 녹음의 가림도 확인한다.

**보안.** 오디오는 인젝션 통로다. 프리프린트들은 오디오-언어 모델 13종에서 감지할 수 없는 오디오 인젝션이 79~96% 성공했고 상용 음성 에이전트의 무단 행동도 포함됐다고 보고한다(AudioHijack, arXiv 2604.14604). 동시 발화에 얹은 인젝션은 Gemini 3 Pro에 69.1%(arXiv 2607.28165), 음성 끼어들기로 전달한 탈옥은 48.7%(DuplexJail) 성공했다. 도구 인가는 음성 모델의 프롬프트가 아니라 결정적인 백엔드 정책에 둔다. 그리고 음성은 결코 인증 수단이 아니다. 복제 음성은 저렴하고(ElevenLabs Eleven v4는 오디오 10초로 복제), FBI는 2025년 5월 미국 고위 관리를 사칭한 AI 음성 메시지를 경고했으며, Pindrop은 2024년 컨택센터 사기 손실을 $12.5B로 보고한다(공급사 발표). 신원은 다른 경로로 확인한다. ElevenLabs는 이제 합성 발신자 탐지를 에이전트 가드레일로 판다(2026년 12월 14일. 검사당 $0.02, 기본 꺼짐, 무보존에서는 사용 불가). 일부 배포에는 위험 신호가 되지만 많은 의료 환경에서는 쓸 수 없다.

**관측성.** LiveKit 1.8.0은 OpenTelemetry GenAI 의미 규약으로 옮기면서(속성 이름이 호환되지 않게 변경) `realtime_inference` 스팬과 내보내기 전 프로세스 안의 PII 제거를 추가했다. Pipecat 1.9.0은 단계별 지연 분해를, LiveKit 1.8.7(10월 14일)은 실시간 에이전트의 종단 간 지연 지표를 추가했다. 위 지연 절에서 추적하라고 한 그 수치다. GPT-Live의 사용량 이벤트는 누적 스냅샷이라 합산하면 과다 집계되고, 백엔드 사용량은 따로 보고된다. 속성 이름이 바뀌므로 대시보드 질의를 프레임워크 버전에 고정한다.

---

## 평가

**OpenAI의 기기, 걷기, 뛰기 단계를 쓴다.** 먼저 합성 음성, 다음으로 사람 녹음의 재생, 그다음 독립적인 모의 발신자다. 작업 결과는 전사가 아니라 백엔드 상태(예약이 맞는 날짜로 됐는가)로 확인한다. 음향 스트레스(소음, 억양, 8kHz 오디오)와 언어별 묶음을 추가한다.

**전사만이 아니라 오디오로 채점한다.** 2026년 12월 11일부터 GPT-6.3 Astra는 Responses API에서 녹음을 직접 받으므로, 판정자가 전사에서 사라지는 말 겹침, 침묵, 어조를 들을 수 있다. 한도는 녹음당 20분, 오디오 입력 분당 약 $0.0096(산출값)이며 Bedrock이나 Google Cloud에서는 쓸 수 없다.

**실제 실패를 잡는 지표:** 쓸모 있는 음성 답변까지의 중앙값과 p95, 잘못된 끼어들기 비율, p95 엔드포인팅 지연, 엔티티의 정확한 포착률, 백엔드에서 확인한 작업 성공, 인계 비율. Sierra의 준비 점검표는 지연, 턴 전환, 듣기, 맥락, 행동, 가드레일, 인계를 다룬다.

| 벤치마크 | 측정 대상 | 현재 수치 |
|-----------|------------------|-----------------|
| **tau-Voice** (Sierra, arXiv 2603.13686, 2026년 3월) | 소음, 억양, 끼어들기가 있는 완전 듀플렉스 음성에서 도구를 쓰는 작업 | 텍스트 에이전트 85%, 음성은 깨끗한 오디오에서 31-51%, 현실 조건에서 26-38%. 실패의 79-90%가 에이전트 행동 |
| **tau-bench 음성 리더보드** (Sierra, 1.x) | 소매, 항공, 통신, 은행 | `gpt-live-1` pass@1 81.7%(출시 보도에 따르면 medium effort의 GPT-6 Astra와 짝지음), Pine Voice Preview 75.4%, `grok-voice-think-fast-1.0` 67.3%. tau-bench 2.0.0(10월 19일)은 6개 언어 묶음, 고정된 음성 벤치마크, 200개 과제의 엔티티 포착 도메인을 추가했고 릴리스 노트는 점수를 1.x와 비교할 수 없다고 밝힌다 |
| **tau-Voice 2.0, Artificial Analysis 실행** (독립, 3회 평균, 2026년 12월 16일 확인) | 같은 계열의 작업, 실행 주체 하나 | Phonic 1.1(High) 87.1%, Astra를 쓰는 GPT-Live-1 80.4%, Gemini 4 Live(High) 79.3%, Sol을 쓰는 GPT-Live-1 74.7%, Grok Voice 3.0 66.9%, Gemini 3.8 Live Extended Thinking 65.1%, `gpt-realtime-2.1`(High) 35.8%, Gemini 3.8 Live 35.6%. GPT-Live에는 다른 모델에 없는 Sierra의 추가 위임 지시가 주어진다. 사이트의 요약 열은 아직 이전 1.0 점수를 보여 준다 |
| **tau-Elicitation** (arXiv 2609.13602, 프리프린트) | 이름, ID, 날짜의 정확한 포착 | 견고한 정확 성공 0.14-0.41 |
| **tau-Multilingual** (arXiv 2609.35820, 프리프린트) | 영어 외 작업 | 스페인어, 포르투갈어, 힌디어는 영어와 3.2점 이내, 한국어 -14.7, 중국어(만다린) -8.4 |
| **APEX-Voice** (arXiv 2609.34973, 프리프린트) | 전문적인 다단계 워크플로 | Pass@1 25%를 넘는 프런티어 음성 시스템 없음, 최고 Reliable@3 10.8%, 상태를 유지하는 조율이 주된 실패 |
| **Artificial Analysis 음성-음성** | 추론, 대화 역학, 지연 | Big Bench Audio는 포화(상위 점수 97.6~99.7%). Conversational Dynamics: StepAudio 3 98.9%(단 첫 오디오까지 8.83초), Sol을 쓰는 GPT-Live-1 97.3%, Grok Voice 3.0 97.0%, Gemini 4 Live(High) 95.6%. 종합 지수: Phonic 1.1 90, Gemini 4 Live(High) 87, Grok Voice 3.0 86, Astra를 쓰는 GPT-Live-1 84 |

듀플렉스 점수를 어떤 백엔드가 냈는지 확인한다. 같은 음성 계층도 뒤의 모델에 따라 점수가 크게 다르다. 도구는 일부 따라왔다. OpenAI Agents SDK는 v0.21.0에서 음성 테스트 모듈을 추가하고 0.23.0에서 기본 음성 STT 모델을 `gpt-transcribe`로 바꿨으며(모델을 고정하지 않은 사람에게는 조용한 교체), Pipecat은 LLM 판정자가 있는 스크립트형 평가 CLI를 제공한다. [에이전트 시스템 평가](../07-agentic-systems/10-evaluating-agentic-systems.md) 참고.

---

## 규제와 고지

| 규칙 | 상태 | 음성 에이전트에 주는 의미 |
|------|--------|---------------------------------|
| **EU AI Act 제50조** | 2026년 8월 2일부터 적용. 이미 출시된 시스템의 표시 유예 기간은 연장 없이 2026년 12월 2일 종료돼, 범위에 드는 모든 합성 오디오 생성기가 이제 표시해야 한다 | 첫 상호작용에서 AI와 대화 중임을 밝힌다. 집행위원회의 7월 20일 지침은 에이전트가 누구를 대신해 행동하는지도 밝혀야 하고, AI에 대한 일반적 인식만으로 상호작용이 명백해지지는 않는다고 말한다 |
| **EU 표시 실천강령** (2026년 6월 10일 최종) | 자발적 준수 경로 | 최소 두 겹의 표시(서명된 메타데이터와 감지할 수 없는 워터마크). 오디오만 있는 콘텐츠에는 음성 고지 허용 |
| **미국 FCC 24-17** (2024년 2월) | 시행 중 | AI 생성 음성은 TCPA상 "인공 또는 사전 녹음 음성"이므로 발신 AI 통화에는 사전 명시적 동의가 필요하다(텔레마케팅은 서면 동의). 통화마다 동의 장부를 유지한다 |
| **FCC 24-84** (2024년 8월) | 제안된 규칙, 최종 규칙은 찾지 못함 | 동의를 받을 때와 통화 시작마다 AI 고지를 요구하게 된다. 어쨌든 고지한다 |
| **FCC 동의 철회** (FCC 26-67, 2026년 9월 30일 채택) | 최종 규칙. **2026년 11월 25일부터 시행**, 연기 공지는 찾지 못함. 함께 나온 제안(답변 기한 2026년 12월 28일)은 철회 이행 기한 단축, 전체 철회 방법, 양방향 문자, 계열사에 관해 묻는다 | AI 음성을 인공 음성으로 다루는 FCC 24-17을 통해 AI 음성 통화에도 미친다. 2024년의 전체 철회 규칙을 대체한다. 발신자는 거부를 해당 정보성 통화 범주로 한정할 수 있지만, 텔레마케팅 거부는 여전히 모든 텔레마케팅을 끝낸다. 한 가지 방법(음성 에이전트라면 자동 음성이나 키 입력 거부)만 인정하려면 통화에서 분명하고 눈에 띄게 알려야 한다. 그렇지 않으면 합리적인 요청이 모두 인정되므로, 말로 한 거부를 인식하고 범위와 채널을 기록한다 |
| **캘리포니아 AB 2905** | 2025년 1월 1일 시행 | 자동 다이얼 메시지를 재생하기 전에 실제 사람의 음성으로 AI 생성 음성임을 고지해야 한다 |
| **텍사스 TRAIGA** | 2026년 1월 1일 시행 | 정부 기관과 의료 제공자의 고지 의무, 음성 지문은 생체 식별자 |
| **컴패니언 챗봇 법** | 캘리포니아(SB 243), 뉴욕, 뉴햄프셔, 하와이에서 제정. 8개 주가 2027년 중 추가 시행(코네티컷, 오리건, 워싱턴은 1월 1일) | 음성 제품이 컴패니언이라면 AI 고지와 미성년자 보호 |

**설계상의 결과:** 인사말에서 AI라는 사실과 대신하는 업체를 밝히는 음성 고지를 고정된 대본으로 만들고(듀플렉스 모델이 글자 그대로 읽지 못하면 TTS로), 모든 합성 오디오에 워터마크를 넣는다. Gemini Live는 이미 오디오에 SynthID를 넣는다. 워터마크는 사기 통제가 아니라 컴플라이언스 신호로 다룬다. 발표된 공격이 흔한 오디오 워터마크(AudioSeal, WavMark, SilentCipher, Perth)를 제거하고, 탐지기는 자사 출력만 다룬다. Cartesia Sonic 3.6과 AssemblyAI-TTS-1.1은 이제 모든 클립에 워터마크를 넣고, OpenAI는 자사 신호용 출처 확인 API를 제공한다. 플랫폼은 탐지기 여럿을 함께 돌려야 하며, 탐지되지 않았다는 결과는 "사람"이 아니라 "알 수 없음"으로 처리한다.

**음성 복제와 아바타.** 복제한 음성마다 동의 기록을 보관한다(Gemini Flash-Lite TTS의 음성 복제는 동의 확인이 필요하고, 테네시의 ELVIS Act는 음성 초상을 보호한다). 맞춤 음성은 이제 양대 API에서 자체 제공되므로(10월 16일 정식 출시된 GPT-Live용 OpenAI prompt-to-voice, 재사용 가능한 `voice_` ID를 반환하는 11월 4일 Gemini 3.8 TTS 음성 리믹싱), 음성 신원 거버넌스는 전문 복제 공급사만이 아니라 대형 클라우드의 TTS에도 적용된다. 음성 에이전트에는 얼굴도 생기고 있다. Google의 Live Avatar가 9월 25일 Gemini Enterprise에서 정식 출시됐다고 보도됐고, Tavus는 자체 연구 참가자의 48%가 1분 통화 뒤 자사 Griffin 아바타를 실제 사람으로 믿었다고 보고한다(공급사 발표). 위의 모든 고지 의무가 아바타 에이전트에도 적용된다. [멀티모달 생성](../19-multimodal-generation/01-multimodal-generation.md)과 [AI 거버넌스와 컴플라이언스](../13-reliability-and-safety/04-ai-governance-and-compliance.md) 참고.

---

## 솔직한 성숙도 평가

2026년 12월에 잘 되는 것: 맞장구와 끼어들기를 처리하는 듀플렉스 턴 전환, 침묵 임계값보다 나은 오디오 턴 감지, 진행 상황을 말해 주는 비동기 도구, 모델 공급사로의 직접 SIP, 그리고 많은 경우 모델이 아니라 플랫폼 요금이 지배할 만큼 낮아진 원시 오디오 가격.

아직 어려운 것: 이름, ID, 날짜의 정확한 포착, 상태를 유지하는 다단계 워크플로(APEX-Voice에서 Pass@1 25%를 넘는 시스템 없음), 주요 유럽 언어 밖의 비영어 품질, 긴 통화의 세션·연결 한도, 듀플렉스 모델에서의 문구 그대로의 컴플라이언스 발화, 오디오 프롬프트 인젝션.

배포도 이를 반영한다. Taco Bell은 약 890개 매장에서 Omilia의 음성 주문을 운영한다(2026년 7월). 2025년 "물 18,000잔" 주문이 화제가 되며 앞선 출시가 늦춰진 뒤로는 매장을 골라서 적용한다. 7월에 보도된 Metrigy 설문에서는 소비자의 80%가 사람 주문 접수원을 선호했다. 프로덕션 패턴은 주문의 상식 범위 제한, 매장별·시간대별 사람 전환 스위치, 게이트 지표로서의 개입 비율이다.

**능력 격차는 좁혀졌지만 추론을 붙였을 때만 그렇다.** 2026년 3월 tau-Voice 논문은 현실 조건에서 음성 에이전트가 동급 텍스트 에이전트 작업 능력의 약 30~45%를 유지한다고 했다. 5월 Sierra는 프런티어를 67%(`grok-voice-think-fast-1.0`), 텍스트의 약 79%로 보고했다. 2025년 8월 `gpt-realtime-1.0`의 30%에서 오른 것이다. 12월의 선두는 음성 계층에 추론 백엔드나 사고 모드를 짝지어 tau-Voice 2.0에서 79~87%에 이른다. 추론 없는 일반 음성-음성은 같은 보드에서 약 36%다(Artificial Analysis, 2026년 12월 16일). 버전이 다르므로 추세선이 아니라 격차를 읽는다.

**음성은 여전히 "마이크를 단 텍스트 에이전트"가 아니다.** 남은 격차는 대부분 엔티티를 정확히 듣는 것과 긴 통화에서 상태를 유지하는 것이다. 그에 맞춰 설계한다. 중요한 슬롯을 명시적으로 확인하고, 기준 상태를 백엔드에 두고, 사람에게 넘기는 경로를 유지하고, 소음, 끼어들기, 8kHz 오디오에서 평가한다.

---

## 면접 질문

### Q: 음성 에이전트의 지연 예산을 설명하라. 밀리초는 어디에 쓰이고 가장 큰 레버는 무엇인가?

**좋은 답변:**
사람은 턴 사이에 약 200ms를 두고, 프로덕션 에이전트는 0.8~1.3초 정도다. Pipecat의 예시 캐스케이드 1.044초가 좋은 기준이다. 엔드포인팅 200ms, 최종 전사 125ms, LLM 첫 토큰 336ms, 턴 완료 24ms, TTS 첫 오디오 359ms다. Artificial Analysis는 후보로 삼을 만한 추론 가능 음성 모델 대부분을 첫 오디오까지 0.41~1.35초로 측정하지만, 첫 오디오는 추임새일 수 있으므로 S2S가 쓸모 있는 답까지 자동으로 더 빠른 것은 아니다. 스트리밍은 필수지만 전체 길이 항목만 없애고 첫 청크 항목은 없애지 못한다. 발신자가 멈춘 뒤 엔드포인팅, 최종 전사, 첫 토큰, 첫 오디오가 여전히 직렬로 돈다. 그래서 스트리밍 다음으로 가장 큰 레버는 엔드포인팅이다. 침묵 시간 제한 대신 오디오 턴 감지기를 쓰고, LLM 호출이 50~70% 늘어나는 것을 감당할 수 있으면 이른 턴 종료와 추측 생성을 더하되, 부작용이 있는 도구는 턴이 확정될 때까지 보류한다. 그다음 추론을 말하는 경로에서 빼고(먼저 응답한 뒤 위임하고, 낮은 effort를 실제로 지원하는 백엔드를 고른다), 실제 동시성에서의 첫 오디오 지연으로 TTS를 고른다. 쓸모 있는 답까지의 중앙값과 p95를 단순 응답과 따로 측정하겠다.

### Q: 체인형 파이프라인, 단일 음성-음성 모델, 백엔드가 있는 듀플렉스 프런트엔드 중 어떻게 고르는가?

**좋은 답변:**
통화가 무엇을 보장해야 하는지에서 시작한다. 문구 그대로의 고지, 단계별 감사와 가림, 도메인 STT 모델이 필요하면 체인형 파이프라인을 쓴다. 경계마다 텍스트가 있어 로그, 교체 가능한 부품, 정책을 걸 자리가 생긴다. 작업이 얕고 자연스러움이 가장 중요하면 단일 음성-음성 모델이 가장 단순하다. 빠른 모드의 Gemini 4 Live는 발신자 오디오 분당 약 $0.005, 에이전트 오디오 분당 약 $0.018로 저렴하지만 사고를 올리면 그 몇 배가 된다. Realtime API에서는 통화 길이에 따라 늘어나는 비용과 60분 세션 상한을 주시한다. 도구와 규칙을 갖춘 텍스트 에이전트가 이미 있거나 실제 추론이 필요하면 GPT-Live 같은 듀플렉스 프런트엔드를 앞에 둔다. 활성 분당 $0.05와 백엔드 토큰으로 자연스러운 턴 전환을 얻고, 백엔드가 상태와 도구 권한을 책임지는 깔끔한 분리가 생긴다. 대가는 엔지니어링이다. 음성 컨텍스트가 압축되고, 발신자가 정정하면 낡은 결과가 생기고, 대본을 그대로 읽지 못한다. 그래서 기준 상태를 애플리케이션에 두고, 위임마다 버전을 매기고, 필수 고지는 TTS로 보낸다. 오디오 프롬프트 인젝션이 통하므로 어떤 경우든 도구 인가는 음성 모델 밖에 둔다.

---

## 참고 문헌

- OpenAI, [Voice agents guide](https://developers.openai.com/api/docs/guides/voice-agents), [GPT-Live conversations](https://developers.openai.com/api/docs/guides/live-conversations), [GPT-Live migration](https://developers.openai.com/api/docs/guides/live-migration), [voice latency and cost](https://developers.openai.com/api/docs/guides/voice-latency-cost), and [SIP](https://developers.openai.com/api/docs/guides/voice-sip)
- Google, [Gemini 4 Live model page](https://ai.google.dev/gemini-api/docs/models/gemini-4-live), [Live API session management](https://ai.google.dev/gemini-api/docs/live-api/session-management), and [deprecations](https://ai.google.dev/gemini-api/docs/deprecations)
- Sierra, "tau-Voice: Benchmarking Full-Duplex Voice Agents on Real-World Domains" (arXiv:2603.13686), the [tau-Voice benchmarking post](https://sierra.ai/blog/tau-voice-benchmarking-real-time-voice-agents-on-real-world-tasks), and the [tau-bench leaderboard](https://taubench.com/)
- LiveKit, [turn detector docs](https://docs.livekit.io/agents/build/turns/turn-detector/), [adaptive interruption handling](https://livekit.com/blog/adaptive-interruption-handling), and [Agents releases](https://github.com/livekit/agents/releases)
- Pipecat, [releases](https://github.com/pipecat-ai/pipecat/releases) and [Smart Turn v3](https://huggingface.co/pipecat-ai/smart-turn-v3)
- Deepgram, [Flux TTS overview](https://developers.deepgram.com/docs/flux-tts/overview) and [changelog](https://developers.deepgram.com/changelog); ElevenLabs, [changelog](https://elevenlabs.io/docs/changelog); AssemblyAI, [changelog](https://www.assemblyai.com/changelog); Cartesia, [changelog](https://docs.cartesia.ai/changelog/2026)
- Hugging Face, [Open ASR Leaderboard](https://huggingface.co/spaces/hf-audio/open_asr_leaderboard)
- Artificial Analysis, [speech-to-speech](https://artificialanalysis.ai/speech-to-speech) and [text-to-speech](https://artificialanalysis.ai/text-to-speech/leaderboard) leaderboards
- Twilio, [Media Streams WebSocket messages](https://www.twilio.com/docs/voice/media-streams/websocket-messages)
- FCC, [Declaratory Ruling FCC 24-17 on AI-generated voices](https://docs.fcc.gov/public/attachments/FCC-24-17A1.pdf)
- Federal Register, [FCC 26-67 final rule on revoking robocall consent](https://www.federalregister.gov/documents/2026/10/26/2026-21821/enhancing-the-ability-of-consumers-to-control-the-robocalls) (October 26, 2026) and the [companion proposed rule](https://www.federalregister.gov/documents/2026/10/26/2026-21820/modernizing-the-ability-of-consumers-to-control-robocalls)
- AWS, [Amazon Nova 2.5 Sonic general availability](https://aws.amazon.com/about-aws/whats-new/2026/10/amazon-nova-2.5-Sonic/) (October 5, 2026); xAI, [release notes](https://docs.x.ai/docs/release-notes)
- European Commission, [Article 50 transparency guidelines](https://digital-strategy.ec.europa.eu/en/library/guidelines-transparency-obligations-providers-and-deployers-ai-systems) and [Code of Practice on AI-generated content](https://digital-strategy.ec.europa.eu/en/policies/code-practice-ai-generated-content)
- Cekura, [voice AI evaluation metrics](https://www.cekura.ai/blogs/voice-ai-evaluation-metrics)

---

*이전: [안전과 거버넌스](../17-tool-use-and-computer-agents/07-safety-and-governance.md) · 다음: [멀티모달 생성](../19-multimodal-generation/01-multimodal-generation.md)*
