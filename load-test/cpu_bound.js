import http from 'k6/http';
import { check, sleep } from 'k6';

/**
 * CPU Bound 테스트: /cpu (CPU 연산 루프)
 *
 * 목적: CPU 경합 상황에서의 성능 저하 관측
 * 관측 포인트:
 *   - CPU 코어 수 이상 VU에서 latency 비선형 증가
 *   - system load average 변화
 *   - 실제 처리 시간 vs 요청한 ms 차이
 */
export const options = {
  stages: [
    { duration: '30s', target: 100 },
    { duration: '60s', target: 500 },
    { duration: '30s', target: 0 },
  ],
  thresholds: {
    http_req_duration: ['p(95)<2000'],
    http_req_failed: ['rate<0.05'],
  },
};

const BASE_URL = __ENV.BASE_URL || 'http://localhost:8080';

export default function () {
  const res = http.get(`${BASE_URL}/cpu?ms=50`);

  check(res, {
    'status is 200': (r) => r.status === 200,
    'latency < 1000ms': (r) => r.timings.duration < 1000,
  });

  sleep(0.1);
}
