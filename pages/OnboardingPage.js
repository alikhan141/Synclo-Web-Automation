// @ts-check
import { expect } from '@playwright/test';

/** In-app company onboarding wizard: <company>.synclo.com/onboardingwizard */
export class OnboardingPage {
  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    this.page = page;

    // Welcome dialog shown on first visit
    this.welcomeDialog = page.getByRole('dialog');
    this.continueWithDummyDataButton = page.getByRole('button', { name: 'Continue with dummy data' });
    this.closeDialogButton = this.welcomeDialog.getByRole('button', { name: 'Close' });

    this.heading = page.getByRole('heading', { name: 'Company Onboarding', level: 1 });
    this.companyInformationTab = page.getByRole('tab', { name: 'Company Information' });
    this.departmentsTab = page.getByRole('tab', { name: 'Departments' });

    // Company Information card: Basic Details
    this.companyNameInput = page.getByPlaceholder('Enter company name');
    this.websiteInput = page.getByPlaceholder('https://www.yourcompany.com');
    this.countrySelect = this.#field('Country').getByRole('combobox');
    this.stateSelect = this.#field('State/Province').getByRole('combobox');
    this.citySelect = this.#field('City').getByRole('combobox');
    this.streetAddressInput = page.getByPlaceholder('123 Business Street');
    this.zipCodeInput = page.getByPlaceholder('12345');
    this.officialPhoneInput = page.getByPlaceholder('234 567 8900');
    this.companyEmailInput = page.getByPlaceholder('contact@company.com');

    // Company Information card: System Preferences
    this.currencySelect = this.#field('Default Currency').getByRole('combobox');
    this.timeZoneSelect = this.#field('Time Zone').getByRole('combobox');

    this.saveAndContinueButton = page.getByRole('button', { name: 'Save & Continue' });
  }

  /**
   * Form fields have no accessible names; each is a `div.space-y-2` holding a
   * <label> followed by its control, so scope by the label text.
   * @param {string} label
   */
  #field(label) {
    return this.page
      .locator('div.space-y-2')
      .filter({ has: this.page.locator('label', { hasText: new RegExp(`^${label}`) }) });
  }

  /**
   * Opens a Radix select and picks an option. Re-clicks the trigger if the
   * first click is swallowed (the app requests notification permission on the
   * first user click).
   * @param {import('@playwright/test').Locator} trigger
   * @param {string} option
   */
  async #choose(trigger, option) {
    const optionLocator = this.page.getByRole('option', { name: option, exact: true });
    await expect(async () => {
      if ((await trigger.getAttribute('aria-expanded')) !== 'true') await trigger.click();
      await expect(optionLocator).toBeVisible({ timeout: 2_000 });
    }).toPass({ timeout: 15_000 });
    await optionLocator.click();
    await expect(trigger).toHaveText(option);
  }

  async waitForLoaded() {
    await this.page.waitForURL(/\/onboardingwizard/, { timeout: 60_000 });
    // App chunks intermittently fail to load ("Couldn't load this page"); reload until the wizard shows.
    const loadError = this.page.getByRole('heading', { name: "Couldn't load this page" });
    await expect(async () => {
      if (await loadError.isVisible()) await this.page.reload({ waitUntil: 'domcontentloaded' });
      await expect(this.welcomeDialog).toBeVisible({ timeout: 20_000 });
    }).toPass({ timeout: 90_000 });
    await expect(this.continueWithDummyDataButton).toBeVisible();
  }

  /**
   * Opens the wizard for an already-signed-in company; it resumes at the company's
   * current step. Closes the welcome dialog if it shows.
   * @param {string} origin
   */
  async openExisting(origin) {
    await this.page.goto(`${origin}/onboardingwizard`, { waitUntil: 'domcontentloaded' });
    const loadError = this.page.getByRole('heading', { name: "Couldn't load this page" });
    const wizardHeading = this.page.getByRole('heading', { name: 'Company Onboarding', level: 1 });
    await expect(async () => {
      if (await loadError.isVisible()) await this.page.reload({ waitUntil: 'domcontentloaded' });
      await expect(wizardHeading).toBeVisible({ timeout: 20_000 });
    }).toPass({ timeout: 90_000 });
    if (await this.closeDialogButton.isVisible().catch(() => false)) {
      await this.closeDialogButton.click();
      await expect(this.welcomeDialog).toBeHidden();
    }
  }

  async closeWelcomeDialog() {
    await this.closeDialogButton.click();
    await expect(this.welcomeDialog).toBeHidden();
    await expect(this.heading).toBeVisible();
    await expect(this.companyInformationTab).toHaveAttribute('aria-selected', 'true');
  }

  /**
   * Fills the Company Information card. Text fields go first, then the
   * dropdowns, so no select popup is open while other fields are typed into.
   * @param {{ streetAddress: string, zipCode: string, state: string, city: string }} info
   */
  async fillCompanyInformation(info) {
    await this.streetAddressInput.fill(info.streetAddress);
    await this.zipCodeInput.fill(info.zipCode);
    await this.#choose(this.stateSelect, info.state);
    await expect(this.citySelect).toBeEnabled();
    await this.#choose(this.citySelect, info.city);
  }

  async saveAndContinue() {
    await this.saveAndContinueButton.click();
    await expect(this.departmentsTab).toHaveAttribute('aria-selected', 'true', { timeout: 30_000 });
  }

  async openCompanyInformation() {
    await this.companyInformationTab.click();
    await expect(this.companyInformationTab).toHaveAttribute('aria-selected', 'true');
  }
}
