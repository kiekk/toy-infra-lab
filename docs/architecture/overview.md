# 아키텍처 개요

## Phase별 아키텍처 변화

### Phase 1: Local

```
k6 (부하) → Spring Boot (localhost:8080)
                  └── Tomcat 스레드풀 (max 200)
```

병목 포인트: 스레드풀 고갈, CPU 경합

### Phase 2: Docker

```
k6 (부하) → Docker Container (port mapping)
                  └── Spring Boot
                        └── cgroups로 CPU/Memory 격리
```

병목 포인트: CPU throttle, OOM Kill

### Phase 3: Kubernetes (minikube)

```
k6 (부하) → NodePort Service → Pod 1
                              → Pod 2  ← HPA 자동 조절
                              → Pod N
```

병목 포인트: Pod scheduling 지연, cold start, resource 부족

### Phase 4: AWS EKS

```
Client → Route53 → ALB ──→ EKS Service → Pod 1
                                        → Pod 2  ← HPA
                                        → Pod N
                       CloudWatch ← metrics-server
```

병목 포인트: 네트워크 latency, ALB warming, 노드 스케일링 지연

## 각 Phase에서 추가되는 복잡성

| Phase | 새로운 요소 | 새로운 병목 |
|-------|-----------|-----------|
| 1 | 앱 자체 | 스레드, CPU, Memory |
| 2 | 컨테이너 격리 | cgroups 제한, OOM |
| 3 | 오케스트레이션 | 스케줄링, 네트워크, HPA 지연 |
| 4 | 클라우드 | 네트워크 hop, 비용, 리전 |

## 데모 앱 엔드포인트 설계 의도

| 엔드포인트 | 시뮬레이션 | 실제 상황 예시 |
|-----------|-----------|--------------|
| `/health` | - | 헬스체크 |
| `/work?ms=10` | IO bound (DB 쿼리, API 호출) | 외부 API 응답 대기 |
| `/cpu?ms=50` | CPU bound (연산 집약) | 이미지 처리, 암호화 |
| `/alloc?mb=32` | Memory pressure | 대용량 데이터 처리, 캐시 |
| `/status` | 시스템 상태 조회 | 디버깅, 모니터링 |
