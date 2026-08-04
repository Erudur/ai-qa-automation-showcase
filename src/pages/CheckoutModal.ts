import { Locator, Page } from '@playwright/test';
import { BasePage } from './BasePage';
import { OrderDetails } from '../utils/testData';

export interface PurchaseConfirmation {
  raw: string;
  orderId: string;
}

export class CheckoutModal extends BasePage {
  readonly modal: Locator;
  readonly nameInput: Locator;
  readonly countryInput: Locator;
  readonly cityInput: Locator;
  readonly cardInput: Locator;
  readonly monthInput: Locator;
  readonly yearInput: Locator;
  readonly purchaseButton: Locator;

  readonly confirmationDialog: Locator;
  readonly confirmationOkButton: Locator;

  constructor(page: Page) {
    super(page);
    this.modal = page.locator('#orderModal');
    this.nameInput = page.locator('#name');
    this.countryInput = page.locator('#country');
    this.cityInput = page.locator('#city');
    this.cardInput = page.locator('#card');
    this.monthInput = page.locator('#month');
    this.yearInput = page.locator('#year');
    this.purchaseButton = this.modal.getByRole('button', { name: 'Purchase' });

    this.confirmationDialog = page.locator('.sweet-alert');
    this.confirmationOkButton = this.confirmationDialog.getByRole('button', { name: 'OK' });
  }

  async fill(order: OrderDetails): Promise<void> {
    await this.modal.waitFor({ state: 'visible' });
    await this.nameInput.fill(order.name);
    await this.countryInput.fill(order.country);
    await this.cityInput.fill(order.city);
    await this.cardInput.fill(order.card);
    await this.monthInput.fill(order.month);
    await this.yearInput.fill(order.year);
  }

  async submit(): Promise<PurchaseConfirmation> {
    await this.purchaseButton.click();
    await this.confirmationDialog.waitFor({ state: 'visible' });
    const raw = (await this.confirmationDialog.textContent())?.trim() ?? '';
    const orderId = raw.match(/Id:\s*(\d+)/)?.[1] ?? '';
    return { raw, orderId };
  }

  async acknowledgeConfirmation(): Promise<void> {
    await this.confirmationOkButton.click();
  }
}
