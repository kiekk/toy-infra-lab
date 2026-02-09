# Phase 1: App + 부하 기초 (Local)

## 목표
- Spring Boot 앱의 동작 원리 이해 (Tomcat 스레드풀 모델)
- k6로 부하를 주고 baseline 수치를 측정
- CPU bound / IO bound / Memory pressure 차이를 **직접 체감**

## 사전 지식

### 반드시 이해하고 넘어가야 할 개념

| 개념 | 왜 필요한가 | 확인 방법 |
|------|------------|----------|
| Process vs Thread | 서버가 요청을 어떻게 동시 처리하는지 이해 | `ps -eLf | grep java` |
| CPU bound vs IO bound | 병목 유형에 따라 해결 방법이 다름 | `/cpu` vs `/work` 응답 차이 관찰 |
| Context Switching | 스레드가 많을수록 느려지는 이유 | VU > 코어 수일 때 latency 변화 |
| Tomcat 스레드풀 | max-threads=200 넘으면 요청이 큐잉됨 | VU 200 이상에서 latency 급증 확인 |

### IO bound vs CPU bound 차이 (핵심)

```
IO bound (/work):
  - Thread.sleep() → 스레드가 CPU를 놓고 대기
  - 동시에 200개 요청 가능 (스레드풀 크기만큼)
  - CPU 사용률은 낮지만 스레드 고갈이 병목

CPU bound (/cpu):
  - Math.sqrt() 루프 → 스레드가 CPU를 계속 점유
  - 코어 수 이상 동시 실행 시 context switching 발생
  - CPU 사용률 100% 근접이 병목
```

## 실습 단계

### Step 1: 앱 실행 및 동작 확인

```bash
cd demo-app
./gradlew bootRun
```

각 엔드포인트 동작 확인:
```bash
# 헬스체크
curl http://localhost:8080/health

# IO bound (10ms sleep)
curl http://localhost:8080/work?ms=10

# CPU bound (50ms 연산)
curl http://localhost:8080/cpu?ms=50

# Memory 할당 (32MB)
curl http://localhost:8080/alloc?mb=32

# 서버 상태 확인
curl http://localhost:8080/status
```

### Step 2: Baseline 부하 테스트

```bash
cd load-test
k6 run baseline.js
```

**관측 포인트**:
- p95 latency가 sleep 시간(10ms)에 가까운가?
- VU 50 → 100 → 200 구간별 latency 변화는?
- error rate가 발생하는 시점은?

### Step 3: CPU bound 부하 테스트

```bash
k6 run cpu_bound.js
```

**관측 포인트**:
- VU 100일 때 vs VU 500일 때 latency 차이
- `curl http://localhost:8080/status`로 system_load_average 확인
- load average > 코어 수 → CPU 경합 상태

### Step 4: Memory Pressure 부하 테스트

```bash
k6 run memory_pressure.js
```

**관측 포인트**:
- latency spike가 발생하는가? (GC pause 때문)
- `/status`로 heap_used_mb 변화 추적
- GC 로그 확인: `./gradlew bootRun -Dspring-boot.run.jvmArguments="-verbose:gc"`

## 실험 리포트 작성 가이드

각 테스트 후 `docs/experiments/001-baseline.md`에 기록:

```markdown
## 가설
VU 200 이상에서 /work의 p95 latency가 100ms를 초과할 것이다

## 결과
| VU | p95 latency | RPS | Error Rate |
|----|-------------|-----|------------|
| 50 | 12ms | 450 | 0% |
| 100 | 13ms | 890 | 0% |
| 200 | 85ms | 1200 | 0.1% |

## 해석
- VU 200에서 Tomcat 스레드풀(200) 근처에 도달
- 스레드 대기로 인해 latency 증가
- 스레드풀을 늘리면 해결되지만, 메모리 사용량 증가 트레이드오프
```

## Phase 1 완료 체크리스트

- [ ] 세 엔드포인트(work/cpu/alloc)의 병목 유형을 설명할 수 있다
- [ ] k6 결과에서 p95 latency, RPS, error rate를 읽을 수 있다
- [ ] "왜 VU가 늘면 latency가 올라가는가?"에 답할 수 있다
- [ ] 실험 리포트 1개 이상 작성 완료
