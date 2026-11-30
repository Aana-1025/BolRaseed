import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './test',
  testMatch: '**/*.spec.mjs',
  workers: 1,
  use: {
    browserName: 'chromium',
    channel: process.env.BOLRASEED_BROWSER || undefined,
    trace: 'retain-on-failure'
  }
});
