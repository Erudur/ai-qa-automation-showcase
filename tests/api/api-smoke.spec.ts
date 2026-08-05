import { test, expect } from '@playwright/test';

/**
 * Lightweight API-level checks against the same backend the UI talks to
 * (api.demoblaze.com). These run without a browser (see the "api" project in
 * playwright.config.ts), so they're the fastest signal available — if the backend
 * itself is down, a red UI suite tells you nothing you didn't already know.
 *
 * Only read-only endpoints are covered on purpose. This is a shared public backend, so
 * write operations (signup/login/order) are exercised through the real UI instead, where
 * each test creates its own isolated data.
 */
test.describe('Backend API checks @api @smoke', () => {
  test('the catalog endpoint returns a usable list of products', async ({ request }) => {
    const response = await request.get('/entries');

    expect(response.ok()).toBeTruthy();

    const body = await response.json();
    expect(Array.isArray(body.Items)).toBe(true);
    expect(body.Items.length).toBeGreaterThan(0);

    // Shape check on every item, not just the first: a single well-formed record can hide
    // nulls further down the list, and the UI renders all of them.
    for (const item of body.Items) {
      expect(item, `malformed catalog entry: ${JSON.stringify(item)}`).toMatchObject({
        id: expect.anything(),
        title: expect.any(String),
      });
      expect(String(item.title).trim()).not.toBe('');
      expect(Number(item.price)).toBeGreaterThan(0);
    }
  });

  test('every catalog product exposes a distinct id', async ({ request }) => {
    const response = await request.get('/entries');
    expect(response.ok()).toBeTruthy();

    const { Items } = await response.json();
    const ids = Items.map((item: { id: unknown }) => String(item.id));
    const duplicates = ids.filter((id: string, index: number) => ids.indexOf(id) !== index);

    // Duplicate ids would make product detail pages collide — a real defect that a
    // "status code 200" smoke check would happily miss.
    expect(duplicates, `duplicate product ids: ${[...new Set(duplicates)].join(', ')}`).toEqual([]);
  });
});
