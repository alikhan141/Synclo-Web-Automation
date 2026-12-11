// @ts-check
import { expect } from '@playwright/test';
import { BasePage } from '../BasePage.js';

/**
 * Public signup at https://synclo.com/signup/ (redesigned Dec 2026).
 * An animated intro plays first; scrolling reveals the form.
 * /signup (name, email, phone) -> /signup/business (company, website, industry)
 * -> /signup/modules (interests) -> /signup/verify (6-digit code) -> redirect to <company>.synclo.com
 */
export class SignupPage extends BasePage {
  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    super(page);
    this.rejectCookiesButton = page.getByRole('button', { name: 'Reject Non-Essential' });
    this.fullName = page.locator('#su-name');
    this.email = page.locator('#su-email');
    this.phone = page.locator('#su-phone');
    this.beginButton = page.getByRole('button', { name: /^Let.s Begin$/ });
    // Field errors are alerts inside the form (e.g. "Please use letters only.").
    this.fieldError = page.getByRole('main').getByRole('alert');
    this.companyName = page.locator('#su-company');
    this.website = page.locator('#su-website');
    this.industry = page.getByRole('combobox', { name: 'Industry' });
    this.nextButton = page.getByRole('button', { name: 'Next', exact: true });
    this.allModulesButton = page.getByRole('button', { name: /interested in everything/ });
    this.continueButton = page.getByRole('button', { name: 'Continue', exact: true });
    this.otpDigits = page.getByRole('group', { name: 'Verification code' }).getByRole('textbox');
  }

  async goto() {
    await this.page.goto('https://synclo.com/signup/');
    // The cookie banner shows on a fresh browser; it can take a moment to appear.
    await this.rejectCookiesButton.click({ timeout: 10_000 }).catch(() => {});
    // The intro animation waits for a scroll before showing the form.
    await expect(async () => {
      await this.page.mouse.move(720, 450);
      await this.page.mouse.wheel(0, 900);
      await expect(this.fullName).toBeVisible({ timeout: 3_000 });
    }).toPass({ timeout: 30_000 });
  }

  /** @param {string} name letters and spaces only @param {string} email @param {string} phone national number, no country code */
  async enterDetails(name, email, phone) {
    await this.fullName.fill(name);
    await this.email.fill(email);
    await this.phone.fill(phone);
    await this.beginButton.click();
    // Server-side validation (e.g. phone already registered) keeps us on this screen.
    await expect(this.page, 'signup details accepted').toHaveURL(/\/signup\/business$/, { timeout: 30_000 });
  }

  /** @param {string} company @param {string} website @param {string} industry option label */
  async enterBusiness(company, website, industry) {
    await expect(this.companyName).toBeVisible();
    await this.companyName.fill(company);
    await this.website.fill(website);
    await this.industry.selectOption(industry);
    await this.nextButton.click();
    await expect(this.page).toHaveURL(/\/signup\/modules$/, { timeout: 30_000 });
  }

  async chooseAllModules() {
    await this.allModulesButton.click();
    await this.continueButton.click();
    await expect(this.page).toHaveURL(/\/signup\/verify$/, { timeout: 30_000 });
  }

  /** @param {string} code six digits */
  async verifyOtp(code) {
    await expect(this.otpDigits).toHaveCount(code.length);
    // Entering the last digit submits the code; "Verify & Get Started" is not needed.
    for (const [i, digit] of [...code].entries()) await this.otpDigits.nth(i).fill(digit);
  }

  /**
   * Waits for the post-setup redirect off synclo.com onto the company's own
   * subdomain and returns it (read from the live URL, never hardcoded).
   * @returns {Promise<{ subdomain: string, origin: string }>}
   */
  async waitForCompanySubdomain() {
    await this.page.waitForURL((url) => url.hostname.endsWith('.synclo.com') && url.hostname !== 'www.synclo.com', {
      timeout: 120_000,
      waitUntil: 'commit',
    });
    const url = new URL(this.page.url());
    return { subdomain: url.hostname.replace(/\.synclo\.com$/, ''), origin: url.origin };
  }
}
