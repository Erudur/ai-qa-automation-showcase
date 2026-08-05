import { Locator, Page, expect } from '@playwright/test';
import { BasePage } from './BasePage';
import { resolveResilient } from '../utils/resilientLocator';

export type ProductCategory = 'Phones' | 'Laptops' | 'Monitors';

const CATEGORY_MAP: Record<ProductCategory, string> = {
  Phones: 'phone',
  Laptops: 'notebook',
  Monitors: 'monitor',
};

export class HomePage extends BasePage {
  readonly loginNavLink: Locator;
  readonly signupNavLink: Locator;
  readonly logoutNavLink: Locator;
  readonly cartNavLink: Locator;
  readonly welcomeUserLabel: Locator;
  readonly homeNavLink: Locator;

  // Signup modal
  readonly signupModal: Locator;
  readonly signupUsernameInput: Locator;
  readonly signupPasswordInput: Locator;
  readonly signupSubmitButton: Locator;

  // Login modal
  readonly loginModal: Locator;
  readonly loginUsernameInput: Locator;
  readonly loginPasswordInput: Locator;
  readonly loginSubmitButton: Locator;

  readonly productCards: Locator;
  readonly nextPageLink: Locator;

  constructor(page: Page) {
    super(page);

    this.loginNavLink = page.locator('#login2');
    this.signupNavLink = page.locator('#signin2');
    this.logoutNavLink = page.locator('#logout2');
    this.cartNavLink = page.locator('#cartur');
    this.welcomeUserLabel = page.locator('#nameofuser');
    this.homeNavLink = page.getByRole('link', { name: 'Home', exact: true });

    this.signupModal = page.locator('#signInModal');
    this.signupUsernameInput = page.locator('#sign-username');
    this.signupPasswordInput = page.locator('#sign-password');
    this.signupSubmitButton = this.signupModal.getByRole('button', { name: 'Sign up' });

    this.loginModal = page.locator('#logInModal');
    this.loginUsernameInput = page.locator('#loginusername');
    this.loginPasswordInput = page.locator('#loginpassword');
    this.loginSubmitButton = this.loginModal.getByRole('button', { name: 'Log in' });

    this.productCards = page.locator('.card');
    this.nextPageLink = page.locator('#next2');
  }

  async goto(): Promise<void> {
    await this.page.goto('/');
    // The homepage renders its product grid asynchronously.
    await this.productCards.first().waitFor({ state: 'visible' });
  }

  async openSignupModal(): Promise<void> {
    await this.signupNavLink.click();
    await this.signupModal.waitFor({ state: 'visible' });
  }

  async openLoginModal(): Promise<void> {
    await this.loginNavLink.click();
    await this.loginModal.waitFor({ state: 'visible' });
  }

  /**
   * Submits the signup form and returns the confirmation/error alert text,
   * e.g. "Sign up successful." or "This user already exist!".
   */
  async signup(username: string, password: string): Promise<string> {
    await this.openSignupModal();
    await this.signupUsernameInput.fill(username);
    await this.signupPasswordInput.fill(password);
    return this.withDialog(() => this.signupSubmitButton.click());
  }

  /**
   * Logs in via the UI. Resolves once the navbar shows the welcome message.
   * If the credentials are rejected, demoblaze raises a native alert instead —
   * callers that expect a failure should use `loginExpectingError`.
   */
  async login(username: string, password: string): Promise<void> {
    await this.openLoginModal();
    await this.loginUsernameInput.fill(username);
    await this.loginPasswordInput.fill(password);
    await this.loginSubmitButton.click();
    await this.welcomeUserLabel.waitFor({ state: 'visible' });
  }

  async loginExpectingError(username: string, password: string): Promise<string> {
    await this.openLoginModal();
    await this.loginUsernameInput.fill(username);
    await this.loginPasswordInput.fill(password);
    return this.withDialog(() => this.loginSubmitButton.click());
  }

  async logout(): Promise<void> {
    await this.logoutNavLink.click();
    await this.loginNavLink.waitFor({ state: 'visible' });
  }

  async isLoggedInAs(username: string): Promise<boolean> {
    const text = await this.welcomeUserLabel.textContent();
    return !!text && text.includes(username);
  }

  async goToCart(): Promise<void> {
    await this.cartNavLink.click();
  }

  async filterByCategory(category: ProductCategory): Promise<void> {
    // The category sidebar re-renders the same "Phones/Laptops/Monitors" text
    // whether it's shown as a link or (on some layouts) a button-like element,
    // so we resolve it with a fallback chain rather than a single brittle selector.
    const link = await resolveResilient(this.page, [
      { name: 'exact-link-text', resolve: () => this.page.getByRole('link', { name: category, exact: true }) },
      { name: 'onclick-attribute', resolve: () => this.page.locator(`a[onclick*="${CATEGORY_MAP[category]}"]`) },
      { name: 'text-fallback', resolve: () => this.page.getByText(category, { exact: true }) },
    ]);

    // The grid is repopulated by an XHR, and the previous (unfiltered) cards stay in the
    // DOM until the response's callback repaints them. Waiting for ".card to be visible"
    // (or even for the XHR to return) therefore passes instantly against STALE content and
    // makes the caller assert on the previous category's products. So we snapshot the grid
    // and wait for it to actually change.
    //
    // Caveat worth knowing: re-selecting the category that is already displayed would not
    // change the grid and would time out here. That's an acceptable trade for correctness —
    // and it fails loudly rather than passing on stale data.
    const before = (await this.getVisibleProductNames()).join('|');

    await link.click();

    await expect
      .poll(async () => (await this.getVisibleProductNames()).join('|'), {
        message: `product grid never refreshed after selecting "${category}"`,
        timeout: 15_000,
      })
      .not.toBe(before);
  }

  /**
   * Opens a product from the catalog grid.
   *
   * Scoped to the card *titles* rather than `getByRole('link', { name })` over the whole
   * page: each card wraps its thumbnail in a second link to the same product, and any
   * duplicate accessible name would raise a strict-mode violation instead of clicking.
   */
  async openProductByName(name: string): Promise<void> {
    await this.productCards.locator('.card-title a').filter({ hasText: name }).first().click();
  }

  async getVisibleProductNames(): Promise<string[]> {
    return this.productCards.locator('.card-title a').allTextContents();
  }
}
