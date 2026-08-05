import { defineConfig, devices } from '@playwright/test';
import base from './playwright.config';

const MOCK_PORT = Number(process.env.MOCK_PORT ?? 3210);
const MOCK_URL = `http://localhost:${MOCK_PORT}`;

/**
 * Runs the exact same specs against a local mock of the application under test
 * (`tools/mock-demoblaze`) instead of the live public demo site.
 *
 * Why this exists: the live target is a third-party demo nobody here controls, so a red
 * run there is ambiguous — did the framework break, or did the site change/go down? This
 * config removes that ambiguity. It is fast, hermetic, and deterministic, so it is the
 * blocking signal in CI, while the live-site run is treated as informational.
 *
 * It validates framework *mechanics* — dialog handling, page-object wiring, waits, cart
 * isolation, assertion strength. It deliberately does NOT prove the live site's selectors
 * are unchanged; only the live run can do that.
 */
export default defineConfig({
  ...base,
  // The mock is deterministic, so a retry here would only mask a real bug.
  retries: 0,
  use: {
    ...base.use,
    baseURL: MOCK_URL,
  },
  webServer: {
    command: `node tools/mock-demoblaze/server.js`,
    url: MOCK_URL,
    env: { PORT: String(MOCK_PORT) },
    reuseExistingServer: !process.env.CI,
    timeout: 30_000,
  },
  projects: [
    {
      name: 'chromium',
      testIgnore: '**/api/**',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
});
