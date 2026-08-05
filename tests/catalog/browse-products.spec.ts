import { test, expect } from '../../src/fixtures/pages.fixture';
import { ProductCategory } from '../../src/pages/HomePage';

/**
 * A small sample of catalog entries per category. These are used to assert that a
 * category filter *excludes* the other categories — which is what "shows only X"
 * actually means. We assert on a known subset rather than an exact full catalog
 * listing, because the public demo catalog has gained and lost items over the years
 * and pinning the whole set would make this test fail for the wrong reason.
 */
const SAMPLES: Record<ProductCategory, string[]> = {
  Phones: ['Samsung galaxy s6', 'Nokia lumia 1520', 'Nexus 6'],
  Laptops: ['Sony vaio i5', 'MacBook air', 'Dell i7 8gb'],
  Monitors: ['Apple monitor 24', 'ASUS Full HD'],
};

const CATEGORIES = Object.keys(SAMPLES) as ProductCategory[];

test.describe('Product catalog @catalog @regression', () => {
  test('the homepage lists products by default', async ({ homePage }) => {
    await homePage.goto();

    const names = await homePage.getVisibleProductNames();
    expect(names.length).toBeGreaterThan(0);
  });

  for (const category of CATEGORIES) {
    test(`filtering by "${category}" shows only ${category.toLowerCase()}`, async ({ homePage }) => {
      await homePage.goto();
      await homePage.filterByCategory(category);

      const names = await homePage.getVisibleProductNames();
      expect(names.length).toBeGreaterThan(0);

      // At least one known item of this category is listed...
      const expectedHits = SAMPLES[category].filter((name) => names.includes(name));
      expect(expectedHits.length).toBeGreaterThan(0);

      // ...and nothing from the other categories leaked through.
      const otherCategories = CATEGORIES.filter((c) => c !== category);
      const leaked = otherCategories.flatMap((c) => SAMPLES[c]).filter((n) => names.includes(n));
      expect(leaked, `items from other categories leaked into the ${category} filter`).toEqual([]);
    });
  }
});
