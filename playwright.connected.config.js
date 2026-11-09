import { defineConfig } from '@playwright/test';

const api = process.env.CREDITOR_E2E_API;
if (!api || !/^http:\/\/(127\.0\.0\.1|localhost):\d+\/api\/v1$/.test(api)) {
  throw new Error('Set CREDITOR_E2E_API to the local test API, for example http://127.0.0.1:5188/api/v1.');
}

export default defineConfig({
  testDir: './tests/connected',
  outputDir: './test-results/connected',
  reporter: [['list'], ['junit', { outputFile: 'artifacts/connected-e2e.xml' }]],
  use: { baseURL: 'http://127.0.0.1:5174', channel: 'msedge', headless: true },
  webServer: {
    command: 'node node_modules/vite/bin/vite.js --host 127.0.0.1 --port 5174 --strictPort',
    url: 'http://127.0.0.1:5174',
    reuseExistingServer: false,
    timeout: 30000,
    env: { VITE_API_BASE_URL: api },
  },
});
