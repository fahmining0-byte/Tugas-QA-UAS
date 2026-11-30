// k6 load test untuk RetailFlow API.
// Jalankan: k6 run performance/load-test.js
// Ganti target:  k6 run -e BASE_URL=http://localhost:3000 performance/load-test.js
import http from 'k6/http';
import { check, sleep } from 'k6';
import { Rate, Trend } from 'k6/metrics';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3000';

const errorRate = new Rate('business_errors');
const loginDuration = new Trend('login_duration', true);
const productsDuration = new Trend('products_duration', true);

export const options = {
  stages: [
    { duration: '15s', target: 10 }, // ramp-up
    { duration: '30s', target: 20 }, // beban stabil
    { duration: '10s', target: 0 }, // ramp-down
  ],
  thresholds: {
    http_req_failed: ['rate<0.01'], // error rate HTTP < 1%
    http_req_duration: ['p(95)<500'], // 95% request < 500 ms
    'http_req_duration{endpoint:login}': ['p(95)<500'],
    'http_req_duration{endpoint:products}': ['p(95)<300'],
    checks: ['rate>0.99'],
    business_errors: ['rate<0.01'],
  },
};

// Dijalankan sekali: daftarkan 1 user uji yang dipakai semua VU.
export function setup() {
  const email = `k6.${Date.now()}@retailflow.test`;
  const password = 'Passw0rd123';
  const res = http.post(
    `${BASE_URL}/auth/register`,
    JSON.stringify({ name: 'K6 Load User', email, password }),
    { headers: { 'Content-Type': 'application/json' } }
  );
  check(res, { 'setup: register 201': (r) => r.status === 201 });
  return { email, password };
}

export default function (data) {
  const loginRes = http.post(
    `${BASE_URL}/auth/login`,
    JSON.stringify({ email: data.email, password: data.password }),
    { headers: { 'Content-Type': 'application/json' }, tags: { endpoint: 'login' } }
  );
  const loginOk = check(loginRes, {
    'login status 200': (r) => r.status === 200,
    'login returns token': (r) => !!r.json('token'),
  });
  errorRate.add(!loginOk);
  loginDuration.add(loginRes.timings.duration);

  const productsRes = http.get(`${BASE_URL}/products`, { tags: { endpoint: 'products' } });
  const productsOk = check(productsRes, {
    'products status 200': (r) => r.status === 200,
    'products has data array': (r) => Array.isArray(r.json('data')),
  });
  errorRate.add(!productsOk);
  productsDuration.add(productsRes.timings.duration);

  sleep(1); // think time
}
