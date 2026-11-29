import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: './e2e', fullyParallel: false, workers: 1, timeout: 60000,
  use: { baseURL: 'http://127.0.0.1:4174', channel: 'chrome', viewport: { width: 1440, height: 1000 }, trace: 'retain-on-failure' },
  webServer: [
    // The synthetic Firebase build can exceed two minutes on the Windows host
    // after a cold restart; keep this above the build time without weakening
    // any test assertion or per-test timeout.
    { command: 'node scripts/serve-browser-tests.mjs', url: 'http://127.0.0.1:4174', reuseExistingServer: false, timeout: 300000 },
    { command: 'node ./node_modules/vite/bin/vite.js preview --host 127.0.0.1 --port 4175 --strictPort', url: 'http://127.0.0.1:4175', reuseExistingServer: false, timeout: 30000 },
  ],
});
