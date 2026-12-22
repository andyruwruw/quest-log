import { defineConfig } from '@playwright/test';

import { TARGET_VIEWPORT } from './src/config';

const PORT = 4173;

export default defineConfig({
  testDir: './test/e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  updateSnapshots: 'missing',
  expect: {
    toHaveScreenshot: {
      animations: 'disabled',
      maxDiffPixels: 200,
    },
  },
  use: {
    baseURL: `http://127.0.0.1:${PORT}`,
    viewport: {
      width: TARGET_VIEWPORT.width,
      height: TARGET_VIEWPORT.height,
    },
    deviceScaleFactor: TARGET_VIEWPORT.deviceScaleFactor,
    hasTouch: true,
    timezoneId: 'UTC',
    locale: 'en-US',
    reducedMotion: 'reduce',
  },
  projects: [
    {
      name: 'strip',
    },
  ],
  webServer: {
    command: 'npm run build && npm run preview',
    url: `http://127.0.0.1:${PORT}`,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
