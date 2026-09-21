import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests/browser',
  timeout: 90_000,
  expect: { timeout: 15_000 },
  workers: 1,
  use: {
    baseURL: process.env.PRESSREADY_TEST_URL || 'http://127.0.0.1:5173',
    browserName: 'chromium',
    channel: process.env.PRESSREADY_BROWSER || 'msedge',
    viewport: { width: 1536, height: 1024 },
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
  },
});
