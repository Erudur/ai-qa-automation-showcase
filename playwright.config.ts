import { defineConfig, devices } from '@playwright/test';
import path from 'node:path';

/**
 * Central configuration for the AI-driven QA Automation showcase.
 *
 * Design notes:
 * - baseURL points to the public demo store used as the system under test.
 * - Traces/videos/screenshots are captured only on failure/retry to keep CI artifacts small
 *   while still giving the AI result-summarizer (see ai/summarize-results.ts) enough
 *   evidence to explain *why* a test failed.
 * - The JSON reporter output feeds the AI summarizer; the HTML reporter is what gets
 *   published by CI for humans.
 */
export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 4 : undefined,
  timeout: 30_000,
  expect: {
    timeout: 8_000,
  },
  reporter: [
    ['list'],
    ['html', { outputFolder: 'playwright-report', open: 'never' }],
    ['json', { outputFile: 'test-results/results.json' }],
    ['junit', { outputFile: 'test-results/junit.xml' }],
  ],
  use: {
    baseURL: process.env.BASE_URL ?? 'https://www.demoblaze.com',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    actionTimeout: 10_000,
    navigationTimeout: 20_000,
  },
  projects: [
    {
      name: 'chromium',
      testIgnore: '**/api/**',
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'firefox',
      testIgnore: '**/api/**',
      use: { ...devices['Desktop Firefox'] },
    },
    {
      name: 'webkit',
      testIgnore: '**/api/**',
      use: { ...devices['Desktop Safari'] },
    },
    {
      name: 'api',
      testDir: './tests/api',
      use: {
        baseURL: process.env.API_BASE_URL ?? 'https://api.demoblaze.com',
      },
    },
  ],
  outputDir: path.join('test-results', 'artifacts'),
});
