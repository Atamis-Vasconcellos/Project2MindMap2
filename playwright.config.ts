import { defineConfig, devices } from '@playwright/test';

/**
 * Playwright E2E configuration for Project2MindMap2.
 *
 * Assumes the dev server is already running on http://localhost:3000
 * (started separately via `bun run dev`). Tests are serial because they
 * share the same browser context / IndexedDB.
 */
export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: 1,
  reporter: process.env.CI ? 'line' : 'list',
  timeout: 30_000,
  expect: { timeout: 5_000 },
  use: {
    baseURL: 'http://localhost:3000',
    trace: 'on-first-retry',
    viewport: { width: 1280, height: 800 },
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
  // We do NOT auto-start the dev server here — the dev server is managed
  // externally (bun run dev). This avoids port conflicts and lets us reuse
  // a warm server across test runs.
  // To start fresh for a test run: `bun run dev &; bun run test:e2e`
});
