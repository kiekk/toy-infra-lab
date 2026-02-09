# Local 환경 실행 가이드

## 사전 준비

- Java 17+
- k6 (`brew install k6`)

## 앱 실행

```bash
cd demo-app
./gradlew bootRun
```

확인:
```bash
curl http://localhost:8080/health
```

## 부하 테스트

```bash
cd load-test
k6 run baseline.js
k6 run cpu_bound.js
k6 run memory_pressure.js
```

## 시스템 모니터링 (테스트 중 별도 터미널)

```bash
# CPU / Memory 실시간
top -pid $(pgrep -f demo-app)

# 또는 htop
htop
```
