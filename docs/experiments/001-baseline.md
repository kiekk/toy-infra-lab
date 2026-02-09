# 001: Baseline 측정

> Phase 1 실험 - 리소스 제한 없는 Local 환경에서 기준선 측정

## 가설

1. `/work?ms=10` (IO bound): VU 200 이하에서 p95 latency ~15ms 유지, 200 이상에서 스레드풀 고갈로 급증
2. `/cpu?ms=50` (CPU bound): VU > CPU 코어 수에서 latency가 비선형 증가
3. `/alloc?mb=32` (Memory): GC pressure로 간헐적 latency spike 발생

## 환경

- OS: macOS
- Java: 17
- Spring Boot: 3.3.2 (Tomcat, max-threads=200)
- 리소스 제한: 없음

## 실험 방법

### Test 1: IO bound baseline
```bash
k6 run load-test/baseline.js
```
- VU 패턴: 0 → 50 → 100 → 200 → 0 (각 30초)

### Test 2: CPU bound
```bash
k6 run load-test/cpu_bound.js
```
- VU 패턴: 0 → 100 → 500 → 0

### Test 3: Memory pressure
```bash
k6 run load-test/memory_pressure.js
```
- VU 패턴: 0 → 50 → 100 → 0

## 결과

> 아래 표를 실제 실험 결과로 채운다.

### Test 1: IO bound (/work?ms=10)

| 구간 | VU | p50 latency | p95 latency | RPS | Error Rate |
|------|-----|-------------|-------------|-----|------------|
| 0-30s | 0→50 | ms | ms | | % |
| 30-60s | 50→100 | ms | ms | | % |
| 60-90s | 100→200 | ms | ms | | % |

### Test 2: CPU bound (/cpu?ms=50)

| 구간 | VU | p50 latency | p95 latency | RPS | Error Rate |
|------|-----|-------------|-------------|-----|------------|
| 0-30s | 0→100 | ms | ms | | % |
| 30-90s | 100→500 | ms | ms | | % |

### Test 3: Memory pressure (/alloc?mb=32)

| 구간 | VU | p50 latency | p95 latency | RPS | Error Rate |
|------|-----|-------------|-------------|-----|------------|
| 0-30s | 0→50 | ms | ms | | % |
| 30-90s | 50→100 | ms | ms | | % |

## 해석

> 실험 후 아래 질문에 답한다:

1. IO bound에서 latency가 급증한 VU 수는? 그 이유는?
2. CPU bound에서 요청한 50ms보다 실제 latency가 높았는가? 왜?
3. Memory 테스트에서 latency spike가 관측되었는가? GC 로그와 일치하는가?
4. 각 테스트에서 `/status` 엔드포인트의 active_threads, system_load_average 값은?
