// SAA-C03 종합 모의고사 Set 3 — 심화 100문항 (4개 도메인 혼합, 신규 시나리오)
// 난이도: 실제 시험 수준보다 한 단계 높은 심화.
// 각 문항: { q, options[4], answer(0-based), explain }
// 보기 순서는 무작위화되어 정답 위치(A~D)가 고르게 분산되어 있다.

const practiceExam = [
  {
    "q": "글로벌 전자상거래의 장바구니 데이터를 전 리전에서 저지연으로 읽고 쓰며, 리전 장애에도 지속되어야 한다. 스키마는 단순 키-값이고 관리 부담을 최소화한다. 가장 적합한 것은?",
    "options": [
      "S3",
      "ElastiCache 단일 리전",
      "DynamoDB 글로벌 테이블(온디맨드)",
      "RDS Multi-AZ"
    ],
    "answer": 2,
    "explain": "단순 키-값·전 리전 저지연·리전 장애 지속·관리 최소화는 DynamoDB 글로벌 테이블(온디맨드)이 최적이다. RDS 단일 리전·단일 Redis는 글로벌 복원력이 약하다."
  },
  {
    "q": "글로벌 애플리케이션의 정적·동적 콘텐츠를 하나의 도메인으로 제공하면서, 경로별로 S3(정적)와 ALB(동적) 오리진으로 라우팅하려 한다. 가장 적합한 것은?",
    "options": [
      "CloudFront 다중 오리진 + 캐시 동작(behavior) 경로 라우팅",
      "S3만 사용",
      "Route 53만으로 경로 라우팅",
      "ALB만 사용"
    ],
    "answer": 0,
    "explain": "CloudFront는 여러 오리진과 경로별 캐시 동작으로 /static은 S3, /api는 ALB로 라우팅하며 단일 도메인·엣지 캐싱을 제공한다. Route 53은 경로 기반 라우팅을 못 한다."
  },
  {
    "q": "멀티 계정 조직에서 중앙 네트워크 계정이 공유 인터페이스 엔드포인트(PrivateLink)를 두고 여러 계정이 같은 AWS 서비스/SaaS에 프라이빗 접근하게 하려 한다. 엔드포인트 비용 중복을 줄이려 한다. 가장 적합한 것은?",
    "options": [
      "중앙 VPC에 인터페이스 엔드포인트를 두고 Transit Gateway로 공유 접근",
      "퍼블릭 엔드포인트로 접근",
      "VPC 피어링 full mesh",
      "계정마다 인터페이스 엔드포인트 생성"
    ],
    "answer": 0,
    "explain": "중앙 VPC에 인터페이스 엔드포인트를 두고 TGW로 라우팅하면 엔드포인트를 공유해 계정별 중복 생성 비용을 줄인다. 계정마다 엔드포인트를 두면 시간당 비용이 중복된다."
  },
  {
    "q": "비용을 아끼려 S3 데이터를 교차 리전 복제(DR용)하는데, 복제 대상이 대부분 접근되지 않는다. 복제본 저장 비용을 줄이려면?",
    "options": [
      "복제를 끈다",
      "대상 버킷에서 복제본을 저비용 클래스(예: Standard-IA/Glacier)로 수명주기 전환",
      "원본을 Glacier로 옮긴다",
      "복제본을 매일 삭제"
    ],
    "answer": 1,
    "explain": "복제는 유지하되 대상 버킷 수명주기로 복제본을 저비용 클래스로 전환하면 DR 사본의 저장 비용을 낮춘다. 복제 중단·삭제는 DR을 깨고, 원본 아카이브는 운영 접근을 해친다."
  },
  {
    "q": "실시간 스트리밍 분석에서 수 초 이내 윈도우 집계(합계·평균)를 SQL로 수행하고 결과를 대시보드로 보내려 한다. 서버 관리를 피한다. 가장 적합한 것은?",
    "options": [
      "Redshift 로드 후 쿼리",
      "Glue 배치 ETL",
      "Athena 배치 쿼리",
      "Kinesis Data Analytics(Managed Service for Apache Flink)"
    ],
    "answer": 3,
    "explain": "스트림에 대한 실시간 윈도우 집계는 Managed Service for Apache Flink(구 Kinesis Data Analytics)가 서버리스로 수행한다. Athena·Glue·Redshift는 배치 지향이라 초 단위 실시간에 부적합하다."
  },
  {
    "q": "외부 파트너에게 S3 객체를 시간 제한부로 안전하게 제공하되, AWS 자격 증명을 주지 않고 브라우저로 다운로드만 가능하게 하려 한다. 가장 적합한 것은?",
    "options": [
      "루트 키 공유",
      "IAM 사용자 발급",
      "버킷을 퍼블릭으로",
      "사전 서명된 URL(presigned URL)"
    ],
    "answer": 3,
    "explain": "사전 서명 URL은 만료 시간이 있는 임시 접근 링크로, 자격 증명 공유 없이 특정 객체 다운로드를 허용한다. 퍼블릭화·IAM 사용자·루트 공유는 과도하거나 위험하다."
  },
  {
    "q": "Aurora Serverless v2로 변동 부하를 처리하는데, 급격한 스파이크에서 스케일이 못 따라가 지연이 생긴다. 안정성을 높이려면?",
    "options": [
      "최소 ACU를 상향해 기준 용량을 확보하고 상한을 넉넉히 설정",
      "DynamoDB로 전면 교체",
      "읽기 복제본만 추가",
      "프로비저닝으로 되돌려 최대 고정"
    ],
    "answer": 0,
    "explain": "Serverless v2는 최소 ACU가 낮으면 급증 시 확장 여력이 부족할 수 있으므로, 최소 ACU를 올려 기준 용량을 확보하고 상한을 넉넉히 둔다. 프로비저닝 최대 고정은 유휴 낭비다."
  },
  {
    "q": "피크가 분 단위로 급변하는 서비스에서 Auto Scaling이 뒤늦게 반응해 지연이 생긴다. 과거 패턴(매일 유사)이 있고 급작스런 변동도 있다. 가장 적합한 조합은?",
    "options": [
      "단순 조정만",
      "수동 조정",
      "최소 용량을 피크로 고정",
      "예측 조정(predictive) + 대상 추적(target tracking) 병행"
    ],
    "answer": 3,
    "explain": "반복 패턴은 예측 조정으로 미리 용량을 준비하고, 실시간 변동은 대상 추적으로 대응하는 병행이 효과적이다. 피크 고정은 유휴 낭비, 수동은 부담이 크다."
  },
  {
    "q": "비용을 아끼려 Graviton(arm64) 인스턴스로 전환을 검토한다. 일반적으로 가장 적합한 상황은?",
    "options": [
      "오픈소스·관리형 런타임(다수 언어/DB/캐시)에서 가격 대비 성능을 높이려는 경우",
      "arm 미지원 상용 소프트웨어",
      "아키텍처 호환성 검증이 전혀 불가능한 경우",
      "x86 전용 라이선스·바이너리에 강하게 묶인 레거시"
    ],
    "answer": 0,
    "explain": "Graviton은 다수 오픈소스·관리형 런타임에서 가격 대비 성능이 우수해 비용 절감에 적합하다. x86 전용 바이너리·미지원 상용 SW에 묶이면 전환이 어렵다."
  },
  {
    "q": "프로덕션에서 수요 예측이 어려운 신규 서비스의 컴퓨팅 비용을 통제하되, 기준 부하만큼은 약정 할인으로 아끼고 초과분은 유연하게 쓰려 한다. 가장 적합한 조합은?",
    "options": [
      "기준 부하는 Savings Plans로 커버, 변동 초과분은 On-Demand/Spot",
      "전량 On-Demand",
      "전량 3년 Standard RI",
      "전량 Spot"
    ],
    "answer": 0,
    "explain": "기준(baseline) 부하를 Savings Plans로 약정 할인받고, 예측 어려운 초과분은 On-Demand/Spot으로 유연하게 처리하는 혼합이 비용·유연성 균형에 맞다. 전량 약정·전량 온디맨드·전량 Spot은 각각 비효율/고비용/불안정하다."
  },
  {
    "q": "프라이빗 서브넷의 애플리케이션이 외부 HTTPS API 몇 개만 호출한다. NAT 비용을 줄이려 아웃바운드 대상을 제한하고 가능하면 프라이빗 경로를 쓰려 한다. 가장 적합한 접근은?",
    "options": [
      "대상이 AWS 서비스면 인터페이스/게이트웨이 엔드포인트, 외부면 NAT를 쓰되 egress를 최소화",
      "VPN으로 모든 외부 호출",
      "퍼블릭 서브넷으로 이전",
      "모든 트래픽을 인터넷 게이트웨이로"
    ],
    "answer": 0,
    "explain": "AWS 서비스 대상은 VPC 엔드포인트로 NAT를 우회해 비용을 줄이고, 진짜 외부 HTTPS만 NAT로 보내되 egress를 최소화한다. 전면 IGW·퍼블릭 이전은 보안·비용에 불리하다."
  },
  {
    "q": "데이터 레이크에서 Athena 쿼리가 많은 팀 간 비용을 분리·제한하려 한다(팀별 스캔 한도). 가장 적합한 것은?",
    "options": [
      "IAM 정책으로 쿼리 금지",
      "단일 워크그룹 공유",
      "Athena 워크그룹(팀별) + 쿼리당/워크그룹 데이터 스캔 한도",
      "Redshift로 이전"
    ],
    "answer": 2,
    "explain": "Athena 워크그룹으로 팀을 분리하고 데이터 스캔 한도·결과 위치·암호화를 워크그룹 단위로 통제·과금 분리한다. 단일 워크그룹은 분리가 안 된다."
  },
  {
    "q": "보안 사고 대응을 자동화한다. GuardDuty가 손상된 EC2를 탐지하면 즉시 격리(보안 그룹 교체)·스냅샷·티켓 생성을 수행하려 한다. 가장 적합한 조합은?",
    "options": [
      "GuardDuty → EventBridge → Step Functions/Lambda(격리·스냅샷·알림)",
      "CloudTrail → 이메일",
      "Config → 수동 대응",
      "GuardDuty → S3 저장만"
    ],
    "answer": 0,
    "explain": "GuardDuty 발견을 EventBridge로 받아 Step Functions/Lambda로 격리·포렌식 스냅샷·티켓 생성을 오케스트레이션한다. 저장·수동 대응은 자동화가 아니다."
  },
  {
    "q": "글로벌 쓰기 지연을 줄이기 위해 각 지역에서 로컬 쓰기를 받고 전역 복제하는 키-값 저장소가 필요하다. 충돌은 \"마지막 쓰기 우선\"으로 처리해도 된다. 완전관리형으로 가장 적합한 것은?",
    "options": [
      "Aurora Global Database",
      "ElastiCache",
      "DynamoDB 글로벌 테이블(멀티 리전·멀티 액티브)",
      "RDS 크로스 리전 복제본"
    ],
    "answer": 2,
    "explain": "DynamoDB 글로벌 테이블은 멀티 리전 멀티 액티브 쓰기와 LWW 충돌 해결을 제공하는 완전관리형 키-값이다. Aurora Global은 단일 쓰기 리더, RDS 복제본은 읽기 전용이다."
  },
  {
    "q": "데이터 전송·저장 비용을 줄이려 로그를 수집 단계에서 압축·필터링하려 한다. 에이전트에서 전처리해 불필요 로그를 버리고 압축 전송하려면 일반적으로?",
    "options": [
      "CloudWatch 에이전트/Fluent Bit로 필터·압축 후 전송",
      "모든 원시 로그를 그대로 전송",
      "로그를 끄기",
      "로그를 인스턴스 스토어에만"
    ],
    "answer": 0,
    "explain": "수집 에이전트(CloudWatch 에이전트·Fluent Bit)에서 필터링·압축·샘플링하면 전송·저장 비용을 줄인다. 원시 전면 전송은 비용이 크고, 로그 비활성·로컬 전용은 가시성·내구성을 해친다."
  },
  {
    "q": "프로덕션 트래픽의 민감 데이터가 로그에 남지 않도록, API Gateway/ALB 접근 로그에서 특정 필드를 마스킹하거나 수집을 제어하려 한다. 가장 적합한 접근은?",
    "options": [
      "로그를 퍼블릭 S3에",
      "로그를 영구 무삭제 보관만",
      "로깅 구성에서 민감 필드 제외/마스킹 + CloudWatch Logs 데이터 보호 정책",
      "모든 로깅을 끈다"
    ],
    "answer": 2,
    "explain": "CloudWatch Logs 데이터 보호 정책으로 민감 데이터(PII)를 자동 마스킹하고, 로깅 구성에서 불필요 필드를 제외한다. 로깅 전면 중단·퍼블릭 저장은 가시성·보안을 해친다."
  },
  {
    "q": "온프레미스 애플리케이션이 지연 때문에 일부 상태 저장(stateful) 컨테이너를 사용자 구내에서 실행하되, AWS API·관리 평면과 일관되게 운영해야 한다(같은 리전 서비스처럼). 가장 적합한 것은?",
    "options": [
      "AWS Outposts",
      "Local Zones",
      "Snowball Edge Compute",
      "Wavelength"
    ],
    "answer": 0,
    "explain": "Outposts는 AWS 하드웨어를 고객 데이터센터에 두고 같은 API/서비스로 운영하는 완전 하이브리드다. Local Zones/Wavelength는 AWS 소유 엣지 위치, Snowball Edge는 일시적/엣지 처리에 가깝다."
  },
  {
    "q": "대용량 미디어 트랜스코딩 파이프라인에서, 수요에 따라 수백 개 작업을 병렬로 처리하되 유휴 비용을 없애고 관리형으로 운영하려 한다. 가장 적합한 조합은?",
    "options": [
      "On-Demand EC2 고정 플릿",
      "S3 이벤트 → SQS → AWS Batch(Fargate/Spot) 또는 전용 MediaConvert",
      "단일 대형 EC2 상시",
      "Lambda로 장시간 변환(15분 초과)"
    ],
    "answer": 1,
    "explain": "큐 기반으로 Batch(Fargate/Spot)나 관리형 MediaConvert를 쓰면 수요에 따라 확장·축소하고 유휴 비용을 없앤다. 단일 EC2 상시·고정 플릿은 유휴 낭비, Lambda는 15분 한계가 있다."
  },
  {
    "q": "대규모 배치 데이터 변환이 간헐적으로 실행되고, 입력 크기에 따라 수십~수백 병렬이 필요하다. 상태 저장 없이 짧은 작업이 대부분이고 일부는 길다. 비용·관리 최적 조합은?",
    "options": [
      "모두 Lambda로(15분 초과 포함)",
      "짧은 작업은 Lambda, 긴/대규모는 AWS Batch(Fargate/Spot), 오케스트레이션은 Step Functions",
      "모든 작업을 단일 EC2에서 순차",
      "상시 EMR 클러스터"
    ],
    "answer": 1,
    "explain": "짧은 병렬 작업은 Lambda, 장시간·대규모는 Batch(Fargate/Spot)로 나누고 Step Functions로 오케스트레이션하면 비용·관리가 최적화된다. 단일 EC2 순차·상시 EMR·전량 Lambda(15분 한계)는 부적합하다."
  },
  {
    "q": "프로덕션 트래픽을 신버전으로 1%→10%→100% 점진 전환하며 지표로 안전성을 검증하는 서버리스 배포를 하려 한다(Lambda). 가장 적합한 것은?",
    "options": [
      "API Gateway 스테이지 수동 전환",
      "Blue/Green을 EC2로",
      "Lambda 가중 별칭(weighted alias) + CodeDeploy 카나리/선형 배포",
      "Lambda 버전만 수동 게시"
    ],
    "answer": 2,
    "explain": "Lambda 별칭의 가중 라우팅과 CodeDeploy의 카나리/선형 구성으로 트래픽을 점진 전환하고 경보로 자동 롤백한다. 수동 게시·스테이지 전환은 점진·자동 롤백이 약하다."
  },
  {
    "q": "웹 계층이 상태를 외부화했지만, 로그인 세션 토큰 검증이 백엔드마다 중복되어 지연·불일치가 발생한다. API Gateway에서 중앙 검증(JWT/OIDC)으로 옮기려 한다. 가장 적합한 것은?",
    "options": [
      "API Gateway JWT 오소라이저(또는 Lambda 오소라이저)",
      "각 Lambda에서 검증 유지",
      "WAF 규칙으로 토큰 검사",
      "CloudFront 서명 쿠키"
    ],
    "answer": 0,
    "explain": "API Gateway의 JWT 오소라이저(HTTP API) 또는 Lambda 오소라이저로 요청 입구에서 토큰을 중앙 검증한다. 백엔드 중복 검증은 불일치·지연을, WAF·서명 쿠키는 용도가 다르다."
  },
  {
    "q": "EventBridge로 여러 SaaS·내부 이벤트를 수집해 라우팅하는데, 일부 이벤트 스키마가 불명확하다. 스키마를 발견·버전 관리하고 코드 바인딩을 생성하려 한다. 가장 적합한 것은?",
    "options": [
      "SQS 속성",
      "Glue Data Catalog",
      "DynamoDB 스트림",
      "EventBridge 스키마 레지스트리(스키마 발견)"
    ],
    "answer": 3,
    "explain": "EventBridge 스키마 레지스트리는 이벤트 스키마를 자동 발견·버전 관리하고 코드 바인딩을 생성한다. Glue 카탈로그는 데이터 레이크 테이블용으로 이벤트 스키마와 다르다."
  },
  {
    "q": "멀티 계정에서 IAM Identity Center로 SSO를 쓰는데, 특정 권한 집합(permission set)의 세션 시간을 짧게 하고 MFA를 강제하려 한다. 가장 적합한 것은?",
    "options": [
      "계정별 IAM 사용자 생성",
      "액세스 키 발급",
      "루트 로그인 사용",
      "권한 집합의 세션 지속시간 단축 + IdP/Identity Center에서 MFA 강제"
    ],
    "answer": 3,
    "explain": "Identity Center 권한 집합의 세션 시간을 줄이고 MFA를 강제해 최소 권한·짧은 수명을 구현한다. IAM 사용자·루트·액세스 키는 SSO 모델과 거리가 멀고 위험하다."
  },
  {
    "q": "보안 요건상 S3 버킷은 특정 VPC 엔드포인트를 통해서만 접근해야 하고, 그 외 경로(인터넷·다른 VPC)는 모두 거부되어야 한다. 가장 적합한 조합은?",
    "options": [
      "보안 그룹으로 S3 제한",
      "NACL로 S3 IP 차단",
      "S3 Block Public Access만",
      "S3 버킷 정책에 aws:sourceVpce 조건으로 허용 외 Deny + 엔드포인트 정책"
    ],
    "answer": 3,
    "explain": "S3는 네트워크 보안 그룹/NACL로 직접 제한되지 않으므로, 버킷 정책의 aws:sourceVpce(또는 aws:sourceVpc) 조건으로 특정 엔드포인트만 허용하고 나머지를 Deny한다. 엔드포인트 정책으로 이중 통제한다."
  },
  {
    "q": "사용자 인증·사용자 디렉터리·소셜 로그인·MFA를 관리형으로 제공하고, 인증 후 임시 AWS 자격 증명으로 S3 등에 직접 접근하게 하려 한다. 가장 적합한 것은?",
    "options": [
      "IAM 사용자",
      "Directory Service만",
      "Amazon Cognito(사용자 풀 + 자격 증명 풀)",
      "IAM Identity Center"
    ],
    "answer": 2,
    "explain": "Cognito 사용자 풀이 인증·디렉터리·소셜·MFA를, 자격 증명 풀이 임시 AWS 자격 증명을 제공한다. Identity Center는 직원 SSO용, IAM 사용자는 앱 사용자 규모에 부적합하다."
  },
  {
    "q": "이벤트 기반 주문 처리에서 \"정확히 한 번\" 처리가 중요하고, 순서도 파티션 단위로 보장되어야 하며, 초당 수천 메시지를 처리한다. 소비자는 배치로 끌어간다. 가장 적합한 것은?",
    "options": [
      "SNS 표준 토픽",
      "Kinesis Data Firehose",
      "SQS FIFO(메시지 그룹 ID + 높은 처리량 모드)",
      "SQS 표준 큐"
    ],
    "answer": 2,
    "explain": "SQS FIFO는 메시지 그룹 ID로 그룹별 순서를 보장하고 중복을 제거(정확히 한 번)하며, 고처리량 모드로 초당 수천 건 이상을 처리한다. 표준 큐는 순서·중복 보장이 없다."
  },
  {
    "q": "S3에 올라오는 외부 업로드 파일을 멀웨어 스캔 후에만 처리 버킷으로 이동하려 한다. 서버리스로 격리·검사 흐름을 구성하는 가장 적합한 패턴은?",
    "options": [
      "퍼블릭 버킷에 공유",
      "스캔 없이 신뢰",
      "업로드 즉시 처리 버킷에 저장",
      "격리(quarantine) 버킷 업로드 → 이벤트 → 스캔(Lambda/파트너) → 통과 시 처리 버킷으로 이동"
    ],
    "answer": 3,
    "explain": "격리 버킷에 먼저 받고 이벤트로 스캔한 뒤 통과한 객체만 처리 버킷으로 이동하는 2버킷 패턴이 안전하다. 즉시 처리·무검사·퍼블릭 공유는 위험하다."
  },
  {
    "q": "규정상 모든 EBS 볼륨·스냅샷·RDS·S3가 기본적으로 암호화되어야 한다. 조직 차원에서 신규 리소스에 강제하려면?",
    "options": [
      "각 리소스 생성 시 수동 확인",
      "사후 암호화만",
      "S3만 암호화",
      "리전별 EBS 기본 암호화 활성화 + SCP/Config로 비암호화 생성 차단·탐지"
    ],
    "answer": 3,
    "explain": "EBS 기본 암호화를 리전별로 켜고, SCP로 비암호화 생성(예: 조건 미충족 RunInstances/CreateVolume)을 차단하거나 Config로 탐지·교정한다. 수동 확인·사후 처리는 누락 위험이 크다."
  },
  {
    "q": "멀티 AZ ALB + Auto Scaling 웹 계층에서, 특정 인스턴스가 응답은 하지만 애플리케이션 레벨에서 비정상(DB 연결 실패)이다. 이를 제외하려면?",
    "options": [
      "인스턴스를 수동 종료",
      "애플리케이션 상태를 반영하는 커스텀 health check 경로(예: /health)를 대상 그룹에 설정",
      "모든 인스턴스를 재부팅",
      "TCP 상태 확인만 사용"
    ],
    "answer": 1,
    "explain": "ALB 대상 그룹의 HTTP 상태 확인을 애플리케이션 의존성(DB 등)을 검사하는 /health 경로로 설정하면 애플리케이션 레벨 비정상 인스턴스를 제외한다. TCP 확인은 프로세스 생존만 본다."
  },
  {
    "q": "멀티 계정 로그 집계에서, 실시간으로 여러 계정의 CloudWatch Logs를 중앙 계정으로 스트리밍해 분석하려 한다. 가장 적합한 것은?",
    "options": [
      "CloudWatch Logs 구독 필터 → 중앙 계정 Kinesis Data Streams/Firehose",
      "S3 교차 리전 복제",
      "각 계정에서 수동 내보내기",
      "Config 집계자"
    ],
    "answer": 0,
    "explain": "CloudWatch Logs 구독 필터로 로그를 실시간으로 중앙 계정의 Kinesis(Streams/Firehose)로 스트리밍해 집계·분석한다. 수동 내보내기·S3 복제는 실시간이 아니고, Config 집계자는 구성용이다."
  },
  {
    "q": "글로벌 사용자 업로드를 받는 서버리스 API에서, 대용량 파일을 백엔드를 거치지 않고 S3에 직접 올리되 접근을 제어하려 한다. 가장 적합한 것은?",
    "options": [
      "사전 서명된 URL(또는 presigned POST)로 클라이언트가 S3에 직접 업로드",
      "파일을 Lambda로 스트리밍",
      "API Gateway로 바이너리 전부 통과",
      "퍼블릭 버킷에 업로드 허용"
    ],
    "answer": 0,
    "explain": "사전 서명 URL/POST로 클라이언트가 S3에 직접 업로드하면 백엔드 대역폭·Lambda 페이로드 한계를 피하면서 접근을 제어한다. Lambda/API Gateway로 대용량을 통과시키면 한계·비용 문제가 크다."
  },
  {
    "q": "프라이빗 서브넷의 EC2가 Systems Manager로 관리되어야 하는데, 인터넷·NAT 없이 SSM에 연결해야 한다. 가장 적합한 것은?",
    "options": [
      "퍼블릭 IP 부여",
      "S3 게이트웨이 엔드포인트만",
      "NAT 게이트웨이",
      "SSM·EC2Messages·SSMMessages용 인터페이스 VPC 엔드포인트"
    ],
    "answer": 3,
    "explain": "NAT 없이 SSM을 쓰려면 ssm, ec2messages, ssmmessages(필요 시 s3) 인터페이스 엔드포인트를 둔다. S3 게이트웨이 엔드포인트만으로는 SSM 제어 채널이 안 되고, 퍼블릭 IP는 보안상 부적절하다."
  },
  {
    "q": "S3에서 수천만 객체에 대해 스토리지 클래스 분포·암호화 상태·복제 상태를 주기적으로 파악해 거버넌스하려 한다. 객체를 일일이 나열하지 않고 보고받으려면?",
    "options": [
      "S3 Storage Lens 및 S3 인벤토리 보고서",
      "Athena로 버킷 스캔",
      "CloudTrail 데이터 이벤트",
      "ListObjects를 매일 호출"
    ],
    "answer": 0,
    "explain": "S3 Storage Lens는 계정·버킷 수준 메트릭 대시보드를, S3 인벤토리는 객체 메타데이터(암호화·복제·클래스) 목록을 정기 보고한다. ListObjects 반복은 비효율·비용 과다다."
  },
  {
    "q": "ECS on Fargate 서비스가 배포 중 일시적 오류율 급증을 겪는다. 무중단으로 점진 배포하고 문제 시 자동 롤백하려 한다. 가장 적합한 것은?",
    "options": [
      "ECS 롤링 업데이트 최소 100%/최대 200%",
      "수동 재배포",
      "CodeDeploy 블루/그린 배포 + CloudWatch 경보 기반 자동 롤백",
      "태스크 수를 1로"
    ],
    "answer": 2,
    "explain": "CodeDeploy 블루/그린으로 새 태스크 집합에 트래픽을 점진 전환하고, CloudWatch 경보가 울리면 자동 롤백한다. 롤링 업데이트는 자동 롤백·트래픽 제어가 약하다."
  },
  {
    "q": "대량 병렬 처리 작업을 큐에서 꺼내 컨테이너로 실행하는데, 수천 개 작업을 비용 효율적으로 스케줄링·재시도·우선순위 관리하려 한다. 서버 관리를 최소화한다. 가장 적합한 것은?",
    "options": [
      "EC2에 cron",
      "Step Functions 맵만",
      "AWS Batch(Fargate 또는 Spot 컴퓨팅 환경)",
      "Lambda 단독(15분 한계)"
    ],
    "answer": 2,
    "explain": "AWS Batch는 작업 큐·우선순위·재시도·스케일링을 관리하고 Fargate/Spot으로 비용 효율적으로 실행한다. Lambda는 15분 한계, cron은 운영 부담이 크다."
  },
  {
    "q": "규정상 특정 데이터는 \"삭제 요청 시 암호학적으로 즉시 접근 불가\"가 되어야 한다(crypto-shredding). KMS를 활용한 설계로 가장 적합한 것은?",
    "options": [
      "데이터셋별 KMS 키로 암호화하고, 삭제 시 해당 키를 폐기(스케줄 삭제)",
      "버킷을 비공개로",
      "객체를 덮어쓰기",
      "MFA Delete"
    ],
    "answer": 0,
    "explain": "데이터셋별 KMS 키로 암호화한 뒤 키를 삭제하면 데이터가 복호화 불가가 되어 암호학적 파기(crypto-shredding)가 성립한다. 덮어쓰기·비공개·MFA Delete는 즉시 복호화 불능을 보장하지 않는다."
  },
  {
    "q": "보안팀이 VPC 내부에서 발생하는 DNS 쿼리를 통한 데이터 유출(DNS exfiltration) 가능성을 모니터링하려 한다. 가장 적합한 것은?",
    "options": [
      "Route 53 Resolver 쿼리 로깅 + GuardDuty DNS 기반 탐지",
      "CloudTrail 데이터 이벤트",
      "WAF 로깅",
      "VPC 플로우 로그만"
    ],
    "answer": 0,
    "explain": "Route 53 Resolver 쿼리 로깅으로 DNS 쿼리를 기록하고, GuardDuty는 DNS 기반 위협(의심 도메인·exfiltration 패턴)을 탐지한다. 플로우 로그는 IP/포트 수준이라 DNS 질의 내용을 못 본다."
  },
  {
    "q": "멀티 리전 액티브-액티브 웹 앱이 관계형 데이터의 글로벌 저지연 읽기와 리전 장애 시 1분 내 쓰기 승격을 요구한다(강한 관계형 일관성 필요). 가장 적합한 것은?",
    "options": [
      "RDS 크로스 리전 읽기 복제본 수동 승격",
      "Aurora Global Database(보조 리전 승격)",
      "ElastiCache Global Datastore",
      "DynamoDB 글로벌 테이블"
    ],
    "answer": 1,
    "explain": "관계형·글로벌 저지연 읽기·빠른 리전 승격은 Aurora Global Database다(복제 지연 보통 1초 미만, 신속 승격). DynamoDB는 관계형이 아니고, RDS 수동 승격은 느리다."
  },
  {
    "q": "규제 산업 고객이 모든 계정에서 \"승인된 AMI로만 EC2를 시작\"하도록 강제하려 한다. 예외 없이 예방적으로 차단해야 한다. 가장 적합한 것은?",
    "options": [
      "Config 규칙으로 비준수 인스턴스를 사후 종료",
      "AMI에 태그만 부착",
      "SCP로 조건(ec2:ImageId 허용 목록)에 맞지 않는 RunInstances를 Deny",
      "IAM 정책 권고"
    ],
    "answer": 2,
    "explain": "SCP는 조직 차원에서 조건 키(예: ec2:ImageId)로 비승인 AMI의 RunInstances를 예방적으로 Deny한다. Config는 사후 탐지·교정이라 \"예방\"이 아니고, IAM 권고·태그는 강제력이 없다."
  },
  {
    "q": "비용 최적화를 위해 CloudFront 데이터 전송 비용을 낮추려 한다. 대부분 트래픽이 북미/유럽이고 일부만 다른 대륙이다. 가장 적합한 것은?",
    "options": [
      "CloudFront 가격 등급(Price Class)을 주요 지역 위주로 제한",
      "CloudFront 제거",
      "오리진을 여러 리전에 복제",
      "모든 엣지 로케이션 사용 유지"
    ],
    "answer": 0,
    "explain": "가격 등급을 북미·유럽 등 저비용 지역으로 제한하면 고비용 엣지 사용을 줄여 전송 비용을 낮춘다(소수 원거리 사용자는 약간 지연↑). 전체 엣지 유지·복제는 비용 절감이 아니다."
  },
  {
    "q": "멀티 리전 DR에서 RTO 수 분·RPO 초 단위가 필요하지만 Active-Active 운영 복잡성은 피하고 싶다. 보조 리전에 축소 환경을 상시 가동하는 전략은?",
    "options": [
      "Warm Standby",
      "Backup & Restore",
      "Pilot Light",
      "Multi-site Active/Active"
    ],
    "answer": 0,
    "explain": "Warm Standby는 축소된 전체 스택을 상시 가동하다 장애 시 신속 확장해 수 분 RTO를 얻으면서 Active-Active보다 단순·저렴하다. Pilot Light는 더 느리고, Backup&Restore는 RTO가 크다."
  },
  {
    "q": "멀티 리전 Active-Active에서 DynamoDB 글로벌 테이블을 쓰는데, 동일 항목에 대한 동시 쓰기 충돌 처리 방식을 이해해야 한다. 기본 동작은?",
    "options": [
      "첫 쓰기 우선",
      "쓰기 거부",
      "수동 머지 필수",
      "마지막 쓰기 우선(last writer wins) — 타임스탬프 기준 최신 쓰기가 승리"
    ],
    "answer": 3,
    "explain": "DynamoDB 글로벌 테이블은 리전 간 충돌을 \"마지막 쓰기 우선(LWW)\"으로 해결한다. 애플리케이션은 이를 전제로 설계해야 한다(강한 교차 리전 일관성 필요 시 재검토)."
  },
  {
    "q": "규정상 \"데이터 작성 후 변경 불가 + 법적 보존(legal hold)\"을 특정 객체에 무기한 걸어야 하고, 보존 종료 시점이 미정이다. 가장 적합한 것은?",
    "options": [
      "Retention 기간 고정",
      "MFA Delete",
      "S3 Object Lock 법적 보존(Legal Hold)",
      "버킷 정책 Deny"
    ],
    "answer": 2,
    "explain": "Legal Hold는 기간 지정 없이 해제 전까지 객체를 변경·삭제 불가로 유지한다(종료 미정 소송 등). Retention은 기간이 정해져야 하고, 버킷 정책·MFA Delete는 WORM 보장이 약하다."
  },
  {
    "q": "멀티 계정에서 공통 AMI·프리픽스 리스트·보안 그룹 규칙 등 리소스를 여러 계정과 공유하려 한다. 복제 없이 안전하게 공유하는 방법은?",
    "options": [
      "각 계정에 수동 복제",
      "AWS Resource Access Manager(RAM)로 리소스 공유",
      "S3로 내보내기",
      "퍼블릭 공개"
    ],
    "answer": 1,
    "explain": "RAM은 서브넷·프리픽스 리스트·Transit Gateway·License 등 지원 리소스를 계정/OU와 안전하게 공유한다. 수동 복제는 드리프트, 퍼블릭 공개는 위험하다."
  },
  {
    "q": "멀티 계정에서 공통 보안 기준(암호화·퍼블릭 차단 등)을 지속 평가하고, 위반 시 자동 교정하며, 결과를 보안 계정으로 집계하려 한다. 가장 적합한 것은?",
    "options": [
      "Config 집계자 + Conformance Pack + 자동 교정",
      "CloudTrail 조직 트레일만",
      "Trusted Advisor",
      "GuardDuty만"
    ],
    "answer": 0,
    "explain": "Config Conformance Pack으로 규칙 묶음을 배포하고 자동 교정을, 집계자(aggregator)로 멀티 계정 결과를 중앙 수집한다. CloudTrail은 API 로그, GuardDuty는 위협 탐지로 구성 준수 평가가 아니다."
  },
  {
    "q": "비용을 아끼려 개발 RDS를 야간/주말에 중지한다. 그런데 Multi-AZ·특정 엔진은 7일 후 자동 재시작되거나 중지가 제한된다. 일정 기반으로 안정적으로 끄고 켜려면?",
    "options": [
      "프로덕션으로 승격",
      "RDS를 상시 가동",
      "EventBridge Scheduler/Instance Scheduler로 중지·시작 자동화하고 7일 제한을 고려",
      "스냅샷 후 삭제, 필요 시 복원 자동화"
    ],
    "answer": 2,
    "explain": "RDS 중지는 최대 7일 후 자동 재시작되므로, 스케줄러로 주기적 재중지하거나(간단) 또는 스냅샷→삭제→복원 자동화(더 절감, 복잡)를 쓴다. 상시 가동은 절감이 안 된다."
  },
  {
    "q": "글로벌 사용자에게 지연 민감 HTTP API를 제공하는데, 오리진은 단일 리전이다. 비용을 크게 늘리지 않고 전 세계 지연을 줄이는 1차 선택은?",
    "options": [
      "Global Accelerator만으로 캐싱 기대",
      "모든 리전에 오리진 복제 배포",
      "Route 53 지연 라우팅만(단일 오리진)",
      "CloudFront로 엣지 종단·동적 가속(+ 가능 경로 캐싱)"
    ],
    "answer": 3,
    "explain": "단일 오리진에서 전 세계 지연을 낮추는 비용 효율적 1차 선택은 CloudFront(엣지 TLS 종료·백본 가속·가능한 캐싱)다. 전 리전 오리진 복제는 비용·복잡도가 크고, 단일 오리진에 Route 53 지연 라우팅은 의미가 약하다."
  },
  {
    "q": "Aurora에서 분석성 쿼리가 운영(OLTP) 성능에 영향을 준다. 별도 ETL 없이 Aurora 데이터를 거의 실시간으로 분석/ML에 쓰려 한다. 가장 적합한 것은?",
    "options": [
      "운영 DB에서 직접 대규모 분석",
      "Aurora zero-ETL 통합(Redshift) 또는 분석용 복제본 분리",
      "매일 수동 덤프",
      "Aurora를 DynamoDB로 교체"
    ],
    "answer": 1,
    "explain": "Aurora와 Redshift의 zero-ETL 통합으로 운영 부하를 주지 않고 거의 실시간 분석을 하거나, 분석 전용 복제본으로 분리한다. 운영 DB 직접 분석은 OLTP 성능을 해친다."
  },
  {
    "q": "규정상 데이터베이스 감사 로그(누가 무엇을 쿼리했는지)를 변조 불가하게 보관해야 한다. RDS/Aurora에서 가장 적합한 접근은?",
    "options": [
      "DB 감사 로그를 CloudWatch Logs로 내보내고 S3(Object Lock)로 아카이브",
      "VPC 플로우 로그",
      "Config",
      "CloudTrail만으로 쿼리 내용 기록"
    ],
    "answer": 0,
    "explain": "DB 엔진 감사 로그를 CloudWatch Logs로 보내고 S3 Object Lock로 변조 불가 아카이브한다. CloudTrail은 AWS API 호출을 기록하지 쿼리 내용을 남기지 않고, 플로우 로그·Config는 해당 없음."
  },
  {
    "q": "ALB 뒤 애플리케이션이 클라이언트의 실제 IP를 로그에 남겨야 하는데, 프록시 뒤라 소스 IP가 ALB로 보인다. 가장 적합한 방법은?",
    "options": [
      "NLB로 교체하고 프록시 프로토콜 없이 사용",
      "보안 그룹에서 IP를 기록",
      "X-Forwarded-For 헤더에서 클라이언트 IP를 읽는다",
      "Route 53 로깅"
    ],
    "answer": 2,
    "explain": "ALB(L7)는 X-Forwarded-For 헤더에 클라이언트 원본 IP를 전달하므로 애플리케이션이 이를 읽는다. NLB는 기본적으로 소스 IP를 보존하지만 대상 유형·설정에 따라 다르고, 보안 그룹·Route 53은 해당 기능이 없다."
  },
  {
    "q": "멀티 리전 재해 복구에서, 가장 낮은 비용으로 핵심 데이터만 보조 리전에 지속 복제해 두고 재해 시 전체 인프라를 자동 구성(IaC)으로 띄워 확장하려 한다. 가장 적합한 전략은?",
    "options": [
      "Multi-site Active/Active",
      "Backup & Restore",
      "Pilot Light(핵심 복제 + IaC로 확장)",
      "Warm Standby"
    ],
    "answer": 2,
    "explain": "Pilot Light는 DB 등 핵심만 복제·대기시키고 재해 시 IaC로 나머지를 구성해 저비용·중간 RTO를 얻는다. Backup&Restore보다 빠르고 Warm/Active보다 저렴하다."
  },
  {
    "q": "비용을 아끼려 S3 Standard에 둔 백업을 90일 뒤 Glacier Flexible Retrieval, 1년 뒤 Deep Archive로 보내고 7년 뒤 삭제하려 한다. 가장 적합한 것은?",
    "options": [
      "S3 수명주기 규칙으로 전환·만료 단계 구성",
      "수동 이동 스크립트",
      "복제 규칙",
      "Intelligent-Tiering 단독"
    ],
    "answer": 0,
    "explain": "정해진 기간에 따른 다단계 전환·만료는 S3 수명주기 규칙으로 선언적으로 자동화한다. Intelligent-Tiering은 접근 기반 자동 전환이라 기간 기반 규정 요건과 다르고, 수동 스크립트는 부담이 크다."
  },
  {
    "q": "S3 버킷에 업로드되는 객체에 대해 실시간으로 민감정보(PII)를 탐지·분류하고 위험 버킷을 식별하려 한다. 가장 적합한 것은?",
    "options": [
      "GuardDuty",
      "Amazon Macie",
      "Inspector",
      "Config"
    ],
    "answer": 1,
    "explain": "Macie는 ML로 S3의 PII 등 민감 데이터를 발견·분류하고 노출 위험을 평가한다. GuardDuty는 위협, Inspector는 취약점, Config는 구성 평가다."
  },
  {
    "q": "멀티 리전 DR에서 S3 데이터를 두 리전에 복제하고, 복제 지연에 상한(예: 15분 내)을 보장받고 모니터링하려 한다. 가장 적합한 것은?",
    "options": [
      "S3 복제 시간 제어(RTC) + CloudWatch 복제 지표",
      "기본 비동기 복제만",
      "CloudFront",
      "수동 복사"
    ],
    "answer": 0,
    "explain": "S3 Replication Time Control(RTC)은 대부분 객체를 15분 내 복제하도록 SLA를 제공하고 복제 지표로 모니터링한다. 기본 복제는 지연 보장이 없다."
  },
  {
    "q": "비용을 아끼려 EC2 대신 Fargate로 옮긴 배치가 가끔 길게 실행된다. 중단 허용 가능한 부분에 Spot 가격을 적용하려면?",
    "options": [
      "Savings Plans만으로 Spot 효과 기대",
      "Fargate Spot 용량 공급자 사용",
      "On-Demand만",
      "EC2 Spot으로 회귀"
    ],
    "answer": 1,
    "explain": "Fargate Spot 용량 공급자로 중단 허용 태스크를 할인 실행한다. Savings Plans는 할인이지 Spot 중단형 용량이 아니며, On-Demand는 절감이 없다."
  },
  {
    "q": "멀티 리전 애플리케이션에서 사용자 로그인 상태(토큰 블랙리스트)를 전 리전에 수 밀리초로 공유해 즉시 무효화해야 한다. 가장 적합한 것은?",
    "options": [
      "DynamoDB 글로벌 테이블(저지연 멀티 리전 쓰기/읽기)",
      "S3 교차 리전 복제",
      "EFS",
      "각 리전 독립 RDS"
    ],
    "answer": 0,
    "explain": "전 리전 즉시 공유·저지연 읽기/쓰기는 DynamoDB 글로벌 테이블이 적합하다. S3 복제는 지연이 크고, RDS 독립은 공유가 안 되며, EFS는 리전 간 공유 저장소가 아니다."
  },
  {
    "q": "멀티 계정에서 특정 승인된 서비스 카탈로그 제품만 사용자가 배포하도록 셀프서비스를 제공하되 거버넌스를 유지하려 한다. 가장 적합한 것은?",
    "options": [
      "AWS Service Catalog(승인된 제품 포트폴리오)",
      "콘솔 자유 사용",
      "IAM 전체 관리자 권한",
      "수동 티켓"
    ],
    "answer": 0,
    "explain": "Service Catalog로 승인된 IaC 제품만 포트폴리오로 제공해 사용자가 거버넌스 범위 내에서 셀프서비스 배포하게 한다. 자유 사용·전체 관리자는 거버넌스를 잃는다."
  },
  {
    "q": "멀티 계정 조직에서 루트 사용자 사용을 전면 억제하고, 불가피한 루트 작업 시에만 승인·감사되게 하려 한다. 가장 적합한 접근은?",
    "options": [
      "모든 작업을 루트로",
      "루트 자격 증명 봉인(MFA·연락처 보호) + SCP로 일상 작업은 역할로 유도 + CloudTrail 감사",
      "루트 MFA 비활성화",
      "루트 액세스 키 상시 발급"
    ],
    "answer": 1,
    "explain": "루트는 MFA·연락처 보호로 봉인하고 일상 작업은 최소 권한 역할로 유도하며 CloudTrail로 감사한다(루트 액세스 키는 만들지 않음). 루트 상시 사용·키 발급·MFA 비활성화는 보안 원칙에 반한다."
  },
  {
    "q": "프로덕션 S3 버킷에서 교차 계정 복제를 구성했는데, 대상 계정이 객체 소유권을 갖지 못해 접근 문제가 생긴다. 대상 계정이 복제 객체를 소유하게 하려면?",
    "options": [
      "복제 대신 수동 복사",
      "KMS 키를 비활성화",
      "복제 규칙에 소유권 재정의(owner override)를 설정",
      "대상 버킷을 퍼블릭으로"
    ],
    "answer": 2,
    "explain": "S3 복제의 소유권 재정의(Owner Override)로 복제본 소유권을 대상 계정에 넘겨 교차 계정 접근 문제를 해결한다. 퍼블릭·수동 복사·키 비활성화는 부적절하거나 문제를 키운다."
  },
  {
    "q": "수백 개 Lambda·서비스의 분산 트랜잭션에서 지연 병목과 오류 전파 경로를 추적하려 한다. 가장 적합한 것은?",
    "options": [
      "AWS X-Ray 분산 추적(서비스 맵·세그먼트)",
      "CloudTrail",
      "VPC 플로우 로그",
      "Config"
    ],
    "answer": 0,
    "explain": "X-Ray는 요청을 종단 간 추적해 서비스 맵·지연 분포·오류 경로를 보여준다. CloudTrail은 API 감사, 플로우 로그는 네트워크, Config는 구성 평가다."
  },
  {
    "q": "Lambda가 VPC 내 리소스와 통신하면서 대량의 동시 실행으로 서브넷 IP가 고갈되는 문제가 보고됐다. 운영 부담을 늘리지 않고 완화하려면?",
    "options": [
      "Hyperplane ENI 기반 VPC Lambda에서 서브넷 CIDR를 넉넉히 하고 여러 서브넷 할당",
      "NAT 게이트웨이를 추가",
      "Lambda를 VPC 밖으로 빼고 모든 리소스를 퍼블릭화",
      "Lambda 동시성을 1로 제한"
    ],
    "answer": 0,
    "explain": "현재 VPC Lambda는 Hyperplane ENI를 공유해 ENI 수가 과거보다 크게 줄었지만, IP 여유를 위해 충분한 CIDR의 여러 서브넷을 할당하는 것이 정석이다. 동시성 1 제한은 성능을 해치고, 퍼블릭화는 보안 위험이다."
  },
  {
    "q": "EKS 클러스터의 파드가 S3·DynamoDB에 접근할 때, 노드 인스턴스 역할에 권한을 몰지 않고 파드(서비스 계정) 단위 최소 권한을 주려 한다. 가장 적합한 것은?",
    "options": [
      "kube-secret에 루트 자격 증명 저장",
      "컨테이너에 액세스 키 주입",
      "노드 인스턴스 프로파일에 모든 권한 부여",
      "IRSA(서비스 계정용 IAM 역할, OIDC 연동)"
    ],
    "answer": 3,
    "explain": "EKS는 IRSA로 OIDC 공급자를 통해 쿠버네티스 서비스 계정에 IAM 역할을 매핑, 파드 단위 최소 권한을 부여한다. 노드 역할에 몰면 같은 노드의 모든 파드가 과도한 권한을 공유한다."
  },
  {
    "q": "한 SaaS가 고객별 데이터를 S3 한 버킷에 접두사로 격리한다. 각 고객 애플리케이션이 자기 접두사에만 접근하도록 수천 개의 세분화된 권한을 확장 가능하게 관리하려 한다. 가장 적합한 것은?",
    "options": [
      "S3 액세스 포인트(접두사별 정책)",
      "버킷 정책에 모든 고객 조건을 나열",
      "IAM 사용자마다 인라인 정책",
      "고객마다 별도 버킷 생성"
    ],
    "answer": 0,
    "explain": "S3 액세스 포인트는 접두사·VPC별로 이름 있는 접근 지점과 정책을 분리해 대규모 멀티테넌트 권한을 확장 가능하게 관리한다. 단일 버킷 정책에 수천 조건을 넣으면 크기 한도·관리 한계에 부딪힌다."
  },
  {
    "q": "멀티 계정에서 네트워크를 중앙 집중(인스펙션 VPC로 모든 트래픽 통과 후 검사)하려 한다. 동서/남북 트래픽을 방화벽으로 검사하는 허브-스포크를 구성하려면?",
    "options": [
      "VPC 피어링 full mesh",
      "각 VPC에 개별 방화벽",
      "퍼블릭 인터넷 경유",
      "Transit Gateway + 중앙 인스펙션 VPC(Network Firewall) 라우팅"
    ],
    "answer": 3,
    "explain": "TGW로 허브-스포크를 만들고 중앙 인스펙션 VPC의 Network Firewall로 트래픽을 통과·검사하는 라우팅이 표준이다. full mesh 피어링은 중앙 검사가 어렵고 확장성이 낮다."
  },
  {
    "q": "글로벌 사용자에게 지연을 낮추려 여러 리전에 애플리케이션을 두고, 각 리전 앞에 ALB가 있다. 사용자별로 가장 가까운 정상 ALB로 보내고 고정 IP와 빠른 장애 전환이 필요하다. 가장 적합한 것은?",
    "options": [
      "Global Accelerator(ALB를 엔드포인트로 등록)",
      "CloudFront 정적 캐싱",
      "Route 53 단순 라우팅",
      "각 리전 ALB의 퍼블릭 DNS를 수동 공유"
    ],
    "answer": 0,
    "explain": "Global Accelerator에 리전별 ALB를 엔드포인트로 등록하면 고정 IP·백본 가속·빠른 상태 기반 전환을 얻는다. Route 53 전환은 DNS 캐시로 느리고, 수동 공유는 운영성이 나쁘다."
  },
  {
    "q": "S3 멀티파트 업로드가 실패하거나 중단된 채 남아 불완전 파트가 저장 비용을 유발한다. 자동으로 정리하려면?",
    "options": [
      "버전 관리 활성화",
      "수명주기 규칙으로 불완전 멀티파트 업로드를 N일 후 중단(삭제)",
      "버킷을 비공개로",
      "복제 활성화"
    ],
    "answer": 1,
    "explain": "수명주기 규칙의 \"불완전 멀티파트 업로드 중단\"으로 일정 기간 뒤 미완료 파트를 자동 삭제해 숨은 저장 비용을 없앤다. 버전 관리·복제·공개 설정은 무관하다."
  },
  {
    "q": "API 응답을 엣지에서 캐싱해 오리진 부하를 줄이되, 인증된 사용자별 응답은 캐싱하면 안 된다. CloudFront 캐시 설계로 가장 적합한 것은?",
    "options": [
      "캐시 정책에서 Authorization 헤더를 캐시 키/전달로 다루고, 사용자별 응답 경로는 캐시 비활성",
      "모든 응답을 장기 캐시",
      "쿼리스트링을 전부 무시",
      "캐싱을 전부 끈다"
    ],
    "answer": 0,
    "explain": "공용 응답은 캐시하고, 인증 응답 경로는 캐시를 끄거나 Authorization을 캐시 키에 포함해 사용자 간 혼선을 막는다. 전부 캐시/전부 끄기는 보안 또는 효율을 희생한다."
  },
  {
    "q": "프런트엔드가 S3 정적 사이트, 백엔드가 API Gateway다. 브라우저에서 다른 도메인(API)으로의 호출이 CORS로 막힌다. 서버리스 구성에서 올바른 해결은?",
    "options": [
      "API Gateway에서 CORS(OPTIONS 프리플라이트·헤더)를 구성",
      "S3 버킷을 퍼블릭으로",
      "CloudFront를 제거",
      "Lambda 메모리를 늘림"
    ],
    "answer": 0,
    "explain": "CORS는 API 측에서 허용 오리진·메서드·헤더와 OPTIONS 프리플라이트 응답을 구성해 해결한다. 버킷 공개·메모리 증설은 CORS와 무관하다."
  },
  {
    "q": "온프레미스 백업을 AWS에 저비용 장기 보관하되, 로컬 애플리케이션은 iSCSI 블록 볼륨처럼 계속 접근하고 자주 쓰는 블록은 로컬 캐시로 빠르게 접근하려 한다. 가장 적합한 것은?",
    "options": [
      "Storage Gateway 볼륨 게이트웨이(캐시 볼륨)",
      "DataSync",
      "S3 파일 게이트웨이",
      "FSx for Windows"
    ],
    "answer": 0,
    "explain": "볼륨 게이트웨이(캐시 모드)는 iSCSI 블록 인터페이스를 제공하고 자주 쓰는 블록을 로컬 캐시, 전체는 S3에 둔다. 파일 게이트웨이는 파일(NFS/SMB) 인터페이스로 블록 볼륨 요건과 다르다."
  },
  {
    "q": "S3 데이터를 외부 분석 파트너와 공유하되, 데이터를 복사·이동하지 않고 접근을 거버넌스하며 사용을 감사하려 한다(데이터 공유). 가장 적합한 것은?",
    "options": [
      "데이터를 이메일로 전송",
      "파트너 계정에 복사",
      "AWS Lake Formation 교차 계정 공유(또는 Data Exchange)",
      "버킷을 퍼블릭으로"
    ],
    "answer": 2,
    "explain": "Lake Formation 교차 계정 공유로 복사 없이 세분화 접근·감사를 제공한다(상업적 배포는 Data Exchange). 퍼블릭·복사·이메일은 거버넌스·감사가 불가능하다."
  },
  {
    "q": "프라이빗 서브넷의 컨테이너가 ECR에서 이미지를 풀하는데 NAT 비용·인터넷 의존을 줄이려 한다. 가장 적합한 것은?",
    "options": [
      "ECR(api·dkr) 및 S3 게이트웨이용 VPC 엔드포인트",
      "NAT 게이트웨이만",
      "이미지를 EC2에 수동 복사",
      "퍼블릭 서브넷으로 이전"
    ],
    "answer": 0,
    "explain": "ECR 이미지 풀은 ecr.api·ecr.dkr 인터페이스 엔드포인트와 S3 게이트웨이 엔드포인트(레이어 저장소)로 프라이빗하게 수행해 NAT 의존·비용을 줄인다. 수동 복사·퍼블릭 이전은 부적절하다."
  },
  {
    "q": "규정상 KMS로 암호화하되, 키 자료를 자체 HSM에서 생성·관리하고 AWS에 수출하지 않아야 한다(완전한 키 소유). 가장 적합한 것은?",
    "options": [
      "AWS CloudHSM + KMS 커스텀 키 스토어",
      "KMS 기본 관리형 키",
      "Secrets Manager",
      "SSE-S3"
    ],
    "answer": 0,
    "explain": "키를 전적으로 소유·격리하려면 CloudHSM을 KMS 커스텀 키 스토어로 연결해 전용 HSM에서 키를 관리한다. 기본 KMS·SSE-S3는 AWS 관리 키라 요건을 충족하지 못한다."
  },
  {
    "q": "멀티 계정에서 특정 팀이 쓸 수 있는 리전·서비스·인스턴스 크기를 제한해 비용 폭주를 예방하려 한다(예방적). 가장 적합한 것은?",
    "options": [
      "Trusted Advisor 권고",
      "Budgets 알림만",
      "SCP로 리전/서비스/인스턴스 타입 조건 Deny",
      "Cost Explorer 보고"
    ],
    "answer": 2,
    "explain": "SCP는 조건 키로 허용 리전·서비스·인스턴스 타입을 예방적으로 제한해 비용 폭주를 원천 차단한다. Budgets·Cost Explorer·Trusted Advisor는 사후 알림·권고다."
  },
  {
    "q": "DynamoDB에서 시간 경과로 오래된 항목을 자동 삭제해 저장 비용과 스캔 범위를 줄이려 한다. 가장 적합한 것은?",
    "options": [
      "글로벌 테이블",
      "수동 배치 삭제",
      "DynamoDB 스트림",
      "TTL(Time To Live) 속성 설정"
    ],
    "answer": 3,
    "explain": "TTL로 만료 타임스탬프 속성을 지정하면 만료 항목을 추가 비용 없이 자동 삭제한다. 수동 배치는 WCU 비용·운영 부담이 크다."
  },
  {
    "q": "비용 절감을 위해 상시 가동 분석 Redshift를 사용량 기반으로 바꾸려 한다. 쿼리가 간헐적이고 변동이 크다. 관리 부담도 줄이려면?",
    "options": [
      "Amazon Redshift Serverless",
      "Athena로 전면 전환(요건 불문)",
      "Redshift 프로비저닝 최대 노드",
      "EMR 상시"
    ],
    "answer": 0,
    "explain": "Redshift Serverless는 사용량에 따라 자동 확장·과금되어 간헐적·변동 워크로드의 비용과 관리 부담을 줄인다. 프로비저닝 최대 노드는 유휴 낭비다."
  },
  {
    "q": "멀티 계정에서 신규 계정이 생기면 자동으로 GuardDuty·Security Hub·Config가 켜지고 중앙 계정으로 집계되게 하려 한다. 가장 적합한 접근은?",
    "options": [
      "비활성 유지",
      "각 서비스의 조직 통합 + 위임 관리자 + 자동 활성화(신규 계정 포함)",
      "계정마다 수동 활성화",
      "프로덕션만 활성화"
    ],
    "answer": 1,
    "explain": "GuardDuty·Security Hub·Config를 Organizations에 통합하고 위임 관리자와 신규 계정 자동 등록을 켜면 중앙 집계와 일관 적용이 자동화된다. 수동·부분 활성화는 누락을 낳는다."
  },
  {
    "q": "비용 리포트에서 데이터 전송(아웃바운드)이 큰 비중이다. 대부분 S3→인터넷 다운로드다. 콘텐츠를 자주 다운로드하는 글로벌 사용자에게 전송비를 줄이려면?",
    "options": [
      "버킷을 퍼블릭으로",
      "CloudFront를 앞에 두어 엣지 캐싱으로 오리진/전송 비용 절감",
      "Transfer Acceleration",
      "S3 리전을 바꾼다"
    ],
    "answer": 1,
    "explain": "CloudFront 엣지 캐싱은 반복 다운로드의 오리진 페치와 데이터 전송 비용을 줄이고(캐시 적중), S3 직접 전송보다 유리한 요금을 제공한다. Transfer Acceleration은 업로드용이다."
  },
  {
    "q": "프로덕션 EKS에서 노드 비용을 최적화하면서 파드 수요에 맞춰 노드를 빠르게 프로비저닝하려 한다. 다양한 인스턴스 타입·Spot을 유연하게 쓰려면?",
    "options": [
      "Karpenter(또는 Cluster Autoscaler) + 혼합 인스턴스/Spot",
      "단일 대형 노드",
      "수동 노드 추가",
      "고정 노드 그룹만"
    ],
    "answer": 0,
    "explain": "Karpenter는 파드 요구에 맞춰 적절한 인스턴스 타입·Spot을 신속 프로비저닝해 비용·탄력성을 개선한다(Cluster Autoscaler도 가능). 고정/단일 노드는 유연성·비용에 불리하다."
  },
  {
    "q": "프로덕션 DB를 Aurora로 옮긴 뒤, 읽기 복제본 엔드포인트를 애플리케이션이 직접 나열·관리하기 번거롭다. 읽기 트래픽을 자동으로 복제본들에 분산하려면?",
    "options": [
      "쓰기 엔드포인트로 모두 전송",
      "각 복제본 인스턴스 엔드포인트를 코드에 하드코딩",
      "Aurora 리더 엔드포인트(reader endpoint)로 읽기 분산",
      "Route 53 가중치로 수동 분산"
    ],
    "answer": 2,
    "explain": "Aurora 리더 엔드포인트는 가용한 읽기 복제본들에 연결을 자동 분산한다. 인스턴스 엔드포인트 하드코딩·수동 가중치는 복제본 변동에 취약하다."
  },
  {
    "q": "컨테이너 이미지 공급망 보안을 강화한다. 이미지 취약점 스캔과 함께 이미지 서명·검증으로 신뢰된 이미지만 배포하려 한다. 가장 적합한 것은?",
    "options": [
      "Macie",
      "GuardDuty",
      "ECR 강화 스캔(Inspector) + 이미지 서명/검증 정책",
      "WAF"
    ],
    "answer": 2,
    "explain": "ECR의 강화 스캔(Inspector 통합)으로 취약점을 지속 평가하고, 이미지 서명/검증으로 신뢰된 이미지만 배포한다. Macie·GuardDuty·WAF는 이미지 공급망 통제가 아니다."
  },
  {
    "q": "글로벌 파일 공유가 필요한 Windows 애플리케이션(SMB, AD 통합)을 여러 리전에서 쓰되, 데이터를 리전 간 복제하려 한다. 가장 적합한 것은?",
    "options": [
      "S3",
      "FSx for Windows File Server + 리전 간 복제(또는 DataSync)",
      "FSx for Lustre",
      "EFS"
    ],
    "answer": 1,
    "explain": "SMB·AD 통합 Windows 공유는 FSx for Windows이고, 리전 간은 복제 기능/DataSync로 동기화한다. EFS는 NFS(Linux), Lustre는 HPC, S3는 파일 시스템이 아니다."
  },
  {
    "q": "EC2에서 호스팅하던 세션 상태 저장 애플리케이션을 컨테이너로 옮기며 무중단 배포·셀프 힐링·수평 확장을 원한다. 쿠버네티스 경험이 있는 팀이다. 가장 적합한 것은?",
    "options": [
      "Elastic Beanstalk 단일 인스턴스",
      "EC2 수동 운영 유지",
      "Lambda",
      "Amazon EKS(+ HPA/Cluster Autoscaler)"
    ],
    "answer": 3,
    "explain": "쿠버네티스 숙련 팀의 무중단 배포·셀프 힐링·수평 확장은 EKS(HPA·오토스케일러)가 적합하다. Lambda는 상태·장시간 제약, 단일 인스턴스 Beanstalk은 확장·HA가 약하다."
  },
  {
    "q": "프라이빗 API를 다른 계정/VPC에 공개하되 인터넷을 거치지 않고, 소비자가 자기 VPC에서 프라이빗 DNS로 접근하게 하려 한다. 가장 적합한 것은?",
    "options": [
      "퍼블릭 ALB",
      "PrivateLink: NLB 뒤 서비스 + VPC 엔드포인트 서비스(소비자는 인터페이스 엔드포인트)",
      "Transit Gateway만",
      "VPC 피어링"
    ],
    "answer": 1,
    "explain": "PrivateLink는 생산자가 엔드포인트 서비스(NLB 뒤)를 게시하고 소비자가 인터페이스 엔드포인트로 프라이빗 접근(프라이빗 DNS 포함)한다. 피어링/TGW는 네트워크를 넓게 연결해 격리·중첩 CIDR 문제가 있다."
  },
  {
    "q": "스토리지 비용을 줄이려 자주 접근하지 않는 EFS 파일을 저비용 계층으로 보내되, 간헐적으로 접근 시 성능 저하를 최소화하려 한다. 가장 적합한 조합은?",
    "options": [
      "EFS 수명주기 관리(IA 전환) + Elastic Throughput",
      "EFS를 EBS로 교체",
      "Provisioned Throughput 상시 최대",
      "모든 파일을 S3 Glacier로 이동"
    ],
    "answer": 0,
    "explain": "EFS 수명주기로 미접근 파일을 IA로 자동 전환해 비용을 줄이고, Elastic Throughput으로 간헐적 접근 시에도 자동으로 처리량을 맞춰 성능 저하를 줄인다. Glacier 이동·EBS 교체는 EFS 공유 파일 시스템 요건을 깬다."
  },
  {
    "q": "멀티 리전 Aurora Global Database에서 보조 리전으로 재해 복구 훈련을 자주 한다. 주 리전과의 연결을 끊고 보조를 독립 승격했다가 되돌리는 과정을 간소화하려 한다. 가장 적합한 기능은?",
    "options": [
      "Aurora Global Database의 관리형 전환(managed planned failover)/분리 승격",
      "읽기 복제본 삭제 후 재생성",
      "리전 삭제",
      "수동 스냅샷 복원"
    ],
    "answer": 0,
    "explain": "Aurora Global Database는 계획된 관리형 페일오버와 보조 분리·승격을 지원해 DR 훈련·전환을 간소화한다. 스냅샷 복원·복제본 재생성은 느리고 수작업이 많다."
  },
  {
    "q": "수천 개 IoT 디바이스가 간헐적으로 연결돼 메시지를 보내고, 규칙에 따라 여러 AWS 서비스로 라우팅해야 한다. 디바이스 인증·관리도 필요하다. 가장 적합한 것은?",
    "options": [
      "Kinesis만",
      "MQTT 브로커를 EC2에 자체 구축",
      "AWS IoT Core(규칙 엔진 + 디바이스 인증)",
      "API Gateway + Lambda"
    ],
    "answer": 2,
    "explain": "IoT Core는 MQTT 디바이스 연결·인증·섀도우·규칙 엔진으로 다수 서비스 라우팅을 관리형으로 제공한다. 자체 브로커 구축은 운영 부담이 크고, API Gateway는 IoT 특화 기능이 없다."
  },
  {
    "q": "데이터베이스 비용을 줄이려 읽기 위주 워크로드에서 Aurora 복제본을 많이 뒀더니 비용이 커졌다. 간헐적 읽기 피크에 맞춰 복제본을 자동 축소하고 평시 비용을 낮추려면?",
    "options": [
      "RDS로 회귀",
      "Aurora 복제본 Auto Scaling(최소 복제본 축소) + 필요 시 Serverless v2 리더",
      "모든 읽기를 라이터로",
      "복제본을 최대로 고정"
    ],
    "answer": 1,
    "explain": "복제본 Auto Scaling으로 피크에만 늘리고 평시 축소하며, 리더를 Serverless v2로 두면 유휴 비용을 더 줄인다. 최대 고정은 낭비, 라이터 집중은 성능을 해친다."
  },
  {
    "q": "글로벌 애플리케이션의 세션 데이터를 여러 리전에서 저지연으로 공유해야 한다(최종 일관성 허용). 관리형 인메모리 저장소로 가장 적합한 것은?",
    "options": [
      "DynamoDB 로컬",
      "EFS",
      "ElastiCache for Redis Global Datastore",
      "단일 리전 Redis"
    ],
    "answer": 2,
    "explain": "ElastiCache Redis Global Datastore는 리전 간 복제로 글로벌 저지연 읽기를 제공한다. 단일 리전 Redis는 원거리 지연이 크고, EFS는 세션 캐시 용도가 아니다."
  },
  {
    "q": "트래픽이 급변하는 API에서 DynamoDB 비용을 관리하려 한다. 평소엔 낮고 가끔 수십 배 폭증하며 예측이 어렵다. 프로비저닝+Auto Scaling은 스케일 지연으로 스로틀이 났다. 가장 적합한 것은?",
    "options": [
      "RCU/WCU Auto Scaling 목표치를 90%로",
      "프로비저닝 용량을 피크 기준으로 고정",
      "글로벌 테이블 추가",
      "온디맨드 용량 모드로 전환"
    ],
    "answer": 3,
    "explain": "예측 불가·급변 트래픽은 온디맨드 모드가 즉시 확장하며 사용량만큼 과금되어 스로틀을 피한다. 피크 고정은 유휴 낭비, Auto Scaling은 급변에 반응 지연이 생긴다."
  },
  {
    "q": "데이터베이스 자격 증명을 애플리케이션이 런타임에 가져오고, 30일마다 자동 교체하며, 교체 시 애플리케이션 중단이 없어야 한다. RDS와 통합된 방법은?",
    "options": [
      "Parameter Store 표준 파라미터",
      "환경 변수에 저장",
      "Secrets Manager 자동 교체(RDS 통합 람다) + 캐싱 라이브러리",
      "KMS에 비밀 저장"
    ],
    "answer": 2,
    "explain": "Secrets Manager는 RDS와 통합된 교체 람다로 비밀을 무중단 교체하고, 클라이언트 캐싱 라이브러리로 호출을 줄인다. Parameter Store 표준은 자동 교체가 없고, KMS는 키 관리이지 비밀 저장소가 아니다."
  },
  {
    "q": "S3 이벤트로 Lambda를 트리거하는데, 업로드 폭주 시 Lambda 스로틀로 이벤트가 누락될까 우려된다. 유실 없이 완충하려면?",
    "options": [
      "Lambda 동시성을 1로",
      "S3 → SNS → 이메일",
      "S3 → Lambda 직접만",
      "S3 → SQS → Lambda(큐로 완충, DLQ 포함)"
    ],
    "answer": 3,
    "explain": "S3 이벤트를 SQS로 받아 Lambda가 소비하면 폭주를 큐가 완충하고 실패는 DLQ로 보관해 유실을 막는다. 직접 트리거는 스로틀 시 재시도 한계가 있다."
  },
  {
    "q": "데이터 레이크 ETL에서 수백 개 소스의 스키마가 자주 바뀐다. 서버 관리 없이 스키마를 자동 추론·카탈로그화하고 변환 작업을 실행하려 한다. 가장 적합한 것은?",
    "options": [
      "EMR 상시 클러스터",
      "Athena 뷰",
      "Redshift 저장 프로시저",
      "Glue 크롤러 + Glue ETL 작업"
    ],
    "answer": 3,
    "explain": "Glue 크롤러가 스키마를 자동 추론해 Data Catalog를 갱신하고, 서버리스 Glue ETL이 변환을 수행한다. EMR 상시 클러스터는 운영 부담, Athena/Redshift는 변환 ETL 자동화가 아니다."
  },
  {
    "q": "규정상 데이터 레이크의 특정 열(주민번호 등)은 분석가가 볼 수 없어야 하고, 다른 열은 허용된다. 쿼리 엔진 전반에 열 수준 마스킹/제한을 적용하려면?",
    "options": [
      "Lake Formation 열 수준 권한(및 데이터 필터)",
      "S3 버킷 정책",
      "IAM 정책의 리소스 ARN",
      "KMS 키 정책"
    ],
    "answer": 0,
    "explain": "Lake Formation은 열·행 수준 권한과 데이터 필터로 민감 열을 숨기고 쿼리 엔진에 일관 적용한다. 버킷/IAM/KMS 정책으로는 열 단위 제어가 어렵다."
  },
  {
    "q": "멀티 계정에서 특정 규정(예: 모든 S3 버킷 암호화·퍼블릭 차단, 모든 EBS 암호화)을 \"지속 보장\"하고 위반을 자동 교정하며 신규 계정에도 적용하려 한다. 가장 적합한 것은?",
    "options": [
      "계정마다 수동 Config 규칙",
      "Trusted Advisor만",
      "분기별 수동 점검",
      "Config Conformance Pack을 조직에 배포(자동 교정 + 신규 계정 자동 적용)"
    ],
    "answer": 3,
    "explain": "Config Conformance Pack을 Organizations에 배포하면 규칙 묶음·자동 교정이 모든(신규 포함) 계정에 일관 적용된다. 수동 규칙·점검은 누락·드리프트가 발생한다."
  },
  {
    "q": "수백만 사용자 앱에서 사용자별 알림(모바일 푸시·SMS·이메일)을 대규모로 보내려 한다. 관리형으로 다채널 전송하려면?",
    "options": [
      "EventBridge만",
      "SQS만",
      "SES만",
      "Amazon SNS(모바일 푸시) 및 Pinpoint(캠페인·다채널)"
    ],
    "answer": 3,
    "explain": "모바일 푸시·SMS 팬아웃은 SNS, 세분화 캠페인·다채널·분석은 Pinpoint가 적합하다. SES는 이메일 전용, SQS/EventBridge는 메시징/이벤트 전달이다."
  },
  {
    "q": "멀티 리전 서비스에서 Route 53으로 사용자를 \"가장 가까우면서 정상인\" 엔드포인트로 보내려 한다. 지연 기반과 상태 확인을 결합하되 특정 리전 과부하 시 비중을 낮추고 싶다. 가장 적합한 조합은?",
    "options": [
      "단순 라우팅만",
      "지리 라우팅만",
      "지연 기반 라우팅 + 상태 확인 + 가중치 조합",
      "장애 조치 라우팅만"
    ],
    "answer": 2,
    "explain": "Route 53은 라우팅 정책을 중첩할 수 있어, 지연 기반으로 가까운 리전을 고르되 상태 확인으로 정상 여부를, 가중치로 과부하 리전 비중을 조절한다. 단일 정책만으로는 모든 요건을 못 담는다."
  },
  {
    "q": "글로벌 사용자 업로드를 먼 리전 S3로 빠르게 수집하되, 애플리케이션 코드 변경을 최소화하고 멀티파트 업로드와도 호환되게 하려 한다. 가장 적합한 것은?",
    "options": [
      "CloudFront 업로드",
      "DataSync",
      "Global Accelerator",
      "S3 Transfer Acceleration(엣지 경유 업로드)"
    ],
    "answer": 3,
    "explain": "S3 Transfer Acceleration은 엣지 로케이션을 통해 원거리 업로드를 가속하고 멀티파트와 호환되며 엔드포인트만 바꾸면 된다. CloudFront는 다운로드 캐싱, GA는 비 HTTP용이다."
  },
  {
    "q": "대규모 팬아웃 알림에서 일부 구독자(HTTP 엔드포인트)가 자주 실패한다. 실패 메시지를 유실 없이 보관·재처리하려면?",
    "options": [
      "메시지를 무시",
      "구독을 삭제",
      "SNS 구독에 DLQ(SQS) 설정 + 재시도 정책",
      "SNS를 SQS로 교체"
    ],
    "answer": 2,
    "explain": "SNS 구독별 DLQ(SQS)와 재시도 정책으로 전달 실패 메시지를 격리·보관해 재처리한다. 구독 삭제·무시는 유실을 초래한다."
  },
  {
    "q": "DynamoDB 테이블에 쓰기가 몰리는 시간대에 특정 항목들에 대한 \"강한 일관성 읽기\"가 스로틀링된다. 액세스는 소수 인기 항목에 집중된다. 비용 효율적으로 읽기 스로틀과 지연을 완화하려면?",
    "options": [
      "글로벌 테이블로 전환",
      "DAX 캐시를 도입해 인기 항목 읽기를 흡수",
      "강한 일관성 읽기를 모두 유지하고 RCU만 2배로",
      "Scan을 병렬로 수행"
    ],
    "answer": 1,
    "explain": "DAX는 인기 항목(핫 키) 읽기를 마이크로초로 캐싱해 읽기 스로틀·지연을 완화하고 RCU 소비를 줄인다. 단, DAX는 최종 일관성 캐시이므로 강한 일관성 요건이 절대적이면 적용 범위를 구분해야 한다. RCU 증설만으로는 핫 키 한계를 못 넘는다."
  },
  {
    "q": "프로덕션 트래픽에서 봇·스크래퍼가 로그인 API를 크리덴셜 스터핑으로 공격한다. 지능형 봇 완화와 함께 토큰 기반 검증을 적용하려면?",
    "options": [
      "WAF Bot Control + 계정 탈취 방지(ATP) 규칙 그룹",
      "보안 그룹으로 IP 차단",
      "NACL",
      "Shield Standard만"
    ],
    "answer": 0,
    "explain": "WAF의 Bot Control과 계정 탈취 방지(ATP) 관리형 규칙 그룹으로 봇·크리덴셜 스터핑을 완화한다. 보안 그룹/NACL은 IP 수준이라 지능형 봇에 취약하고, Shield는 DDoS용이다."
  }
];

export default practiceExam;
