// @ts-check
import { expect } from '@playwright/test';
import { AppPage } from '../../AppPage.js';

/** @typedef {'Company Information' | 'Departments' | 'Company Structure' | 'Storage Setup' | 'Personalize'} CompanySetupTab */

/**
 * Manage Company › Company Setup (/companysetup): the after-login version of the onboarding
 * Company Setup steps. Switching tabs saves the setup progress (PUT company), not the form.
 */
export class CompanySetupPage extends AppPage {
  /**
   * @param {import('@playwright/test').Page} page
   * @param {string} userName
   */
  constructor(page, userName) {
    super(page, userName);
    this.heading = page.getByRole('heading', { name: 'Company Setup', level: 1 });
    // Company Structure has its own inner tabs, so take the outer panel.
    this.panel = page.getByRole('tabpanel').first();
    this.previousButton = page.getByRole('button', { name: 'Previous' });
    this.saveChangesButton = page.getByRole('button', { name: 'Save Changes' });

    // Company Information: Basic Details
    this.companyNameInput = page.getByPlaceholder('Enter company name');
    this.websiteInput = page.getByPlaceholder('https://www.yourcompany.com');
    this.countrySelect = this.#field('Country').getByRole('combobox');
    this.stateSelect = this.#field('State/Province').getByRole('combobox');
    this.citySelect = this.#field('City').getByRole('combobox');
    this.streetAddressInput = page.getByPlaceholder('123 Business Street');
    this.zipCodeInput = page.getByPlaceholder('12345');
    this.phoneCodeSelect = this.#field('Official Phone Number').getByRole('combobox');
    this.officialPhoneInput = page.getByPlaceholder('234 567 8900');
    this.companyEmailInput = page.getByPlaceholder('contact@company.com');

    // Company Information: System Preferences
    this.currencySelect = this.#field('Default Currency').getByRole('combobox');
    this.timeZoneSelect = this.#field('Time Zone').getByRole('combobox');

    // Company Information: locations
    this.locationsSection = this.panel
      .locator('div')
      .filter({ has: page.getByRole('heading', { name: 'Add/Edit Your Company Locations' }) })
      .filter({ hasText: 'Add New Location' })
      .last();
    this.locationTitles = this.locationsSection.getByRole('heading', { level: 3 });
    this.addNewLocationButton = this.locationsSection.getByRole('button', { name: /^Add New Location/ });

    // Departments / Company Structure
    this.cardTitles = this.panel.getByRole('heading', { level: 3 });
    this.addDepartmentButton = this.panel.getByRole('button', { name: 'Add Department', exact: true });

    // Storage Setup
    this.availableStorage = this.panel
      .getByText('Available Storage', { exact: true })
      .locator('xpath=preceding-sibling::h3[1]');
    this.recalculateUsageButton = this.panel.getByRole('button', { name: 'Recalculate Usage' });
    this.externalStorageSwitch = this.panel.getByRole('switch');

    // Personalize
    this.lightModeButton = this.panel.getByRole('button', { name: /^Light Mode/ });
    this.darkModeButton = this.panel.getByRole('button', { name: /^Dark Mode/ });
    this.applyChangesButtons = this.panel.getByRole('button', { name: 'Apply Changes' });
    this.createCustomThemeButton = this.panel.getByRole('button', { name: 'Create Custom Theme' });
  }

  /**
   * Form fields are `div.space-y-2` blocks holding a <label> and its control.
   * @param {string} label
   */
  #field(label) {
    return this.page
      .locator('div.space-y-2')
      .filter({ has: this.page.locator('label', { hasText: new RegExp(`^${label}`) }) });
  }

  async goto() {
    await this.gotoWithRetry('/companysetup', this.heading, { readyTimeout: 45_000 });
  }

  /** @param {CompanySetupTab} name */
  tab(name) {
    return this.page.getByRole('tab', { name, exact: true });
  }

  /** @param {CompanySetupTab} name */
  async openTab(name) {
    await this.tab(name).click();
    await expect(this.tab(name)).toHaveAttribute('aria-selected', 'true');
  }

  /**
   * Inner tab of Company Structure.
   * @param {'Designations' | 'Grades' | 'Job Roles'} name
   */
  async openStructureTab(name) {
    const tab = this.panel.getByRole('tab', { name, exact: true });
    await tab.click();
    await expect(tab).toHaveAttribute('aria-selected', 'true');
  }

  /** The address line of the n-th location card. @param {number} index */
  locationAddress(index) {
    return this.locationsSection
      .getByText('Address', { exact: true })
      .nth(index)
      .locator('xpath=following-sibling::p[1]');
  }

  /** @param {string} name e.g. 'Green' */
  themeCard(name) {
    return this.panel
      .getByRole('button')
      .filter({ has: this.page.getByRole('heading', { name, exact: true, level: 3 }) });
  }
}
