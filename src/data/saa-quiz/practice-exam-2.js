// SAA-C03 종합 모의고사 Set 2 — 4개 도메인 혼합 신규 시나리오 100문항
// 난이도: 실제 SAA-C03 시험과 비슷한 레벨.
// 각 문항: { q, options[4], answer(0-based), explain }
// 보기 순서는 무작위화되어 정답 위치(A~D)가 고르게 분산되어 있다.

const practiceExam = [
  {
    "q": "EC2에서 실행되는 애플리케이션이 S3 버킷에 접근해야 한다. 자격증명을 가장 안전하게 제공하는 방법은?",
    "options": [
      "EC2에 IAM 역할(인스턴스 프로파일) 연결",
      "액세스 키를 환경 변수로 전달",
      "루트 계정 키 사용",
      "액세스 키를 코드에 하드코딩"
    ],
    "answer": 0,
    "explain": "EC2에는 IAM 역할을 연결해 임시 자격증명을 자동 공급·회전한다. 장기 액세스 키를 코드나 환경 변수에 두면 유출 위험이 크다."
  },
  {
    "q": "온프레미스에서 S3로 대용량 데이터를 반복 전송하는데 인터넷 회선이 느리고 지연이 크다. 전송을 빠르게 하려면?",
    "options": [
      "S3 수명 주기 규칙",
      "S3 Transfer Acceleration",
      "S3 버전 관리 활성화",
      "S3 서버 액세스 로깅"
    ],
    "answer": 1,
    "explain": "S3 Transfer Acceleration은 CloudFront 엣지로 업로드를 받아 AWS 백본으로 전달해 원거리 대용량 전송을 가속한다. 나머지는 전송 속도와 무관하다."
  },
  {
    "q": "읽기 트래픽이 급증하는 RDS 기반 서비스의 읽기 성능을 확장하려 한다. 가장 적합한 것은?",
    "options": [
      "RDS Proxy",
      "Multi-AZ 활성화",
      "읽기 전용 복제본(Read Replica)",
      "스토리지 자동 확장"
    ],
    "answer": 2,
    "explain": "읽기 복제본은 읽기 쿼리를 분산해 읽기 처리량을 확장한다. Multi-AZ는 HA 목적이고, RDS Proxy는 커넥션 풀링 목적이다."
  },
  {
    "q": "배치 처리 작업이 중단되어도 재시작할 수 있고 비용을 최대한 낮추려 한다. 가장 적합한 구매 옵션은?",
    "options": [
      "Dedicated Host",
      "On-Demand",
      "Reserved Instances",
      "Spot Instances"
    ],
    "answer": 3,
    "explain": "내결함·재시작 가능한 배치는 Spot으로 최대 약 90% 절감한다. 중단되면 재시작하면 된다. 나머지는 더 비싸거나 약정이 필요하다."
  },
  {
    "q": "마이크로서비스 간 비동기 통신에서 메시지가 유실되지 않고 한 번에 하나의 소비자가 처리하도록 하려 한다. 가장 적합한 것은?",
    "options": [
      "SQS 큐",
      "Kinesis Data Streams",
      "EventBridge",
      "SNS 토픽"
    ],
    "answer": 0,
    "explain": "SQS는 메시지를 내구성 있게 버퍼링하고 소비자가 하나씩 꺼내 처리(점대점)한다. SNS는 1:N 팬아웃이다."
  },
  {
    "q": "자주 조회되는 동일 데이터베이스 쿼리의 지연을 낮추고 DB 부하를 줄이려 한다. 가장 적합한 것은?",
    "options": [
      "Multi-AZ 활성화",
      "ElastiCache로 결과 캐싱",
      "인스턴스 크기 확대",
      "EBS IOPS 증가"
    ],
    "answer": 1,
    "explain": "ElastiCache(Redis/Memcached)로 자주 쓰는 쿼리 결과를 인메모리 캐싱해 지연과 DB 부하를 함께 낮춘다."
  },
  {
    "q": "여러 AWS 계정의 비용을 하나로 묶고 볼륨 할인과 RI/SP 공유 혜택을 받으려 한다. 가장 적합한 것은?",
    "options": [
      "단일 계정에 모든 리소스 통합",
      "계정마다 개별 결제",
      "AWS Organizations 통합 결제",
      "계정마다 RI 분리 구매"
    ],
    "answer": 2,
    "explain": "Organizations 통합 결제는 사용량을 합산해 볼륨 할인과 RI/Savings Plans 공유 혜택을 준다."
  },
  {
    "q": "애플리케이션이 데이터베이스 암호 같은 비밀을 안전하게 저장하고 자동으로 교체(rotation)하도록 하려 한다. 가장 적합한 것은?",
    "options": [
      "S3에 암호화 저장",
      "환경 변수",
      "Systems Manager Parameter Store(표준)",
      "Secrets Manager"
    ],
    "answer": 3,
    "explain": "Secrets Manager는 비밀 저장과 Lambda 연동 자동 교체를 지원한다. Parameter Store 표준은 무료지만 자동 교체 기능이 없다."
  },
  {
    "q": "두 리전에 걸쳐 밀리초 단위 읽기·쓰기가 필요한 글로벌 애플리케이션의 데이터 저장소로 가장 적합한 것은?",
    "options": [
      "DynamoDB 글로벌 테이블",
      "단일 리전 RDS",
      "S3 교차 리전 복제",
      "ElastiCache"
    ],
    "answer": 0,
    "explain": "DynamoDB 글로벌 테이블은 다중 리전 간 능동-능동 복제로 각 리전에서 낮은 지연의 읽기·쓰기를 제공한다."
  },
  {
    "q": "VPC 내 EC2가 인터넷 게이트웨이나 NAT 없이 S3에 접근하게 하면서 데이터 전송 비용도 줄이려 한다. 가장 적합한 것은?",
    "options": [
      "인터페이스 엔드포인트(PrivateLink)",
      "게이트웨이 VPC 엔드포인트",
      "NAT 게이트웨이",
      "VPC 피어링"
    ],
    "answer": 1,
    "explain": "S3와 DynamoDB는 게이트웨이 VPC 엔드포인트(무료)로 프라이빗 접근하며 NAT 경유 데이터 전송 비용을 없앤다."
  },
  {
    "q": "Auto Scaling 그룹을 여러 AZ에 배치해 한 AZ 장애에도 서비스가 유지되게 하려 한다. 가장 중요한 설계는?",
    "options": [
      "Elastic IP 고정",
      "단일 AZ에 모든 인스턴스 배치",
      "여러 AZ에 걸친 ASG + ELB",
      "가장 큰 인스턴스 1대"
    ],
    "answer": 2,
    "explain": "ASG를 여러 AZ에 펼치고 앞단에 ELB를 두면 한 AZ가 죽어도 다른 AZ 인스턴스로 트래픽이 흐른다."
  },
  {
    "q": "민감한 개인정보(PII)가 S3 버킷에 저장돼 있는지 자동으로 탐지·분류하려 한다. 가장 적합한 것은?",
    "options": [
      "Amazon Inspector",
      "AWS Config",
      "CloudTrail",
      "Amazon Macie"
    ],
    "answer": 3,
    "explain": "Macie는 머신러닝으로 S3의 PII 등 민감 데이터를 탐지·분류한다. Inspector는 취약점 점검, Config는 구성 준수다."
  },
  {
    "q": "컨테이너 워크로드를 서버 관리 없이 실행하고 사용한 만큼만 과금받으려 한다. 가장 적합한 것은?",
    "options": [
      "ECS/EKS on Fargate",
      "Elastic Beanstalk EC2",
      "Lightsail",
      "EC2에 직접 Docker 설치"
    ],
    "answer": 0,
    "explain": "Fargate는 서버리스 컨테이너 실행 환경으로 노드 관리 없이 작업 단위 과금한다. EC2 기반은 인스턴스 관리가 필요하다."
  },
  {
    "q": "온프레미스 서버에서 SSH 키나 열린 포트 없이 EC2에 안전하게 접속·명령 실행을 하려 한다. 가장 적합한 것은?",
    "options": [
      "퍼블릭 서브넷 bastion 호스트",
      "Systems Manager Session Manager",
      "22번 포트 공개 Security Group",
      "Elastic IP 직접 SSH"
    ],
    "answer": 1,
    "explain": "SSM Session Manager는 인바운드 포트·베스천·키 없이 IAM 권한으로 셸 접속·감사 로그를 제공한다."
  },
  {
    "q": "규정상 로그를 7년간 보관해야 하지만 거의 조회하지 않는다. 비용을 최소화하는 스토리지는?",
    "options": [
      "S3 Standard",
      "S3 Standard-IA",
      "S3 Glacier Deep Archive",
      "EBS 볼륨"
    ],
    "answer": 2,
    "explain": "장기 보관·거의 조회 없음이면 Glacier Deep Archive가 최저가다. 복원에 수 시간이 걸리지만 규정 보관에 적합하다."
  },
  {
    "q": "모든 리전·계정의 API 호출 기록을 남겨 감사와 포렌식에 쓰려 한다. 가장 적합한 것은?",
    "options": [
      "AWS Config",
      "VPC Flow Logs",
      "CloudWatch Logs",
      "AWS CloudTrail"
    ],
    "answer": 3,
    "explain": "CloudTrail은 누가 언제 어떤 API를 호출했는지 기록한다. Config는 리소스 구성 상태, Flow Logs는 네트워크 트래픽이다."
  },
  {
    "q": "여러 VPC와 온프레미스를 중앙 허브로 연결해 네트워크를 단순화하려 한다. 가장 적합한 것은?",
    "options": [
      "Transit Gateway",
      "다수의 NAT 게이트웨이",
      "VPN 터널 전수 연결",
      "VPC 피어링 메시"
    ],
    "answer": 0,
    "explain": "Transit Gateway는 여러 VPC·온프레미스를 허브-스포크로 모아 라우팅을 단순화한다. 피어링 메시는 수가 늘면 관리가 폭증한다."
  },
  {
    "q": "애플리케이션 계층과 데이터 계층 사이의 급격한 트래픽 변동을 흡수해 데이터 계층을 보호하려 한다. 가장 적합한 것은?",
    "options": [
      "CloudFront",
      "SQS로 요청 버퍼링",
      "인스턴스 크기 확대",
      "Multi-AZ RDS"
    ],
    "answer": 1,
    "explain": "SQS로 요청을 큐에 버퍼링하면 소비자가 자기 속도로 처리해 급증 트래픽으로부터 데이터 계층을 보호(부하 평준화)한다."
  },
  {
    "q": "온프레미스 데이터센터와 AWS 간에 일관된 대역폭과 낮은 지연의 전용 연결이 필요하다. 가장 적합한 것은?",
    "options": [
      "인터넷 게이트웨이",
      "Site-to-Site VPN",
      "Direct Connect",
      "Transit Gateway"
    ],
    "answer": 2,
    "explain": "Direct Connect는 전용 물리 회선으로 일관된 성능과 낮은 지연을 제공한다. VPN은 인터넷 경유라 변동이 크다."
  },
  {
    "q": "정적 콘텐츠가 아닌 TCP/UDP 기반 글로벌 애플리케이션의 지연을 줄이고 빠른 리전 장애 조치를 원한다. 가장 적합한 것은?",
    "options": [
      "Route 53 가중 라우팅",
      "ELB",
      "CloudFront",
      "AWS Global Accelerator"
    ],
    "answer": 3,
    "explain": "Global Accelerator는 AWS 글로벌 네트워크로 TCP/UDP 트래픽 경로를 최적화하고 고정 IP로 빠른 리전 장애 조치를 제공한다. CloudFront는 HTTP 캐싱 중심이다."
  },
  {
    "q": "여러 Linux EC2 인스턴스가 동시에 같은 파일 시스템을 공유해 읽고 써야 한다. 가장 적합한 것은?",
    "options": [
      "Amazon EFS",
      "인스턴스 스토어",
      "S3 마운트",
      "EBS 볼륨 공유"
    ],
    "answer": 0,
    "explain": "EFS는 여러 EC2가 동시에 마운트하는 NFS 공유 파일 시스템으로 다중 AZ에서 확장된다. EBS는 기본적으로 단일 인스턴스 연결이다."
  },
  {
    "q": "KMS로 암호화한 데이터를 교체 요건에 맞춰 키를 주기적으로 자동 교체하려 한다. 가장 적합한 것은?",
    "options": [
      "키를 S3에 백업",
      "KMS 자동 키 교체 활성화",
      "매번 새 버킷 생성",
      "클라이언트에서 수동 재암호화"
    ],
    "answer": 1,
    "explain": "KMS 고객 관리 키는 자동 교체(연 1회 등)를 켤 수 있고, 이전 키 자료를 보관해 기존 암호문도 복호화한다."
  },
  {
    "q": "매우 짧은 RTO/RPO가 요구되는 미션 크리티컬 서비스의 DR 전략으로 가장 적합한 것은?",
    "options": [
      "백업 & 복원",
      "파일럿 라이트",
      "다중 사이트 액티브-액티브",
      "스냅샷만 보관"
    ],
    "answer": 2,
    "explain": "다중 사이트 액티브-액티브는 여러 리전에서 동시에 운영해 거의 0에 가까운 RTO/RPO를 제공한다. 비용은 가장 높다."
  },
  {
    "q": "Lambda 함수가 VPC 내 RDS에 접근하면서도 인터넷의 외부 API를 호출해야 한다. 가장 적합한 구성은?",
    "options": [
      "RDS를 퍼블릭으로 공개",
      "퍼블릭 서브넷에 Lambda 배치 후 공인 IP",
      "Lambda를 VPC 밖에 둔다",
      "Lambda를 프라이빗 서브넷에 두고 NAT 게이트웨이 경유"
    ],
    "answer": 3,
    "explain": "VPC 연결 Lambda는 프라이빗 서브넷에 두고, 외부 호출은 NAT 게이트웨이로 아웃바운드한다. RDS 공개나 퍼블릭 배치는 보안상 부적절하다."
  },
  {
    "q": "사용자 로그인·회원가입·소셜 로그인 기능을 직접 구현하지 않고 관리형으로 제공하려 한다. 가장 적합한 것은?",
    "options": [
      "Amazon Cognito 사용자 풀",
      "Secrets Manager",
      "Directory Service",
      "IAM 사용자 생성"
    ],
    "answer": 0,
    "explain": "Cognito 사용자 풀은 앱 사용자 가입·로그인·소셜 연동·토큰 발급을 관리형으로 제공한다. IAM은 AWS 리소스 접근용이다."
  },
  {
    "q": "S3 객체를 특정 사용자에게 시간 제한부로 임시 다운로드 링크로 제공하려 한다. 가장 적합한 것은?",
    "options": [
      "버킷을 퍼블릭으로 전환",
      "사전 서명 URL(presigned URL)",
      "IAM 사용자 생성 후 키 전달",
      "CloudFront 공개 배포"
    ],
    "answer": 1,
    "explain": "사전 서명 URL은 만료 시간이 있는 임시 접근 링크를 발급해 버킷을 공개하지 않고도 특정 객체를 공유한다."
  },
  {
    "q": "RDS 데이터베이스에 커넥션이 폭증해 연결 고갈이 발생한다. 서버리스·람다 다수 연결을 효율적으로 처리하려면?",
    "options": [
      "Multi-AZ",
      "인스턴스 크기 확대",
      "RDS Proxy",
      "읽기 복제본"
    ],
    "answer": 2,
    "explain": "RDS Proxy는 커넥션 풀링으로 다수의 연결(특히 Lambda)을 효율적으로 공유해 연결 고갈과 장애 조치 시간을 줄인다."
  },
  {
    "q": "HPC 워크로드가 수백 노드 간 매우 낮은 네트워크 지연과 높은 대역폭을 요구한다. 가장 적합한 배치는?",
    "options": [
      "파티션 배치 그룹",
      "여러 리전 분산",
      "분산(Spread) 배치 그룹",
      "클러스터(Cluster) 배치 그룹"
    ],
    "answer": 3,
    "explain": "클러스터 배치 그룹은 같은 AZ 내에 인스턴스를 근접 배치해 낮은 지연·높은 대역폭을 제공한다. HPC에 적합하다."
  },
  {
    "q": "조직 전체에 특정 리전 사용 금지, 특정 서비스 차단 같은 가드레일을 강제하려 한다. 가장 적합한 것은?",
    "options": [
      "Organizations 서비스 제어 정책(SCP)",
      "Security Group",
      "버킷 정책",
      "IAM 사용자 정책"
    ],
    "answer": 0,
    "explain": "SCP는 Organizations 계정들의 권한 상한을 정해 리전·서비스 사용을 조직 차원에서 제한한다. 단, 관리 계정에는 적용되지 않는다."
  },
  {
    "q": "다른 AWS 계정의 역할을 수임해 리소스에 접근하게 하려 한다. 가장 적합한 메커니즘은?",
    "options": [
      "액세스 키 공유",
      "STS AssumeRole로 교차 계정 역할 수임",
      "루트 자격증명 공유",
      "퍼블릭 버킷"
    ],
    "answer": 1,
    "explain": "교차 계정 접근은 신뢰 정책이 설정된 IAM 역할을 STS AssumeRole로 수임해 임시 자격증명을 받는 것이 표준이다."
  },
  {
    "q": "DynamoDB 테이블의 실수 삭제·손상에 대비해 특정 시점으로 복구할 수 있게 하려 한다. 가장 적합한 것은?",
    "options": [
      "온디맨드 용량",
      "글로벌 테이블",
      "포인트 인 타임 복구(PITR)",
      "DAX"
    ],
    "answer": 2,
    "explain": "PITR는 최근 35일 내 임의 시점으로 DynamoDB 테이블을 복구한다. 글로벌 테이블은 다중 리전 복제, DAX는 캐시다."
  },
  {
    "q": "트래픽이 낮에만 몰리고 밤에는 거의 없는 서비스의 EC2 비용을 줄이려 한다. 가장 적합한 것은?",
    "options": [
      "Reserved Instance 다수 구매",
      "Dedicated Host",
      "가장 큰 인스턴스 상시 가동",
      "Auto Scaling으로 유휴 시 축소"
    ],
    "answer": 3,
    "explain": "Auto Scaling으로 수요에 맞춰 밤에 축소하면 유휴 비용을 없앤다. 상시 대형 인스턴스나 과다 RI는 낭비다."
  },
  {
    "q": "온프레미스 파일 서버를 AWS로 확장해 자주 쓰는 파일은 로컬 캐시, 나머지는 S3에 두려 한다. 가장 적합한 것은?",
    "options": [
      "Storage Gateway(File Gateway)",
      "DataSync",
      "Direct Connect",
      "Snowball"
    ],
    "answer": 0,
    "explain": "File Gateway는 온프레미스에 NFS/SMB로 보이면서 데이터를 S3에 저장하고 자주 쓰는 파일을 로컬 캐시한다. DataSync는 일회성·대량 전송에 적합하다."
  },
  {
    "q": "대량의 과거 데이터를 네트워크 없이 물리적으로 AWS로 옮기려 한다. 가장 적합한 것은?",
    "options": [
      "S3 멀티파트 업로드",
      "AWS Snowball",
      "DataSync",
      "Direct Connect"
    ],
    "answer": 1,
    "explain": "회선 대역폭으로 옮기기엔 너무 큰 데이터는 Snowball 같은 물리 디바이스로 운송한다."
  },
  {
    "q": "실시간 스트리밍 데이터(클릭스트림·IoT)를 순서대로 수집해 여러 소비자가 재처리할 수 있게 하려 한다. 가장 적합한 것은?",
    "options": [
      "S3 이벤트",
      "SQS 표준 큐",
      "Kinesis Data Streams",
      "SNS"
    ],
    "answer": 2,
    "explain": "Kinesis Data Streams는 순서 보장·보존 기간 내 재처리·다중 소비자를 지원하는 실시간 스트리밍에 적합하다."
  },
  {
    "q": "S3 데이터를 서버 없이 표준 SQL로 바로 질의해 분석하려 한다. 가장 적합한 것은?",
    "options": [
      "Amazon Redshift 상시 클러스터",
      "EMR",
      "RDS",
      "Amazon Athena"
    ],
    "answer": 3,
    "explain": "Athena는 S3 데이터를 서버리스로 SQL 질의하고 스캔량 기준 과금한다. 간헐적 분석에 비용 효율적이다."
  },
  {
    "q": "EC2 인스턴스 유형이 과대 프로비저닝됐는지 분석해 적정 크기를 권고받으려 한다. 가장 적합한 것은?",
    "options": [
      "AWS Compute Optimizer",
      "CloudTrail",
      "Trusted Advisor 보안 점검",
      "Config"
    ],
    "answer": 0,
    "explain": "Compute Optimizer는 사용률을 분석해 과대·과소 프로비저닝을 찾아 적정 인스턴스를 권고한다."
  },
  {
    "q": "예산을 초과할 것 같으면 알림을 받고 비용을 추적하려 한다. 가장 적합한 것은?",
    "options": [
      "Config",
      "AWS Budgets",
      "Cost Explorer만",
      "CloudWatch 지표"
    ],
    "answer": 1,
    "explain": "AWS Budgets는 비용·사용량 임계치에 알림을 설정한다. Cost Explorer는 시각화·분석 도구다."
  },
  {
    "q": "계정에서 비정상 로그인·암호화폐 채굴·포트 스캔 같은 위협을 지속적으로 탐지하려 한다. 가장 적합한 것은?",
    "options": [
      "Config",
      "Macie",
      "GuardDuty",
      "WAF"
    ],
    "answer": 2,
    "explain": "GuardDuty는 CloudTrail·VPC Flow Logs·DNS 로그를 분석해 위협을 지능형으로 탐지한다."
  },
  {
    "q": "대규모 DDoS 공격에 대한 보호와 전담 대응팀 지원이 필요한 금융 서비스다. 가장 적합한 것은?",
    "options": [
      "WAF만",
      "Security Group",
      "Shield Standard",
      "Shield Advanced"
    ],
    "answer": 3,
    "explain": "Shield Advanced는 고급 DDoS 완화, 요금 보호, 24/7 DRT 대응을 제공한다. Standard는 기본 보호로 자동 적용된다."
  },
  {
    "q": "ALB가 HTTPS 트래픽을 받아 백엔드로 전달할 때 SSL 종료와 인증서 관리를 단순화하려 한다. 가장 적합한 것은?",
    "options": [
      "ALB에서 ACM 인증서로 SSL 종료",
      "NLB로 TCP 패스스루만",
      "CloudFront 없이 직접 노출",
      "각 EC2에 인증서 설치"
    ],
    "answer": 0,
    "explain": "ALB에 ACM 인증서를 붙여 SSL 종료를 처리하면 인증서 관리가 중앙화되고 백엔드 부담이 준다."
  },
  {
    "q": "Route 53에서 기본 리전이 죽으면 자동으로 대체 리전으로 트래픽을 보내려 한다. 가장 적합한 라우팅은?",
    "options": [
      "가중 라우팅",
      "장애 조치(failover) 라우팅 + 상태 확인",
      "지연 기반 라우팅",
      "단순 라우팅"
    ],
    "answer": 1,
    "explain": "장애 조치 라우팅은 상태 확인과 연계해 주 리소스가 비정상이면 보조로 자동 전환한다."
  },
  {
    "q": "새 버전에 트래픽의 10%만 먼저 보내 검증하는 카나리 배포를 DNS로 구현하려 한다. 가장 적합한 것은?",
    "options": [
      "지연 기반 라우팅",
      "지리 라우팅",
      "가중 라우팅",
      "장애 조치 라우팅"
    ],
    "answer": 2,
    "explain": "가중 라우팅으로 레코드별 가중치(예: 90/10)를 주어 일부 트래픽만 새 버전으로 보낸다."
  },
  {
    "q": "EBS 볼륨과 스냅샷을 암호화하되 조직 전체 신규 볼륨이 기본 암호화되게 하려 한다. 가장 적합한 것은?",
    "options": [
      "볼륨마다 수동 암호화",
      "암호화는 불가능",
      "S3로 이전",
      "리전별 EBS 기본 암호화 설정 활성화"
    ],
    "answer": 3,
    "explain": "EBS 기본 암호화를 리전 수준에서 켜면 이후 생성되는 모든 볼륨·스냅샷이 KMS로 자동 암호화된다."
  },
  {
    "q": "온디맨드로 예측 불가하게 치솟는 DynamoDB 트래픽에 프로비저닝 관리 부담 없이 대응하려 한다. 가장 적합한 것은?",
    "options": [
      "온디맨드 용량 모드",
      "프로비저닝 + 낮은 고정값",
      "DAX만",
      "글로벌 테이블"
    ],
    "answer": 0,
    "explain": "DynamoDB 온디맨드 모드는 용량 계획 없이 트래픽에 자동 대응한다. 예측 불가·변동 큰 워크로드에 적합하다."
  },
  {
    "q": "SQS에서 반복 실패해 처리되지 못한 메시지를 따로 모아 분석하려 한다. 가장 적합한 것은?",
    "options": [
      "메시지 삭제",
      "데드레터 큐(DLQ)",
      "FIFO 큐 전환",
      "가시성 타임아웃 0"
    ],
    "answer": 1,
    "explain": "DLQ에 최대 수신 횟수를 초과한 메시지를 격리해 원인 분석·재처리에 쓴다."
  },
  {
    "q": "CloudFront로 제공하는 S3 콘텐츠를 S3 직접 URL로는 접근 못 하게 막으려 한다. 가장 적합한 것은?",
    "options": [
      "사전 서명 URL만",
      "WAF 규칙",
      "Origin Access Control(OAC)",
      "버킷 퍼블릭 공개"
    ],
    "answer": 2,
    "explain": "OAC(구 OAI)로 CloudFront만 S3 오리진에 접근하도록 제한하고 S3 직접 접근을 차단한다."
  },
  {
    "q": "다계정 환경에서 사용자에게 중앙 집중식 SSO로 여러 계정·앱 접근을 부여하려 한다. 가장 적합한 것은?",
    "options": [
      "계정마다 IAM 사용자 생성",
      "루트 계정 공유",
      "액세스 키 배포",
      "IAM Identity Center(구 AWS SSO)"
    ],
    "answer": 3,
    "explain": "IAM Identity Center는 외부 IdP 연동과 다계정 권한 집합으로 중앙 SSO를 제공한다."
  },
  {
    "q": "분석용으로 자주 생성되는 임시 데이터를 담는데, 인스턴스 종료 시 사라져도 무방하고 최고 성능이 필요하다. 가장 적합한 것은?",
    "options": [
      "인스턴스 스토어(ephemeral)",
      "EBS gp3",
      "EFS",
      "S3"
    ],
    "answer": 0,
    "explain": "인스턴스 스토어는 물리적으로 붙은 고성능 임시 스토리지로, 휘발성이 허용되는 임시 데이터에 적합하다."
  },
  {
    "q": "온프레미스와 AWS 간 대량 데이터를 주기적으로 동기화하며 전송을 자동화·검증하려 한다. 가장 적합한 것은?",
    "options": [
      "Direct Connect만",
      "AWS DataSync",
      "Snowball",
      "S3 콘솔 수동 업로드"
    ],
    "answer": 1,
    "explain": "DataSync는 온프레미스-AWS 간 대량 데이터 전송을 자동화하고 무결성을 검증하며 주기적 동기화를 지원한다."
  },
  {
    "q": "NAT 게이트웨이 데이터 처리 비용이 커지고 있다. 프라이빗 서브넷에서 S3로 나가는 트래픽 비용을 줄이려면?",
    "options": [
      "퍼블릭 서브넷으로 이동",
      "인터넷 게이트웨이 추가",
      "게이트웨이 VPC 엔드포인트(S3)로 전환",
      "NAT 인스턴스로 교체"
    ],
    "answer": 2,
    "explain": "S3용 게이트웨이 엔드포인트는 무료이며 NAT를 우회해 데이터 처리 비용을 없앤다."
  },
  {
    "q": "여러 리전 사용자에게 API를 제공하는데 오리진은 한 리전에 있다. 동적 API 응답의 전역 지연을 낮추려 한다. 가장 적합한 것은?",
    "options": [
      "S3 교차 리전 복제",
      "RDS 읽기 복제본",
      "EBS 다중 연결",
      "CloudFront(동적 콘텐츠 가속)"
    ],
    "answer": 3,
    "explain": "CloudFront는 정적뿐 아니라 동적 콘텐츠도 엣지~오리진 구간을 AWS 백본으로 최적화해 전역 지연을 낮춘다."
  },
  {
    "q": "여러 계정의 로그를 한 곳에 모아 중앙에서 보관·분석하려 한다. 가장 적합한 패턴은?",
    "options": [
      "중앙 로깅 계정의 S3 버킷으로 집계",
      "계정마다 로컬 디스크 저장",
      "로그 비활성화",
      "이메일로 로그 전송"
    ],
    "answer": 0,
    "explain": "CloudTrail·로그를 중앙 로깅 계정의 S3로 교차 계정 전송해 집계·보관·분석하는 것이 표준 패턴이다."
  },
  {
    "q": "애플리케이션이 분당 수천 건의 작은 쓰기를 DynamoDB에 하는데 특정 파티션에 집중돼 스로틀링이 난다. 근본 해결은?",
    "options": [
      "읽기 복제본 추가",
      "고르게 분산되는 파티션 키 설계",
      "온디맨드로만 전환",
      "DAX 추가"
    ],
    "answer": 1,
    "explain": "핫 파티션은 카디널리티 높은·고르게 분산되는 파티션 키 설계로 해결한다. 용량만 올리면 비용만 늘고 근본 해결이 아니다."
  },
  {
    "q": "S3 객체의 실수 영구 삭제를 방지하고 삭제에 MFA를 요구하려 한다. 가장 적합한 조합은?",
    "options": [
      "수명 주기 규칙",
      "SSE-KMS",
      "버전 관리 + MFA Delete",
      "Block Public Access"
    ],
    "answer": 2,
    "explain": "버전 관리로 이전 버전을 보존하고 MFA Delete로 버전 영구 삭제 시 MFA를 요구해 실수·악의적 삭제를 막는다."
  },
  {
    "q": "주기적으로 모든 EBS 볼륨의 스냅샷을 자동 생성·보존·정리하려 한다. 가장 적합한 것은?",
    "options": [
      "수동 스냅샷",
      "S3 수명 주기",
      "Config",
      "Data Lifecycle Manager(DLM)"
    ],
    "answer": 3,
    "explain": "DLM은 태그 기반으로 EBS 스냅샷 생성·보존·삭제를 자동화해 백업 관리와 비용을 효율화한다."
  },
  {
    "q": "ALB 대상 그룹의 비정상 인스턴스로 트래픽이 가지 않게 하려 한다. 가장 적합한 것은?",
    "options": [
      "상태 확인(health check) 구성",
      "모든 인스턴스에 고정 세션",
      "단일 AZ 사용",
      "Elastic IP 부여"
    ],
    "answer": 0,
    "explain": "ELB 상태 확인이 비정상으로 판정한 대상은 트래픽에서 제외되고, 복구되면 다시 포함된다."
  },
  {
    "q": "온디맨드 EC2 Windows 라이선스를 BYOL로 쓰며 물리 서버 수준 격리가 규정상 필요하다. 가장 적합한 것은?",
    "options": [
      "Fargate",
      "Dedicated Host",
      "Spot",
      "기본 공유 테넌시"
    ],
    "answer": 1,
    "explain": "Dedicated Host는 물리 서버를 전용 할당해 소켓/코어 단위 BYOL 라이선스와 물리 격리 요건을 충족한다."
  },
  {
    "q": "EC2 기반 서비스가 가끔만 바쁘고 대부분 유휴다. 컨테이너화돼 있고 운영 부담을 줄이며 비용도 아끼려 한다. 가장 적합한 것은?",
    "options": [
      "Dedicated Host",
      "RI 다수 구매",
      "Fargate(사용량 기반)",
      "상시 대형 EC2"
    ],
    "answer": 2,
    "explain": "변동·간헐 컨테이너 워크로드는 Fargate가 노드 관리 없이 작업 단위 과금이라 비용·운영 면에서 유리하다."
  },
  {
    "q": "조직의 보안·비용·성능 모범사례 위반을 한눈에 점검받으려 한다. 가장 적합한 것은?",
    "options": [
      "CloudTrail",
      "Macie",
      "Inspector",
      "AWS Trusted Advisor"
    ],
    "answer": 3,
    "explain": "Trusted Advisor는 비용 최적화·보안·내결함성·성능·서비스 한도 전반의 모범사례 점검을 제공한다."
  },
  {
    "q": "두 AZ에 걸친 ALB가 특정 AZ 대상에만 부하가 쏠린다. 고르게 분산하려면?",
    "options": [
      "교차 영역 부하 분산(cross-zone) 활성화",
      "단일 AZ만 사용",
      "고정 세션 강제",
      "NLB로 교체"
    ],
    "answer": 0,
    "explain": "교차 영역 부하 분산을 켜면 AZ별 대상 수가 달라도 전체 대상에 고르게 분산한다. ALB는 기본 활성화다."
  },
  {
    "q": "CloudFront 오리진인 ALB가 장애 날 때 다른 오리진으로 자동 전환해 가용성을 높이려 한다. 가장 적합한 것은?",
    "options": [
      "WAF",
      "CloudFront 오리진 그룹(원본 장애 조치)",
      "단일 오리진 유지",
      "Route 53만"
    ],
    "answer": 1,
    "explain": "CloudFront 오리진 그룹은 주 오리진 실패 시 보조 오리진으로 자동 전환해 가용성을 높인다."
  },
  {
    "q": "다수 Lambda·EC2가 공통 설정값(비밀 아님)을 계층적으로 공유·버전 관리하려 한다. 비용 없이 쓰려면?",
    "options": [
      "S3 공개 버킷",
      "DynamoDB",
      "Systems Manager Parameter Store(표준)",
      "Secrets Manager"
    ],
    "answer": 2,
    "explain": "Parameter Store 표준 파라미터는 무료로 계층적 설정값을 저장·버전 관리한다. 자동 교체가 필요한 비밀은 Secrets Manager다."
  },
  {
    "q": "RDS 백업을 특정 시점으로 복구할 수 있게 하려 한다. 기본으로 활성화되는 기능은?",
    "options": [
      "읽기 복제본",
      "Multi-AZ",
      "스토리지 자동 확장",
      "자동 백업(보존 기간 내 PITR)"
    ],
    "answer": 3,
    "explain": "RDS 자동 백업은 보존 기간 내 임의 시점 복구(PITR)를 제공한다. 수동 스냅샷은 시점 복구가 아니라 생성 시점 기준이다."
  },
  {
    "q": "컨테이너 이미지와 아티팩트를 사설로 안전하게 저장·배포하려 한다. 가장 적합한 것은?",
    "options": [
      "Amazon ECR",
      "S3 퍼블릭 버킷",
      "DynamoDB",
      "EFS"
    ],
    "answer": 0,
    "explain": "ECR은 사설 컨테이너 레지스트리로 이미지 스캔·IAM 통합·암호화를 제공한다."
  },
  {
    "q": "온프레미스 AD 사용자가 AWS 리소스에 기존 자격증명으로 접근하게 연동하려 한다. 가장 적합한 것은?",
    "options": [
      "S3 퍼블릭",
      "AWS Directory Service / IAM Identity Center 연동",
      "사용자마다 IAM 사용자 수동 생성",
      "루트 계정 공유"
    ],
    "answer": 1,
    "explain": "Directory Service(AD 연동)나 IAM Identity Center의 외부 IdP 연동으로 기존 AD 자격증명을 AWS 접근에 연계한다."
  },
  {
    "q": "VPC 내 리소스가 KMS·SSM 같은 AWS 서비스에 인터넷 없이 사설로 접근하게 하려 한다. 가장 적합한 것은?",
    "options": [
      "NAT 게이트웨이",
      "VPC 피어링",
      "인터페이스 VPC 엔드포인트(PrivateLink)",
      "게이트웨이 엔드포인트"
    ],
    "answer": 2,
    "explain": "대부분의 AWS 서비스(KMS·SSM·ECR 등)는 인터페이스 엔드포인트(PrivateLink)로 사설 접근한다. 게이트웨이 엔드포인트는 S3·DynamoDB 전용이다."
  },
  {
    "q": "EC2 메타데이터 탈취(SSRF) 공격을 완화하려 한다. 가장 적합한 조치는?",
    "options": [
      "메타데이터 비활성화만 신뢰",
      "퍼블릭 IP 제거",
      "보안 그룹 전체 허용",
      "IMDSv2(토큰 기반) 강제"
    ],
    "answer": 3,
    "explain": "IMDSv2는 세션 토큰을 요구해 SSRF로 인스턴스 메타데이터(및 역할 자격증명) 탈취를 크게 완화한다."
  },
  {
    "q": "대규모 파일 업로드가 중간에 실패하면 전체를 다시 올려야 해 비효율적이다. 가장 적합한 S3 기법은?",
    "options": [
      "멀티파트 업로드",
      "단일 PUT",
      "Transfer Acceleration만",
      "버전 관리"
    ],
    "answer": 0,
    "explain": "멀티파트 업로드는 파일을 여러 파트로 나눠 병렬 업로드하고 실패한 파트만 재전송해 대용량 업로드에 효율적이다."
  },
  {
    "q": "콘텐츠를 특정 국가에서만 볼 수 있게 제한하려 한다. 가장 적합한 것은?",
    "options": [
      "Route 53 지리 라우팅",
      "CloudFront 지리적 제한(Geo Restriction)",
      "Security Group",
      "버킷 정책 IP만"
    ],
    "answer": 1,
    "explain": "CloudFront 지리적 제한으로 국가 단위 허용/차단을 설정한다. Route 53 지리 라우팅은 라우팅 분기이지 접근 차단이 아니다."
  },
  {
    "q": "결제·주문 처리에서 동일 메시지가 두 번 처리되면 안 된다. 애플리케이션 수준에서 가장 안전한 설계는?",
    "options": [
      "재시도 비활성화",
      "단일 소비자 고정",
      "멱등성(idempotency) 키로 중복 처리 방지",
      "표준 큐로 변경"
    ],
    "answer": 2,
    "explain": "멱등성 키를 두어 같은 작업이 여러 번 와도 한 번만 반영되게 설계하면 재시도·중복 전달에도 안전하다."
  },
  {
    "q": "온프레미스 백업을 저렴하게 클라우드에 보관하되 가끔 빠른 복원이 필요할 수 있다. 가장 적합한 것은?",
    "options": [
      "S3 Standard",
      "Glacier Deep Archive",
      "EBS",
      "S3 Glacier Instant Retrieval"
    ],
    "answer": 3,
    "explain": "Glacier Instant Retrieval은 아카이브 수준의 저렴한 비용에 밀리초 즉시 조회를 제공해 드물지만 빠른 복원이 필요한 백업에 적합하다."
  },
  {
    "q": "EFS 비용을 줄이려 하는데 자주 안 쓰는 파일이 많다. 가장 적합한 것은?",
    "options": [
      "EFS Infrequent Access(IA) 수명 주기 정책",
      "모두 S3로 이동",
      "gp3로 교체",
      "버전 관리"
    ],
    "answer": 0,
    "explain": "EFS 수명 주기 정책으로 일정 기간 미접근 파일을 저렴한 EFS IA로 자동 이동해 비용을 줄인다."
  },
  {
    "q": "EKS/ECS 서비스가 트래픽에 따라 작업 수를 자동 조절하게 하려 한다. 가장 적합한 것은?",
    "options": [
      "Spot만 사용",
      "Service Auto Scaling(target tracking)",
      "수동 작업 수 조정",
      "단일 작업 고정"
    ],
    "answer": 1,
    "explain": "컨테이너 서비스 오토스케일링으로 CPU·요청 수 같은 지표 목표에 맞춰 작업 수를 자동 조절한다."
  },
  {
    "q": "민감 로그를 CloudWatch Logs에 저장할 때 저장 데이터를 암호화하려 한다. 가장 적합한 것은?",
    "options": [
      "S3로만 이관",
      "로그 비활성화",
      "로그 그룹에 KMS 키로 암호화 적용",
      "평문 저장 후 접근 제한"
    ],
    "answer": 2,
    "explain": "CloudWatch Logs 로그 그룹에 KMS 키를 연결해 저장 데이터를 암호화한다."
  },
  {
    "q": "고가용성 NAT 구성을 위해 단일 장애점을 없애려 한다. 가장 적합한 것은?",
    "options": [
      "단일 NAT 게이트웨이",
      "NAT 인스턴스 1대",
      "인터넷 게이트웨이만",
      "각 AZ마다 NAT 게이트웨이 배치"
    ],
    "answer": 3,
    "explain": "NAT 게이트웨이를 AZ마다 두고 각 서브넷이 자기 AZ NAT로 라우팅하면 한 AZ 장애가 다른 AZ에 영향을 주지 않는다."
  },
  {
    "q": "여러 팀이 공용 VPC 네트워크를 공유하되 각자 리소스를 자기 계정에서 관리하게 하려 한다. 가장 적합한 것은?",
    "options": [
      "VPC 공유(Resource Access Manager)",
      "계정마다 VPC 복제",
      "VPC 피어링 전수",
      "퍼블릭 서브넷 공유"
    ],
    "answer": 0,
    "explain": "RAM으로 VPC 서브넷을 여러 계정과 공유하면 중앙 네트워크를 공유하면서 각 계정이 자기 리소스를 운영한다."
  },
  {
    "q": "실시간 대시보드가 DynamoDB 테이블 변경을 즉시 반영해야 한다. 변경 이벤트를 흘려보내려면?",
    "options": [
      "S3 이벤트",
      "DynamoDB Streams + Lambda",
      "주기적 전체 스캔",
      "RDS 트리거"
    ],
    "answer": 1,
    "explain": "DynamoDB Streams가 항목 변경을 캡처하고 Lambda가 이를 받아 실시간 처리·전파한다. 전체 스캔은 비싸고 느리다."
  },
  {
    "q": "Spot 중단에 대비해 상태를 보존하고 여러 Spot 풀에 분산해 가용성을 높이려 한다. 가장 적합한 것은?",
    "options": [
      "On-Demand만 사용",
      "단일 AZ 집중",
      "체크포인트 + 여러 인스턴스 풀 다양화",
      "단일 Spot 풀 고정"
    ],
    "answer": 2,
    "explain": "작업 상태를 체크포인트로 저장하고 여러 인스턴스 유형·AZ(Spot 풀)로 다양화하면 중단 영향을 줄인다."
  },
  {
    "q": "애플리케이션 계정이 암호화된 S3 객체를 읽으려면 어떤 권한이 함께 필요한가?",
    "options": [
      "S3 읽기 권한만",
      "KMS 권한만",
      "버킷 퍼블릭 공개",
      "S3 읽기 권한 + KMS 키 Decrypt 권한"
    ],
    "answer": 3,
    "explain": "SSE-KMS 객체를 읽으려면 S3 GetObject와 함께 해당 KMS 키에 대한 Decrypt 권한이 모두 있어야 한다."
  },
  {
    "q": "분석가가 방대한 S3 로그를 비동기로 대규모 분산 처리(Hadoop/Spark)하려 한다. 가장 적합한 것은?",
    "options": [
      "Amazon EMR",
      "Athena 단건 쿼리",
      "RDS",
      "DynamoDB"
    ],
    "answer": 0,
    "explain": "EMR은 관리형 Hadoop/Spark로 대규모 분산 배치 처리에 적합하다. Athena는 서버리스 임시 SQL 질의에 맞다."
  },
  {
    "q": "웹 계층이 DB 자격증명을 코드 없이 안전하게 주입받되, 인프라 코드로 재현 가능하게 관리하려 한다. 가장 적합한 조합은?",
    "options": [
      "퍼블릭 파라미터",
      "Secrets Manager + IAM 역할로 런타임 조회",
      "AMI에 암호 포함",
      "사용자 데이터에 평문 삽입"
    ],
    "answer": 1,
    "explain": "비밀은 Secrets Manager에 두고 EC2/컨테이너의 IAM 역할로 런타임 조회하면 코드·이미지에서 분리되고 교체·감사가 쉽다."
  },
  {
    "q": "애플리케이션이 특정 시간대에만 대규모 배치를 돌리고 평소엔 거의 안 쓴다. 데이터 웨어하우스 비용을 아끼려면?",
    "options": [
      "DynamoDB로 전환",
      "EBS 확대",
      "Redshift Serverless 또는 일시정지/재개",
      "상시 대형 Redshift 클러스터"
    ],
    "answer": 2,
    "explain": "간헐 분석은 Redshift Serverless나 클러스터 일시정지/재개로 쓰지 않는 시간의 비용을 줄인다."
  },
  {
    "q": "모바일 앱이 S3에 직접 업로드하되 임시·제한된 권한만 받게 하려 한다. 가장 적합한 것은?",
    "options": [
      "앱에 IAM 액세스 키 포함",
      "버킷 퍼블릭 쓰기",
      "루트 키 사용",
      "Cognito 자격증명 풀로 임시 AWS 자격증명 발급"
    ],
    "answer": 3,
    "explain": "Cognito 자격증명 풀(Identity Pool)은 인증된 사용자에게 STS 임시 자격증명을 발급해 앱에 장기 키를 심지 않고 S3 접근을 허용한다."
  },
  {
    "q": "읽기·쓰기 모두 급증하는 세션 스토어가 필요하고 고가용성·자동 장애 조치도 원한다. 가장 적합한 것은?",
    "options": [
      "ElastiCache for Redis(클러스터 모드·복제)",
      "Memcached 단일 노드",
      "RDS 단일 AZ",
      "EBS"
    ],
    "answer": 0,
    "explain": "Redis는 복제·자동 장애 조치·영속성을 지원해 고가용 세션 스토어에 적합하다. Memcached는 단순 캐시로 복제·장애 조치가 없다."
  },
  {
    "q": "인터넷에서 들어오는 트래픽을 수백만 TPS로 처리하며 초저지연 L4 로드밸런싱과 고정 IP가 필요하다. 가장 적합한 것은?",
    "options": [
      "API Gateway",
      "Network Load Balancer(NLB)",
      "Application Load Balancer",
      "Classic Load Balancer"
    ],
    "answer": 1,
    "explain": "NLB는 L4에서 초고성능·초저지연을 제공하고 AZ당 고정 IP를 지원한다. ALB는 L7 라우팅 중심이다."
  },
  {
    "q": "애플리케이션이 큐 메시지를 처리하는 동안 다른 소비자가 같은 메시지를 보지 못하게 하되, 처리 실패 시 다시 보이게 하려 한다. 가장 적합한 것은?",
    "options": [
      "DLQ만",
      "메시지 보존 0",
      "SQS 가시성 타임아웃",
      "FIFO 전환"
    ],
    "answer": 2,
    "explain": "가시성 타임아웃 동안 메시지는 다른 소비자에게 숨겨지고, 타임아웃 내 삭제되지 않으면 다시 큐에 보인다."
  },
  {
    "q": "온프레미스와 AWS 간 VPN이 가끔 끊겨 안정적 백업 경로가 필요하다. 가장 적합한 구성은?",
    "options": [
      "VPN 단일 터널",
      "퍼블릭 인터넷 직결",
      "단일 Direct Connect만",
      "Direct Connect + VPN 백업"
    ],
    "answer": 3,
    "explain": "Direct Connect를 주 경로로, Site-to-Site VPN을 백업으로 두면 전용선 장애 시에도 연결을 유지한다."
  },
  {
    "q": "규정상 특정 데이터는 반드시 한 국가(리전) 안에만 저장·처리돼야 한다. 가장 적합한 조치는?",
    "options": [
      "해당 리전에만 리소스 배치 + SCP로 타 리전 차단",
      "글로벌 테이블로 전 리전 복제",
      "CloudFront 전 세계 캐싱",
      "교차 리전 복제"
    ],
    "answer": 0,
    "explain": "데이터 레지던시 요건은 지정 리전에만 리소스를 두고 SCP로 다른 리전 사용을 차단해 강제한다. 전 리전 복제는 요건 위반이다."
  },
  {
    "q": "배포 중 새 버전에 문제가 생기면 즉시 이전 버전으로 되돌릴 수 있게 하려 한다. 가장 적합한 배포 전략은?",
    "options": [
      "단일 인스턴스 재시작",
      "블루/그린 배포",
      "인플레이스 전체 교체",
      "수동 단건 교체"
    ],
    "answer": 1,
    "explain": "블루/그린은 새 환경(그린)으로 전환하고 문제 시 블루로 즉시 롤백할 수 있어 위험이 낮다."
  },
  {
    "q": "민감 데이터 분석 파이프라인이 사용하는 KMS 키를 특정 역할만 쓰도록 세밀하게 제한하려 한다. 가장 적합한 것은?",
    "options": [
      "모든 역할에 Decrypt 허용",
      "키 삭제",
      "KMS 키 정책 + IAM/grant로 사용 제한",
      "키를 공개"
    ],
    "answer": 2,
    "explain": "KMS 키 정책과 grant로 어떤 주체가 어떤 작업(Encrypt/Decrypt 등)을 할 수 있는지 세밀하게 제어한다."
  },
  {
    "q": "애플리케이션이 급증 트래픽에 빠르게 확장돼야 하는데 인스턴스 부팅이 느리다. 확장 지연을 줄이려면?",
    "options": [
      "부팅 시 전체 설치 스크립트",
      "더 작은 인스턴스",
      "단일 AZ",
      "사전 구성된 AMI(골든 이미지) 사용"
    ],
    "answer": 3,
    "explain": "필요 소프트웨어를 미리 구운 골든 AMI를 쓰면 부팅 시 설치 시간이 줄어 확장이 빨라진다."
  },
  {
    "q": "CloudWatch 표준 지표로는 부족해 애플리케이션 내부 상태(예: 큐 적체 수)를 모니터링하려 한다. 가장 적합한 것은?",
    "options": [
      "커스텀 지표(custom metrics) 게시",
      "CloudTrail",
      "Config",
      "GuardDuty"
    ],
    "answer": 0,
    "explain": "애플리케이션이 CloudWatch에 커스텀 지표를 게시하면 내부 상태를 기준으로 경보·오토스케일링을 구성할 수 있다."
  },
  {
    "q": "오래된 EBS 스냅샷과 미연결 볼륨이 쌓여 비용이 샌다. 정기적으로 찾아 정리하려면?",
    "options": [
      "S3로 이동",
      "Trusted Advisor/비용 점검 + DLM 보존 정책",
      "모든 스냅샷 영구 보관",
      "볼륨 크기 확대"
    ],
    "answer": 1,
    "explain": "Trusted Advisor로 미사용 리소스를 찾고 DLM 보존 정책으로 오래된 스냅샷을 자동 정리해 낭비를 줄인다."
  },
  {
    "q": "읽기 지연을 더 낮추려 CloudFront를 붙였는데 동적 API 응답이 사용자마다 달라 캐싱이 안 된다. 그래도 얻는 주된 이점은?",
    "options": [
      "DB 부하 감소",
      "완전한 응답 캐싱",
      "엣지~오리진 AWS 백본 경로 최적화로 지연 감소",
      "오리진 CPU 감소"
    ],
    "answer": 2,
    "explain": "캐시 불가 동적 응답이라도 CloudFront는 엣지와 오리진 사이를 AWS 백본으로 최적화해 왕복 지연을 줄인다."
  },
  {
    "q": "애플리케이션 비밀을 교체할 때 다운타임 없이 기존·신규 자격증명을 함께 유효하게 운영하려 한다. 가장 적합한 것은?",
    "options": [
      "즉시 하드 교체",
      "수동 파일 교체",
      "키 삭제 후 재생성",
      "Secrets Manager 교체 전략(다단계 회전)"
    ],
    "answer": 3,
    "explain": "Secrets Manager의 다단계 회전(create/set/test/finish)은 교체 중 기존·신규가 함께 유효하도록 해 무중단 교체를 지원한다."
  },
  {
    "q": "프로덕션 변경을 코드로 버전 관리하고 반복 가능하게 인프라를 프로비저닝하려 한다. 가장 적합한 것은?",
    "options": [
      "AWS CloudFormation(IaC)",
      "콘솔 수동 클릭",
      "CLI 일회성 명령",
      "문서로만 관리"
    ],
    "answer": 0,
    "explain": "CloudFormation은 인프라를 코드(템플릿)로 선언해 반복·버전 관리·롤백이 가능한 프로비저닝을 제공한다."
  },
  {
    "q": "애플리케이션이 분당 수십만 건의 로그를 거의 실시간으로 S3·OpenSearch로 전달해야 한다. 가장 적합한 것은?",
    "options": [
      "Direct Connect",
      "Kinesis Data Firehose",
      "SQS",
      "Step Functions"
    ],
    "answer": 1,
    "explain": "Firehose는 스트리밍 데이터를 S3·Redshift·OpenSearch로 버퍼링·변환해 거의 실시간으로 적재하는 완전관리형 서비스다."
  },
  {
    "q": "전역 사용자 대상 리더보드가 매우 높은 쓰기·읽기 처리량과 일관된 저지연을 요구한다. 가장 적합한 것은?",
    "options": [
      "S3",
      "EFS",
      "DynamoDB(+필요 시 DAX)",
      "단일 RDS 인스턴스"
    ],
    "answer": 2,
    "explain": "DynamoDB는 거의 무제한 확장과 일관된 한 자릿수 밀리초 지연을 제공하며, 읽기 가속이 필요하면 DAX를 더한다."
  },
  {
    "q": "조직이 여러 계정의 예약 인스턴스·Savings Plans 활용률이 낮아 낭비가 의심된다. 가장 먼저 할 일은?",
    "options": [
      "모든 RI 해지",
      "계정 통합",
      "전부 Spot 전환",
      "Cost Explorer로 RI/SP 활용·커버리지 분석"
    ],
    "answer": 3,
    "explain": "Cost Explorer의 RI/SP 활용률·커버리지 리포트로 낭비·부족 구간을 분석한 뒤 구매·조정을 결정한다."
  }
];

export default practiceExam;
