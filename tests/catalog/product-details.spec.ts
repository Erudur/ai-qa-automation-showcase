import { test, expect } from '../../src/fixtures/pages.fixture';

test.describe('Product details @catalog @regression', () => {
  test('opening a product from the catalog shows matching name and a price', async ({
    homePage,
    productPage,
  }) => {
    await homePage.goto();
    const [firstProductName] = await homePage.getVisibleProductNames();

    await homePage.openProductByName(firstProductName);
    await productPage.waitUntilLoaded();

    expect(await productPage.getName()).toBe(firstProductName);
    expect(await productPage.getPriceText()).toMatch(/\$\d+/);
  });

  test('adding a product to the cart shows a confirmation alert', async ({
    homePage,
    productPage,
  }) => {
    await homePage.goto();
    const [firstProductName] = await homePage.getVisibleProductNames();
    await homePage.openProductByName(firstProductName);
    await productPage.waitUntilLoaded();

    const alertText = await productPage.addToCart();

    expect(alertText).toMatch(/Product added/i);
  });
});
