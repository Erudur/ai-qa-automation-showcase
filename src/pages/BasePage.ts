import { Dialog, Locator, Page, expect } from '@playwright/test';

/**
 * Shared behaviour for every page object in the suite.
 *
 * demoblaze.com relies heavily on native `window.alert()` dialogs for user feedback
 * (signup/login errors, "product added to cart", order validation). Asserting on those
 * messages requires intercepting the dialog instead of letting Playwright auto-dismiss it.
 *
 * IMPORTANT ordering constraint (this cost the suite a full red CI run once):
 * while a dialog is open and unhandled, the action that opened it never resolves. So the
 * naive version — `await click(); const dialog = await waitForEvent('dialog')` — deadlocks:
 * the click waits for the dialog to be handled, and the handler waits for the click.
 * The listener below therefore accepts the dialog *inside* the handler, which unblocks the
 * click, and the message is surfaced through a separate promise.
 */
export abstract class BasePage {
  protected readonly page: Page;

  constructor(page: Page) {
    this.page = page;
  }

  /**
   * Runs `action` and returns the message of the native dialog it raises.
   * The dialog is accepted (or dismissed, via `onDialog`) as soon as it appears.
   */
  async withDialog(
    action: () => Promise<void>,
    onDialog: (dialog: Dialog) => Promise<void> = (d) => d.accept(),
  ): Promise<string> {
    let resolveMessage: (message: string) => void;
    let rejectMessage: (reason: Error) => void;
    const messagePromise = new Promise<string>((resolve, reject) => {
      resolveMessage = resolve;
      rejectMessage = reject;
    });

    this.page.once('dialog', (dialog) => {
      const message = dialog.message();
      // Handle the dialog first so the pending action can complete, then publish
      // the captured message to the caller.
      onDialog(dialog)
        .then(() => resolveMessage(message))
        .catch((error) => rejectMessage(error as Error));
    });

    await action();
    return messagePromise;
  }

  /**
   * Opens a Bootstrap modal and waits for it to be usable, retrying the trigger.
   *
   * The retry is not defensive padding — it fixes a real defect found on the live site.
   * Bootstrap silently ignores a request to show a modal while a previous one is still
   * running its fade-out transition. demoblaze closes the signup modal immediately after a
   * successful signup, and it does so behind a native `alert()` that blocks the JS thread;
   * a test that accepts the alert and reopens the modal right away therefore lands inside
   * that window, the click is swallowed, and the modal never reappears. Clicking once and
   * waiting could only ever report that as a timeout.
   *
   * Retrying the whole click-then-wait block rides out the transition without coupling the
   * page objects to Bootstrap's internal state or padding the suite with fixed sleeps.
   */
  protected async openModal(trigger: Locator, modal: Locator): Promise<void> {
    await expect(async () => {
      await trigger.click();
      await modal.waitFor({ state: 'visible', timeout: 2_000 });
    }).toPass({ intervals: [200, 400, 800], timeout: 15_000 });
  }
}
