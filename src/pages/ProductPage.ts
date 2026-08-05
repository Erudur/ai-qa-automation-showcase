import { Locator, Page } from '@playwright/test';
import { BasePage } from './BasePage';

export class ProductPage extends BasePage {
  readonly productName: Locator;
  readonly productPrice: Locator;
  readonly addToCartButton: Locator;

  constructor(page: Page) {
    super(page);
    this.productName = page.locator('.name');
    this.productPrice = page.locator('.price-container');
    this.addToCartButton = page.getByRole('link', { name: 'Add to cart' });
  }

  async waitUntilLoaded(): Promise<void> {
    await this.productName.waitFor({ state: 'visible' });
  }

  async getName(): Promise<string> {
    return (await this.productName.textContent())?.trim() ?? '';
  }

  async getPriceText(): Promise<string> {
    return (await this.productPrice.textContent())?.trim() ?? '';
  }

  /** Numeric price parsed out of the "$360 *includes tax" price container. */
  async getPrice(): Promise<number> {
    const text = await this.getPriceText();
    const match = text.match(/\$\s*([\d.,]+)/);
    if (!match) {
      throw new Error(`Could not parse a price out of "${text}"`);
    }
    return Number(match[1].replace(/,/g, ''));
  }

  /**
   * Adding to cart triggers a native "Product added" confirmation alert.
   * Returns the alert text so tests can assert on it explicitly rather than
   * relying on Playwright's default auto-dismiss behaviour.
   */
  async addToCart(): Promise<string> {
    return this.withDialog(() => this.addToCartButton.click());
  }
}
