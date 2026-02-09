# Infra Lab: Traffic -> Load -> Resource -> Scaling

트래픽 변화에 따른 서버 부하를 관측하고, 리소스(CPU/Memory) 기준으로 스케일링을 직접 구현/검증하는 학습 프로젝트.

## 학습 원칙

- **가설 → 실험 → 결과 → 해석** 사이클을 반복한다
- 각 Phase를 충분히 체감한 후 다음으로 넘어간다 (실험 리포트 1개 이상 작성이 게이트)
- 로컬에서 최대한 익힌 후 클라우드로 올라간다 (비용/셋업 최소화)

## 학습 로드맵

```
Phase 1 (Local)       Phase 2 (Docker)      Phase 3 (K8s)        Phase 4 (AWS)
┌──────────────┐    ┌──────────────┐    ┌──────────────┐    ┌──────────────┐
│ App 동작 이해  │ → │ 리소스 격리   │ → │ 오케스트레이션 │ → │ 클라우드 배포  │
│ 부하 측정     │    │ 제한 비교     │    │ HPA 스케일링  │    │ ALB + EKS    │
│ 병목 분류     │    │ OOM Kill     │    │ request/limit │    │ 비용 분석     │
└──────────────┘    └──────────────┘    └──────────────┘    └──────────────┘
  비용: 0원            비용: 0원           비용: 0원            비용: ~$5/일
```

### Phase 1: App + 부하 기초 (Local)
- Spring Boot 데모 앱의 Tomcat 스레드풀 모델 이해
- k6로 baseline 부하 측정 (IO bound / CPU bound / Memory pressure)
- 병목 유형별 원인 분석
- **가이드**: [`docs/phases/phase1-local-baseline.md`](docs/phases/phase1-local-baseline.md)
- **산출물**: [`docs/experiments/001-baseline.md`](docs/experiments/001-baseline.md)

### Phase 2: Docker 리소스 격리
- `--cpus`, `--memory` 옵션으로 리소스 제한
- 제한 없음 vs 제한 있음 성능 비교
- OOM Kill 발생 관측 및 원인 분석
- JVM 힙과 컨테이너 메모리 제한의 관계
- **가이드**: [`docs/phases/phase2-docker-resource.md`](docs/phases/phase2-docker-resource.md)
- **산출물**: [`docs/experiments/002-docker-resource.md`](docs/experiments/002-docker-resource.md)

### Phase 3: Kubernetes + HPA (minikube)
- Pod / Deployment / Service 기초
- Resource request/limit 설정과 스케줄링
- HPA로 자동 스케일 아웃/인 관측
- **가이드**: [`docs/phases/phase3-k8s-hpa.md`](docs/phases/phase3-k8s-hpa.md)
- **산출물**: [`docs/experiments/003-hpa.md`](docs/experiments/003-hpa.md)

### Phase 4: AWS 배포 (EKS)
- EKS 클러스터 + ALB Ingress
- CloudWatch 모니터링
- 비용 구조 분석
- **가이드**: [`docs/phases/phase4-aws-eks.md`](docs/phases/phase4-aws-eks.md)
- **산출물**: `docs/experiments/004-eks.md`

## Quick Start (Phase 1)

```bash
# 1. 앱 실행
cd demo-app
./gradlew bootRun

# 2. 동작 확인
curl http://localhost:8080/health
curl http://localhost:8080/status

# 3. 부하 테스트
cd ../load-test
k6 run baseline.js
```

## 프로젝트 구조

```
toy-infra-lab/
├── docs/
│   ├── phases/              # Phase별 학습 가이드
│   │   ├── phase1-local-baseline.md
│   │   ├── phase2-docker-resource.md
│   │   ├── phase3-k8s-hpa.md
│   │   └── phase4-aws-eks.md
│   ├── architecture/        # 아키텍처 문서
│   │   └── overview.md
│   ├── experiments/          # 실험 리포트
│   │   ├── 001-baseline.md
│   │   ├── 002-docker-resource.md
│   │   └── 003-hpa.md
│   └── runbooks/             # 환경별 실행 가이드
│       ├── local.md
│       ├── docker.md
│       └── k8s.md
├── demo-app/                 # Spring Boot 데모 앱
│   ├── build.gradle
│   └── src/main/java/com/example/infralab/
│       ├── InfraLabApplication.java
│       └── LoadController.java
├── load-test/                # k6 부하 테스트 스크립트
│   ├── baseline.js
│   ├── cpu_bound.js
│   ├── memory_pressure.js
│   └── mixed.js
├── docker/                   # Docker 관련
│   ├── Dockerfile
│   ├── docker-compose.yml
│   └── prometheus.yml
├── k8s/                      # K8s manifests
│   ├── namespace.yaml
│   ├── deployment.yaml
│   ├── service.yaml
│   └── hpa.yaml
└── README.md
```

## 데모 앱 엔드포인트

| 엔드포인트 | 병목 유형 | 파라미터 | 실제 상황 예시 |
|-----------|----------|---------|--------------|
| `GET /health` | - | - | 헬스체크 |
| `GET /work?ms=10` | IO bound | ms: sleep 시간 | DB 쿼리, 외부 API 호출 |
| `GET /cpu?ms=50` | CPU bound | ms: 연산 시간 | 이미지 처리, 암호화 |
| `GET /alloc?mb=32` | Memory | mb: 할당 크기 | 대용량 데이터 처리 |
| `GET /status` | - | - | JVM/시스템 상태 조회 |

## 핵심 관측 지표

| 지표 | 설명 | 도구 |
|------|------|------|
| p95 Latency | 95% 요청의 응답 시간 | k6 |
| RPS | 초당 처리 요청 수 | k6 |
| Error Rate | 실패 비율 | k6 |
| CPU Usage | CPU 사용률 | top / docker stats / kubectl top |
| Memory Usage | 메모리 사용량 | top / docker stats / kubectl top |
| Pod Count | (K8s) 활성 Pod 수 | kubectl get pods |

## 실험 리포트 템플릿

각 실험은 아래 구조를 따른다:

```markdown
## 가설
(예: VU 200 이상에서 p95 latency가 급격히 증가할 것이다)

## 환경
- 서버 스펙, 리소스 제한, 설정값

## 실험 방법
- k6 시나리오, 트래픽 패턴

## 결과
- 수치 표 + 스크린샷

## 해석
- 병목 원인 분석, 개선 방향
```

## Tech Stack

- **App**: Java 17, Spring Boot 3.3.2
- **Load Test**: k6
- **Container**: Docker, Docker Compose
- **Orchestration**: Kubernetes (minikube -> EKS)
- **Monitoring**: Prometheus + Grafana / CloudWatch
