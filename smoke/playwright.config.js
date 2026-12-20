import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: '.',
  timeout: 30000,
  retries: 0,
  workers: 1,
  use: {
    baseURL: 'http://127.0.0.1:4173',
  },
  webServer: {
    command: 'node smoke/serve.mjs',
    cwd: '..',
    port: 4173,
    reuseExistingServer: false,
  },
  reporter: [['list']],
});
