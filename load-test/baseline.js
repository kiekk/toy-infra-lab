import http from 'k6/http';
import { check, sleep } from 'k6';

/**
 * Baseline 테스트: /work (sleep 기반 IO bound)
 *
 * 목적: 리소스 제한 없는 상태에서 기준선 측정
 * 관측 포인트:
 *   - VU 증가에 따른 latency 변화
 *   - Tomcat 스레드풀(200) 근처에서의 변화
 *   - error rate 발생 시점
 */
export const options = {
  stages: [
    { duration: '30s', target: 50 },
    { duration: '30s', target: 100 },
    { duration: '30s', target: 200 },
    { duration: '30s', target: 0 },
  ],
  thresholds: {
    http_req_duration: ['p(95)<500'],
    http_req_failed: ['rate<0.01'],
  },
};

const BASE_URL = __ENV.BASE_URL || 'http://localhost:8080';

export default function () {
  const res = http.get(`${BASE_URL}/work?ms=10`);

  check(res, {
    'status is 200': (r) => r.status === 200,
    'latency < 200ms': (r) => r.timings.duration < 200,
  });

  sleep(0.1);
}
