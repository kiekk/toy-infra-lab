import http from 'k6/http';
import { check, sleep } from 'k6';

/**
 * Memory Pressure 테스트: /alloc (메모리 할당)
 *
 * 목적: GC pressure → latency spike / OOM 관측
 * 관측 포인트:
 *   - GC pause로 인한 latency spike
 *   - heap 사용량 변화 (/status 엔드포인트로 확인)
 *   - Docker 환경에서 OOM Kill 발생 시점
 */
export const options = {
  stages: [
    { duration: '30s', target: 50 },
    { duration: '60s', target: 100 },
    { duration: '30s', target: 0 },
  ],
  thresholds: {
    http_req_duration: ['p(95)<3000'],
    http_req_failed: ['rate<0.10'],
  },
};

const BASE_URL = __ENV.BASE_URL || 'http://localhost:8080';

export default function () {
  const res = http.get(`${BASE_URL}/alloc?mb=32`);

  check(res, {
    'status is 200': (r) => r.status === 200,
  });

  sleep(0.5);
}
