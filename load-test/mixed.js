import http from 'k6/http';
import { check, sleep } from 'k6';

/**
 * Mixed 워크로드 테스트: 실제 트래픽 패턴 시뮬레이션
 *
 * 목적: 여러 유형의 요청이 섞였을 때 리소스 경합 관측
 * 비율: health 20%, work 50%, cpu 20%, alloc 10%
 */
export const options = {
  stages: [
    { duration: '30s', target: 50 },
    { duration: '60s', target: 200 },
    { duration: '30s', target: 300 },
    { duration: '30s', target: 0 },
  ],
  thresholds: {
    http_req_failed: ['rate<0.05'],
  },
};

const BASE_URL = __ENV.BASE_URL || 'http://localhost:8080';

export default function () {
  const rand = Math.random();

  let res;
  if (rand < 0.2) {
    res = http.get(`${BASE_URL}/health`);
  } else if (rand < 0.7) {
    res = http.get(`${BASE_URL}/work?ms=10`);
  } else if (rand < 0.9) {
    res = http.get(`${BASE_URL}/cpu?ms=30`);
  } else {
    res = http.get(`${BASE_URL}/alloc?mb=16`);
  }

  check(res, {
    'status is 200': (r) => r.status === 200,
  });

  sleep(0.1);
}
