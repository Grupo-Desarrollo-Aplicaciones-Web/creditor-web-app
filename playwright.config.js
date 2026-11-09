import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: './tests/e2e',
  use: { baseURL: 'http://127.0.0.1:5194', channel: 'msedge', headless: true },
  webServer: { command: 'node node_modules/vite/bin/vite.js --host 127.0.0.1 --port 5194 --strictPort', url: 'http://127.0.0.1:5194', env: { VITE_API_BASE_URL: "" }, reuseExistingServer: false, timeout: 30000 },
});
