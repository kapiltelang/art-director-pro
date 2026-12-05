import { defineConfig, devices } from '@playwright/test';

// Uses an installed Google Chrome by default (channel 'chrome'). Set CHROME_PATH to point at another Chromium,
// or run `npx playwright install chromium` and set PW_BUNDLED=1.
const launchOptions = process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {};
const channel = process.env.CHROME_PATH || process.env.PW_BUNDLED ? undefined : 'chrome';

export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 60_000,
  fullyParallel: false,
  workers: 1,
  reporter: [['list']],
  use: {
    ...devices['Pixel 7'],
    baseURL: 'http://127.0.0.1:4173',
    channel,
    launchOptions,
    trace: 'retain-on-failure',
  },
  projects: [{ name: 'pixel-7', use: { ...devices['Pixel 7'], channel, launchOptions } }],
  webServer: {
    command: 'npx vite preview --host 127.0.0.1 --port 4173 --strictPort',
    url: 'http://127.0.0.1:4173',
    reuseExistingServer: true,
    timeout: 30_000,
  },
});
