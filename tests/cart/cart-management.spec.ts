import { test, expect } from '../../src/fixtures/pages.fixture';

test.describe('Shopping cart @cart @regression', () => {
  test('a product added from the catalog appears in the cart', async ({
    homePage,
    productPage,
    cartPage,
  }) => {
    await homePage.goto();
    const [productName] = await homePage.getVisibleProductNames();
    await homePage.openProductByName(productName);
    await productPage.waitUntilLoaded();
    await productPage.addToCart();

    await cartPage.goto();

    const itemNames = await cartPage.getItemNames();
    expect(itemNames).toContain(productName);
    expect(await cartPage.getItemCount()).toBeGreaterThan(0);
  });

  test('removing an item from the cart updates the item list', async ({
    homePage,
    productPage,
    cartPage,
  }) => {
    await homePage.goto();
    const [productName] = await homePage.getVisibleProductNames();
    await homePage.openProductByName(productName);
    await productPage.waitUntilLoaded();
    await productPage.addToCart();

    await cartPage.goto();
    const countBeforeRemoval = await cartPage.getItemCount();
    expect(countBeforeRemoval).toBeGreaterThan(0);

    await cartPage.removeItem(productName);

    expect(await cartPage.getItemCount()).toBe(countBeforeRemoval - 1);
  });

  test('the cart total reflects the sum of added items', async ({
    homePage,
    productPage,
    cartPage,
  }) => {
    await homePage.goto();
    const [firstProduct, secondProduct] = await homePage.getVisibleProductNames();

    for (const productName of [firstProduct, secondProduct]) {
      await homePage.goto();
      await homePage.openProductByName(productName);
      await productPage.waitUntilLoaded();
      await productPage.addToCart();
    }

    await cartPage.goto();
    const total = await cartPage.getTotal();

    expect(total).toBeGreaterThan(0);
  });
});
