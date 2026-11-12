// @ts-check
import { expect } from '@playwright/test';

/** First login on the company subdomain: /employeefirstlogin?token=... */
export class SetPasswordPage {
  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    this.page = page;
    this.newPassword = page.getByPlaceholder('Enter your password');
    this.confirmPassword = page.getByPlaceholder('Confirm your password');
    this.submitButton = page.getByRole('button', { name: 'Set Password & Continue' });
  }

  /** @param {string} fullName */
  async expectLoaded(fullName) {
    await this.page.waitForURL(/\/employeefirstlogin/, { timeout: 60_000 });
    // The profile fetch intermittently fails ("Unable To Load Profile" + Retry).
    const welcome = this.page.getByText(`Welcome, ${fullName}!`);
    const retry = this.page.getByRole('button', { name: 'Retry' });
    // The in-page Retry button often doesn't recover, so reload the page instead.
    await expect(async () => {
      if (await retry.isVisible()) await this.page.reload({ waitUntil: 'domcontentloaded' });
      await expect(welcome).toBeVisible({ timeout: 15_000 });
    }).toPass({ timeout: 90_000 });
  }

  /** @param {string} password */
  async setPassword(password) {
    await this.newPassword.fill(password);
    await this.confirmPassword.fill(password);
    await this.submitButton.click();
  }
}
