# 002: Docker 리소스 제한 비교

> Phase 2 실험 - 컨테이너 리소스 제한이 성능에 미치는 영향

## 가설

1. CPU 0.5로 제한하면 `/cpu?ms=50` 요청의 실제 처리 시간이 50ms보다 훨씬 길어질 것이다
2. Memory 512MB 제한 시 `/alloc?mb=32` 동시 호출이 OOM Kill을 유발할 수 있다
3. 동일 부하에서 제한 없는 컨테이너 대비 latency가 2배 이상 차이날 것이다

## 환경

- Docker Desktop
- app-no-limit: 제한 없음, Xmx=512m
- app-limited: CPU 0.5, Memory 512MB, Xmx=256m

## 실험 방법

### Test 1: CPU bound 비교
```bash
# 제한 없음
k6 run -e BASE_URL=http://localhost:8080 load-test/cpu_bound.js

# 제한 있음
k6 run -e BASE_URL=http://localhost:8081 load-test/cpu_bound.js
```

### Test 2: OOM Kill
```bash
docker run --memory="256m" --name oom-test -p 8082:8080 infra-lab-demo:latest
curl "http://localhost:8082/alloc?mb=200"
docker inspect oom-test --format='{{.State.OOMKilled}}'
```

## 결과

> 아래 표를 실제 실험 결과로 채운다.

### Test 1: CPU bound 비교 (/cpu?ms=50, VU 500)

| 컨테이너 | p50 latency | p95 latency | RPS | Error Rate | CPU % |
|----------|-------------|-------------|-----|------------|-------|
| no-limit | ms | ms | | % | % |
| limited (0.5) | ms | ms | | % | % |

### Test 2: OOM Kill

| 항목 | 값 |
|------|---|
| OOMKilled | true / false |
| 마지막 로그 | |
| 컨테이너 상태 | |

## 해석

> 실험 후 아래 질문에 답한다:

1. CPU 제한이 latency에 미치는 영향은 선형인가 비선형인가?
2. OOM Kill 시 애플리케이션에서 에러 로그가 남았는가?
3. JVM Xmx 설정과 컨테이너 memory limit의 관계는?
4. 프로덕션에서 이 앱에 적절한 CPU/Memory limit 값은?
