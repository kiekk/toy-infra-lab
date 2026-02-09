# Phase 2: Docker 리소스 격리

## 목표
- 컨테이너 환경에서 리소스 제한이 애플리케이션에 미치는 영향을 이해
- 리소스 제한 없음 vs 있음 비교 실험
- OOM Kill을 직접 발생시키고 원인을 분석
- JVM 힙과 컨테이너 메모리 제한의 관계를 이해

## 사전 지식

### 컨테이너 리소스 격리 원리

Docker는 Linux cgroups를 사용해 리소스를 격리한다:

| 리소스 | Docker 옵션 | 제한 방식 |
|--------|------------|----------|
| CPU | `--cpus="0.5"` | CPU 시간 비율 제한 (50%) |
| Memory | `--memory="512m"` | 초과 시 OOM Kill |
| CPU shares | `--cpu-shares=512` | 상대적 가중치 (경합 시에만 적용) |

### JVM과 컨테이너 메모리

```
컨테이너 메모리 512MB
├── JVM Heap (Xmx로 제한)        ~256-384MB
├── JVM Metaspace                ~50MB
├── JVM Thread Stack (1MB x N)   ~200MB (스레드 200개 기준)
├── Native Memory                ~가변
└── OS overhead                  ~수십MB

→ Xmx를 컨테이너 메모리의 50~75%로 설정하는 것이 안전
```

## 실습 단계

### Step 1: Docker 이미지 빌드

```bash
cd docker
docker compose build
```

### Step 2: 리소스 제한 없는 앱 vs 제한된 앱 동시 실행

```bash
docker compose up app-no-limit app-limited
```

- `app-no-limit`: http://localhost:8080 (제한 없음)
- `app-limited`: http://localhost:8081 (CPU 0.5, Memory 512MB)

### Step 3: 동일 부하로 비교 실험

터미널 1 (제한 없음):
```bash
k6 run -e BASE_URL=http://localhost:8080 load-test/cpu_bound.js
```

터미널 2 (제한 있음):
```bash
k6 run -e BASE_URL=http://localhost:8081 load-test/cpu_bound.js
```

**관측 포인트**:
- 동일 VU에서 latency 차이
- CPU 제한 컨테이너의 throttling 확인:
  ```bash
  docker stats
  ```

### Step 4: OOM Kill 실험

의도적으로 메모리 제한을 초과시킨다:

```bash
# 메모리 256MB로 제한한 컨테이너 실행
docker run --memory="256m" --name oom-test -p 8082:8080 infra-lab-demo:latest

# 큰 메모리 할당 요청
curl "http://localhost:8082/alloc?mb=200"
```

**관측 포인트**:
- 컨테이너가 종료되는가?
- `docker inspect oom-test --format='{{.State.OOMKilled}}'`로 확인
- `docker logs oom-test`에서 마지막 로그 확인

### Step 5: 컨테이너 리소스 모니터링

```bash
# 실시간 리소스 사용량
docker stats

# 특정 컨테이너의 CPU throttling 확인
docker exec app-limited cat /sys/fs/cgroup/cpu.stat
```

### Step 6: (선택) Prometheus + Grafana

모니터링 스택을 함께 띄운다:
```bash
docker compose --profile monitoring up
```

- Prometheus: http://localhost:9090
- Grafana: http://localhost:3000 (admin/admin)

Grafana에서 Prometheus 데이터소스를 추가하고 JVM 메트릭을 시각화한다.

## 핵심 실험: 리소스 설정값의 근거

"왜 CPU 0.5? 왜 Memory 512MB?"에 답할 수 있어야 한다.

```
1. 제한 없이 baseline 측정 (Phase 1 결과 활용)
2. 피크 시 CPU 사용률 확인 → 여기에 20% 여유를 더한 값이 limit
3. 피크 시 메모리 사용량 확인 → Xmx + overhead 를 감안한 값이 limit
4. request는 평시 사용량 기준, limit은 피크 기준
```

## Phase 2 완료 체크리스트

- [ ] 리소스 제한 있음/없음의 성능 차이를 수치로 설명할 수 있다
- [ ] OOM Kill이 발생하는 조건과 원인을 설명할 수 있다
- [ ] JVM 힙과 컨테이너 메모리 제한의 관계를 설명할 수 있다
- [ ] "CPU 0.5, Memory 512MB"의 근거를 대답할 수 있다
- [ ] 실험 리포트 1개 이상 작성 완료
