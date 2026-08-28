import http from 'k6/http';
import { check, sleep } from 'k6';

// Test configuration
export const options = {
  scenarios: {
    // Load testing
    constant_load: {
      executor: 'constant-vus',
      vus: 10,
      duration: '30s',
    },

    // Spike testing
    spike_test: {
      executor: 'ramping-vus',
      startVUs: 0,
      stages: [
        { duration: '10s', target: 100 }, // Ramp up to 100 users
        { duration: '30s', target: 100 }, // Stay at 100 users
        { duration: '10s', target: 0 },   // Ramp down
      ],
    },

    // Stress testing
    stress_test: {
      executor: 'ramping-vus',
      startVUs: 0,
      stages: [
        { duration: '2m', target: 100 },
        { duration: '5m', target: 100 },
        { duration: '2m', target: 200 },
        { duration: '5m', target: 200 },
        { duration: '2m', target: 300 },
        { duration: '5m', target: 300 },
        { duration: '10m', target: 0 },
      ],
    },
  },

  // Performance thresholds
  thresholds: {
    http_req_duration: ['p(95)<500'], // 95% of requests should be under 500ms
    http_req_failed: ['rate<0.1'],    // Less than 10% of requests should fail
    http_req_duration: ['avg<200'],   // Average should be under 200ms
  },
};

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3001';

// Test data
const testUserId = 'perf-test-user-' + Math.random().toString(36).substr(2, 9);
const testSessionToken = 'perf-test-session-' + Math.random().toString(36).substr(2, 16);

export default function() {
  // Test health endpoint
  const healthResponse = http.get(`${BASE_URL}/health`);
  check(healthResponse, {
    'health check successful': (r) => r.status === 200,
    'health response time < 100ms': (r) => r.timings.duration < 100,
  });

  // Test API status
  const statusResponse = http.get(`${BASE_URL}/api/status`);
  check(statusResponse, {
    'API status successful': (r) => r.status === 200,
    'API status response time < 200ms': (r) => r.timings.duration < 200,
  });

  // Test user creation (if needed)
  const createUserResponse = http.post(`${BASE_URL}/api/auth/create-user`, JSON.stringify({
    email: `perf-test-${Math.random()}@example.com`,
    plan: 'free'
  }), {
    headers: { 'Content-Type': 'application/json' },
  });

  check(createUserResponse, {
    'user creation successful': (r) => r.status === 200,
    'user creation response time < 300ms': (r) => r.timings.duration < 300,
  });

  // Test cache statistics
  const cacheStatsResponse = http.get(`${BASE_URL}/api/cache/stats`);
  check(cacheStatsResponse, {
    'cache stats successful': (r) => r.status === 200,
    'cache stats response time < 150ms': (r) => r.timings.duration < 150,
  });

  // Test background templates
  const templatesResponse = http.get(`${BASE_URL}/api/backgrounds/templates`);
  check(templatesResponse, {
    'templates load successful': (r) => r.status === 200,
    'templates response time < 200ms': (r) => r.timings.duration < 200,
    'templates contain expected data': (r) => {
      const data = r.json();
      return data.success && Array.isArray(data.templates) && data.templates.length > 0;
    },
  });

  // Test memory stats
  const memoryStatsResponse = http.get(`${BASE_URL}/api/memory/stats`);
  check(memoryStatsResponse, {
    'memory stats successful': (r) => r.status === 200,
    'memory stats response time < 150ms': (r) => r.timings.duration < 150,
  });

  // Test batch stats
  const batchStatsResponse = http.get(`${BASE_URL}/api/batch/stats`);
  check(batchStatsResponse, {
    'batch stats successful': (r) => r.status === 200,
    'batch stats response time < 150ms': (r) => r.timings.duration < 150,
  });

  // Random delay between requests
  sleep(Math.random() * 2 + 0.5);
}

// Setup function - runs before the test
export function setup() {
  console.log('🚀 Starting FashAI Performance Test');
  console.log(`📊 Base URL: ${BASE_URL}`);
  console.log(`👥 Test User ID: ${testUserId}`);
  console.log(`🔑 Test Session Token: ${testSessionToken}`);
}

// Teardown function - runs after the test
export function teardown(data) {
  console.log('✅ Performance Test Completed');
  console.log(`📈 Total VUs: ${__ENV.VUS || 'default'}`);
  console.log(`⏱️ Duration: ${__ENV.DURATION || 'default'}`);
}
