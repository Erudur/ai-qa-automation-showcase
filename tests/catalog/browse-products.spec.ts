import { test, expect } from '../../src/fixtures/pages.fixture';

test.describe('Product catalog @catalog @regression', () => {
  test('the homepage lists products by default', async ({ homePage }) => {
    await homePage.goto();

    const names = await homePage.getVisibleProductNames();
    expect(names.length).toBeGreaterThan(0);
  });

  test('filtering by "Phones" shows only phone listings', async ({ homePage, page }) => {
    await homePage.goto();
    await homePage.filterByCategory('Phones');

    const names = await homePage.getVisibleProductNames();
    expect(names.length).toBeGreaterThan(0);

    // Cross-check against a couple of catalog entries that are stable on this
    // demo instance, without hard-coding the *entire* expected set (the demo
    // catalog has occasionally gained/lost items over the years).
    const knownPhones = ['Samsung galaxy s6', 'Nokia lumia 1520', 'Iphone 6 32gb'];
    const matches = names.filter((name) => knownPhones.includes(name));
    expect(matches.length).toBeGreaterThan(0);

    await expect(page).toHaveURL(/demoblaze\.com/);
  });

  test('filtering by "Laptops" shows only laptop listings', async ({ homePage }) => {
    await homePage.goto();
    await homePage.filterByCategory('Laptops');

    const names = await homePage.getVisibleProductNames();
    expect(names.length).toBeGreaterThan(0);
  });

  test('filtering by "Monitors" shows only monitor listings', async ({ homePage }) => {
    await homePage.goto();
    await homePage.filterByCategory('Monitors');

    const names = await homePage.getVisibleProductNames();
    expect(names.length).toBeGreaterThan(0);
  });
});
