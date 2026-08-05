import { test, expect } from '../../src/fixtures/pages.fixture';

/**
 * These specs use the `loggedInUser` fixture so each test gets its own cart.
 * See the fixture's docstring for why shopping as a guest is not viable here.
 */
test.describe('Shopping cart @cart @regression', () => {
  test('a product added from the catalog appears in the cart', async ({
    homePage,
    productPage,
    cartPage,
    loggedInUser,
  }) => {
    expect(loggedInUser.username).toBeTruthy();

    await homePage.goto();
    const [productName] = await homePage.getVisibleProductNames();
    await homePage.openProductByName(productName);
    await productPage.waitUntilLoaded();
    await productPage.addToCart();

    await cartPage.goto(1);

    expect(await cartPage.getItemNames()).toContain(productName);
  });

  test('removing an item from the cart empties it', async ({
    homePage,
    productPage,
    cartPage,
    loggedInUser,
  }) => {
    expect(loggedInUser.username).toBeTruthy();

    await homePage.goto();
    const [productName] = await homePage.getVisibleProductNames();
    await homePage.openProductByName(productName);
    await productPage.waitUntilLoaded();
    await productPage.addToCart();

    await cartPage.goto(1);
    await cartPage.removeItem(productName);

    expect(await cartPage.getItemCount()).toBe(0);
  });

  test('the cart total equals the sum of the added items', async ({
    homePage,
    productPage,
    cartPage,
    loggedInUser,
  }) => {
    expect(loggedInUser.username).toBeTruthy();

    await homePage.goto();
    const [firstProduct, secondProduct] = await homePage.getVisibleProductNames();

    let expectedTotal = 0;
    for (const productName of [firstProduct, secondProduct]) {
      await homePage.goto();
      await homePage.openProductByName(productName);
      await productPage.waitUntilLoaded();
      expectedTotal += await productPage.getPrice();
      await productPage.addToCart();
    }

    await cartPage.goto(2);

    // Asserting the exact arithmetic (not just "> 0") is the whole point of this test:
    // a broken total is a real commerce bug that a loose assertion would hide.
    expect(await cartPage.getTotal()).toBe(expectedTotal);
  });
});
