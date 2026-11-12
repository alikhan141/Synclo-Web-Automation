// @ts-check
import { expect } from '@playwright/test';

/** Company login page: <company>.synclo.com/login */
export class LoginPage {
  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    this.page = page;
    this.heading = page.getByRole('heading', { name: 'Login to Your Account' });
    this.usernameInput = page.getByPlaceholder('Enter Username or Email');
    this.passwordInput = page.getByPlaceholder('Enter Password');
    this.loginButton = page.getByRole('button', { name: 'LOGIN' });
  }

  /** @param {string} origin company URL, e.g. https://qacorp123.synclo.com */
  async goto(origin) {
    await this.page.goto(`${origin}/login`, { waitUntil: 'domcontentloaded' });
    // The app intermittently fails to load on first try; reload until the form shows.
    await expect(async () => {
      if (!(await this.usernameInput.isVisible())) await this.page.reload({ waitUntil: 'domcontentloaded' });
      await expect(this.usernameInput).toBeVisible({ timeout: 20_000 });
    }).toPass({ timeout: 90_000 });
  }

  /** @param {string} email @param {string} password */
  async login(email, password) {
    await this.usernameInput.fill(email);
    await this.passwordInput.fill(password);
    await this.loginButton.click();
    await expect(this.page).not.toHaveURL(/\/login/, { timeout: 60_000 });
  }
}
