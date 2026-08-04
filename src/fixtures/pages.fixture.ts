import { test as base } from '@playwright/test';
import { HomePage } from '../pages/HomePage';
import { ProductPage } from '../pages/ProductPage';
import { CartPage } from '../pages/CartPage';
import { CheckoutModal } from '../pages/CheckoutModal';

type PageFixtures = {
  homePage: HomePage;
  productPage: ProductPage;
  cartPage: CartPage;
  checkoutModal: CheckoutModal;
};

/**
 * Extends the base Playwright `test` with ready-to-use page objects, so specs
 * read as user journeys ("homePage.login(...)") instead of re-instantiating
 * page objects in every test.
 */
export const test = base.extend<PageFixtures>({
  homePage: async ({ page }, use) => {
    await use(new HomePage(page));
  },
  productPage: async ({ page }, use) => {
    await use(new ProductPage(page));
  },
  cartPage: async ({ page }, use) => {
    await use(new CartPage(page));
  },
  checkoutModal: async ({ page }, use) => {
    await use(new CheckoutModal(page));
  },
});

export { expect } from '@playwright/test';
