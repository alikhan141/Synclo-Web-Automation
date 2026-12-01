// @ts-check

/**
 * "Mark Check-in — Do you want to check-in now?" dialog. The app opens it on page loads
 * while the user hasn't checked in for the day (Portal Tracking without face verification).
 * Tests never check in (it changes attendance data), so it is closed with Cancel.
 */
export class CheckInPrompt {
  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    this.page = page;
    this.dialog = page.getByRole('dialog', { name: 'Mark Check-in' });
    this.cancelButton = this.dialog.getByRole('button', { name: 'Cancel' });
  }

  /** Closes the dialog whenever it appears in front of an action or assertion. */
  async dismissAutomatically() {
    await this.page.addLocatorHandler(this.dialog, async () => {
      await this.cancelButton.click();
    });
  }
}
