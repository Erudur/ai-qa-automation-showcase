import { Locator, Page } from '@playwright/test';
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

  async goto(): Promise<void> {
    await this.page.goto('/cart.html');
    // Cart contents are fetched asynchronously after the page shell loads.
    await this.page.waitForFunction(
      () => document.querySelector('#totalp')?.textContent !== undefined,
    );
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

  async removeItem(name: string): Promise<void> {
    const row = this.cartRows.filter({ hasText: name });
    const initialCount = await this.cartRows.count();
    await row.getByRole('link', { name: 'Delete' }).click();
    await this.page.waitForFunction(
      (expected) => document.querySelectorAll('#tbodyid tr').length === expected,
      initialCount - 1,
    );
  }

  async openPlaceOrderModal(): Promise<void> {
    await this.placeOrderButton.click();
  }
}
