// @ts-check
import { expect } from '@playwright/test';
import { BasePage } from '../BasePage.js';

/**
 * Public signup wizard at https://synclo.com/signup/
 * Steps (URL hash): #step-1 name -> #step-2 email/phone -> #step-3 company
 * -> #step-4 OTP -> #step-5 setup progress -> redirect to <company>.synclo.com
 */
export class SignupPage extends BasePage {
  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    super(page);
    this.fullName = page.locator('#signup-name');
    this.email = page.locator('#signup-email');
    this.phone = page.locator('#signup-phone');
    this.companyName = page.locator('#signup-company');
    this.website = page.locator('#signup-website');
    this.otpInput = page.locator('.otp-input');
    // Every step has its own "Next" link; only the current step's one is visible.
    this.nextButton = page.locator('a.js-signup-next:not(.js-otp-clear)').filter({ visible: true });
    this.verifyButton = page.getByRole('link', { name: 'Verify & Proceed' });
    this.errorMessage = page.locator('.js-message.error.is-visible');
    this.setupProgressHeading = page.getByRole('heading', { name: 'Setup Progress' });
  }

  async goto() {
    await this.page.goto('https://synclo.com/signup/');
    await expect(this.fullName).toBeVisible();
  }

  /** @param {string} name */
  async enterName(name) {
    await this.fullName.fill(name);
    await this.nextButton.click();
    await expect(this.page).toHaveURL(/#step-2$/);
  }

  /** @param {string} email @param {string} phone national number, no country code */
  async enterContact(email, phone) {
    await this.email.fill(email);
    await this.phone.fill(phone);
    await this.nextButton.click();
    // Server-side validation (e.g. "Phone number already registered.") keeps us on step 2.
    await expect(this.errorMessage, 'signup validation error').toBeHidden();
    await expect(this.page).toHaveURL(/#step-3$/, { timeout: 30_000 });
  }

  /** @param {string} company @param {string} website */
  async enterCompany(company, website) {
    await expect(this.companyName).toBeVisible();
    await this.companyName.fill(company);
    await this.website.fill(website);
    await this.nextButton.click();
    await expect(this.page).toHaveURL(/#step-4$/, { timeout: 30_000 });
  }

  /** @param {string} code */
  async verifyOtp(code) {
    await expect(this.otpInput).toBeVisible();
    await this.otpInput.pressSequentially(code);
    await this.verifyButton.click();
    await expect(this.page).toHaveURL(/#step-5$/, { timeout: 30_000 });
    await expect(this.setupProgressHeading).toBeVisible();
  }

  /**
   * Waits for the post-setup redirect off synclo.com onto the company's own
   * subdomain and returns it (read from the live URL, never hardcoded).
   * @returns {Promise<{ subdomain: string, origin: string }>}
   */
  async waitForCompanySubdomain() {
    await this.page.waitForURL(
      (url) => url.hostname.endsWith('.synclo.com') && url.hostname !== 'www.synclo.com',
      { timeout: 120_000, waitUntil: 'commit' },
    );
    const url = new URL(this.page.url());
    return { subdomain: url.hostname.replace(/\.synclo\.com$/, ''), origin: url.origin };
  }
}
