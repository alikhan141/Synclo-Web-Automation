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
    await expect(this.page.getByText(`Welcome, ${fullName}!`)).toBeVisible({ timeout: 30_000 });
  }

  /** @param {string} password */
  async setPassword(password) {
    await this.newPassword.fill(password);
    await this.confirmPassword.fill(password);
    await this.submitButton.click();
  }
}
