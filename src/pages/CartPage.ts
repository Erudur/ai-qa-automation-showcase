import { Locator, Page, expect } from '@playwright/test';
import { BasePage } from './BasePage';

export class CartPage extends BasePage {
  readonly cartRows: Locator;
  readonly totalPrice: Locator;
  readonly placeOrderButton: Locator;

  constructor(page: Page) {
    super(page);
    this.cartRows = page.locator('#tbodyid tr');
    this.totalPrice = page.locator('#totalp');
    this.placeOrderButton = page.getByRole('button', { name: 'Place Order' });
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
    await expect(this.cartRows).toHaveCount(initialCount - 1);
  }

  async openPlaceOrderModal(): Promise<void> {
    await this.placeOrderButton.click();
  }
}
