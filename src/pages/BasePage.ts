import { Dialog, Page } from '@playwright/test';

/**
 * Shared behaviour for every page object in the suite.
 *
 * demoblaze.com relies heavily on native `window.alert()` / `window.confirm()`
 * dialogs for user feedback (signup/login errors, "product added to cart", etc.).
 * Playwright auto-dismisses unhandled dialogs, which would otherwise make those
 * flows impossible to assert on. `withDialog` centralises the pattern of
 * "perform an action, capture the dialog it raises, react to it".
 */
export abstract class BasePage {
  protected readonly page: Page;

  constructor(page: Page) {
    this.page = page;
  }

  /**
   * Runs `action`, capturing the next native dialog it triggers.
   * Resolves with the dialog's message text after accepting (or dismissing) it.
   */
  async withDialog(
    action: () => Promise<void>,
    onDialog: (dialog: Dialog) => Promise<void> = (d) => d.accept(),
  ): Promise<string> {
    const dialogPromise = this.page.waitForEvent('dialog', { timeout: 10_000 });
    await action();
    const dialog = await dialogPromise;
    const message = dialog.message();
    await onDialog(dialog);
    return message;
  }
}
