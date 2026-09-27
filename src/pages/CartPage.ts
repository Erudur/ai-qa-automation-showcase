import { Locator, Page, expect } from '@playwright/test';
import { BasePage } from './BasePage';

export class CartPage extends BasePage {
  readonly cartRows: Locator;
  readonly totalPrice: Locator;
  readonly placeOrderButton: Locator;
  private readonly orderModal: Locator;

  constructor(page: Page) {
    super(page);
    this.cartRows = page.locator('#tbodyid tr');
    this.totalPrice = page.locator('#totalp');
    this.placeOrderButton = page.getByRole('button', { name: 'Place Order' });
    this.orderModal = page.locator('#orderModal');
  }

  /**
   * Navigates to the cart and waits for its contents to finish loading.
   *
   * The cart shell renders immediately but the rows and total are populated by a
   * follow-up XHR, so we wait for the expected number of rows to settle rather than
   * for an arbitrary timeout.
   */
  async goto(expectedItems?: number): Promise<void> {
    await this.page.goto('/cart.html');
    await this.placeOrderButton.waitFor({ state: 'visible' });

    if (expectedItems !== undefined) {
      await expect(this.cartRows).toHaveCount(expectedItems);
    }
  }

  async getItemCount(): Promise<number> {
    return this.cartRows.count();
  }

  async getItemNames(): Promise<string[]> {
    return this.cartRows.locator('td:nth-child(2)').allTextContents();
  }

  async getTotal(): Promise<number> {
    const text = (await this.totalPrice.textContent())?.trim() ?? '0';
    return Number(text) || 0;
  }

  /**
   * Deletes the first row matching `name` and waits for the table to shrink.
   * `.first()` is deliberate: the cart legitimately allows the same product twice,
   * and a bare filtered locator would raise a strict-mode violation in that case.
   */
  async removeItem(name: string): Promise<void> {
    const initialCount = await this.cartRows.count();
    await this.cartRows
      .filter({ hasText: name })
      .first()
      .getByRole('link', { name: 'Delete' })
      .click();
    // Deleting a row round-trips to the backend and then re-fetches the cart, which on the
    // live site is comfortably slower than the default expect timeout — this was one of the
    // flaky results in the nightly live run, not a genuine failure.
    await expect(this.cartRows).toHaveCount(initialCount - 1, { timeout: 20_000 });
  }

  async openPlaceOrderModal(): Promise<void> {
    await this.openModal(this.placeOrderButton, this.orderModal);
  }
}
