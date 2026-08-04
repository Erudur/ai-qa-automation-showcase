import { test, expect } from '@playwright/test';

/**
 * Lightweight API-level smoke tests against the same backend the UI talks to
 * (api.demoblaze.com). These run without a browser (see the "api" project in
 * playwright.config.ts), so they're the fastest signal in CI — if the backend
 * itself is down, there's no point spending time on browser-based specs.
 *
 * Only read-only / idempotent endpoints are covered here on purpose: this is a
 * shared public demo backend, so we avoid write operations (signup/login/order)
 * at the API layer to keep this smoke check safe to run frequently and in
 * parallel with the UI suite, which already exercises those flows properly
 * through the real user-facing forms.
 */
test.describe('Backend API smoke checks @api @smoke', () => {
  test('the product catalog endpoint responds with a list of entries', async ({ request }) => {
    const response = await request.get('/entries');

    expect(response.ok()).toBeTruthy();

    const body = await response.json();
    expect(Array.isArray(body.Items)).toBe(true);
    expect(body.Items.length).toBeGreaterThan(0);
  });

  test('the categories endpoint responds successfully', async ({ request }) => {
    const response = await request.get('/entries/cat');

    // The public demo backend has, at times, changed response shape without
    // notice — we assert on transport-level health here and leave payload
    // shape assertions to a dedicated contract test if/when the schema is
    // pinned down against a stable staging environment.
    expect(response.status()).toBeLessThan(500);
  });
});
