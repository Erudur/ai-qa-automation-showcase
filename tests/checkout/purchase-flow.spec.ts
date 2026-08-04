import { test, expect } from '../../src/fixtures/pages.fixture';
import { generateOrderDetails } from '../../src/utils/testData';

test.describe('Checkout @checkout @smoke', () => {
  test('a guest can complete a purchase end-to-end', async ({
    homePage,
    productPage,
    cartPage,
    checkoutModal,
  }) => {
    await homePage.goto();
    const [productName] = await homePage.getVisibleProductNames();
    await homePage.openProductByName(productName);
    await productPage.waitUntilLoaded();
    await productPage.addToCart();

    await cartPage.goto();
    await expect(cartPage.cartRows.filter({ hasText: productName })).toBeVisible();

    await cartPage.openPlaceOrderModal();
    await checkoutModal.fill(generateOrderDetails());
    const confirmation = await checkoutModal.submit();

    expect(confirmation.raw).toMatch(/Thank you for your purchase/i);
    expect(confirmation.orderId).not.toBe('');

    await checkoutModal.acknowledgeConfirmation();
  });

  test('purchase is blocked when required order fields are missing', async ({
    homePage,
    productPage,
    cartPage,
    checkoutModal,
  }) => {
    await homePage.goto();
    const [productName] = await homePage.getVisibleProductNames();
    await homePage.openProductByName(productName);
    await productPage.waitUntilLoaded();
    await productPage.addToCart();

    await cartPage.goto();
    await cartPage.openPlaceOrderModal();

    // Deliberately leave every field empty.
    const message = await checkoutModal.withDialog(() => checkoutModal.purchaseButton.click());

    expect(message).toMatch(/Please fill out Name and Creditcard/i);
  });
});
