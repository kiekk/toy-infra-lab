# Docker 환경 실행 가이드

## 사전 준비
- Docker Desktop 설치
- k6 (`brew install k6`)

## 이미지 빌드

```bash
cd docker
docker compose build
```

## 앱 실행

### 기본 (제한 없음 + 제한 있음)

```bash
docker compose up app-no-limit app-limited
```

| 서비스 | URL | 리소스 |
|--------|-----|--------|
| app-no-limit | http://localhost:8080 | 제한 없음 |
| app-limited | http://localhost:8081 | CPU 0.5, Memory 512MB |

### 모니터링 스택 포함

```bash
docker compose --profile monitoring up
```

| 서비스 | URL |
|--------|-----|
| Prometheus | http://localhost:9090 |
| Grafana | http://localhost:3000 |

Grafana 기본 계정: admin / admin

## 부하 테스트

```bash
# 제한 없는 앱에 부하
k6 run -e BASE_URL=http://localhost:8080 load-test/cpu_bound.js

# 제한된 앱에 부하
k6 run -e BASE_URL=http://localhost:8081 load-test/cpu_bound.js
```

## 리소스 모니터링

```bash
# 실시간 컨테이너 리소스 사용량
docker stats

# 특정 컨테이너 상세
docker inspect <container-name>
```

## OOM Kill 실험

```bash
# 메모리 256MB 제한 컨테이너
docker run --memory="256m" --name oom-test -p 8082:8080 infra-lab-demo:latest

# 큰 메모리 할당
curl "http://localhost:8082/alloc?mb=200"

# OOM 확인
docker inspect oom-test --format='{{.State.OOMKilled}}'
```

## 정리

```bash
docker compose down
docker rm oom-test
```
