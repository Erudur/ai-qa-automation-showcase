import { test as base } from '@playwright/test';
import { HomePage } from '../pages/HomePage';
import { ProductPage } from '../pages/ProductPage';
import { CartPage } from '../pages/CartPage';
import { CheckoutModal } from '../pages/CheckoutModal';
import { generateUser, TestUser } from '../utils/testData';

type PageFixtures = {
  homePage: HomePage;
  productPage: ProductPage;
  cartPage: CartPage;
  checkoutModal: CheckoutModal;
  registeredUser: TestUser;
  loggedInUser: TestUser;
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

  /**
   * Registers a brand-new account through the real signup flow and hands back its
   * credentials. Fresh per test, so no test can be affected by another's account.
   */
  registeredUser: async ({ homePage }, use) => {
    const user = generateUser();
    await homePage.goto();
    const message = await homePage.signup(user.username, user.password);
    if (!/Sign up successful/i.test(message)) {
      throw new Error(`Fixture could not register a test user. Site responded: "${message}"`);
    }
    await use(user);
  },

  /**
   * A registered user who is already logged in.
   *
   * Cart tests depend on this rather than shopping as a guest: on demoblaze the cart is
   * keyed by the logged-in user's token, and the *anonymous* cart is effectively a single
   * global bucket shared by every visitor on the internet. Shopping as a guest would mean
   * asserting on item counts and totals that strangers can mutate mid-test — the classic
   * "it passes on my machine" flake. Logging in gives each test its own cart.
   */
  loggedInUser: async ({ homePage, registeredUser }, use) => {
    await homePage.login(registeredUser.username, registeredUser.password);
    await use(registeredUser);
  },
});

export { expect } from '@playwright/test';
