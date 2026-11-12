// @ts-check
import { expect } from '@playwright/test';

/**
 * Onboarding wizard stage 4: Finance Setup. Sub-sections are buttons (not tabs):
 * Fiscal Year Setup -> Banking Setup (disabled until the fiscal year is saved).
 */
export class FinanceSetupPage {
  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    this.page = page;

    this.fiscalYearSetupButton = page.getByRole('button', { name: 'Fiscal Year Setup' });
    this.bankingSetupButton = page.getByRole('button', { name: 'Banking Setup' });

    // Fiscal Year Setup
    this.fiscalYearTitle = page.getByText('Fiscal Year Configuration');
    this.startMonthSelect = this.#field('Fiscal Year Start Month').getByRole('combobox');
    this.startDaySelect = this.#field('Fiscal Year Start Day').getByRole('combobox');

    // Banking Setup
    this.bankAccountsTitle = page.getByText('Bank Accounts', { exact: true });
    this.addBankAccountButton = page.getByRole('button', { name: 'Add Bank Account' });
    this.completeFinanceSetupButton = page.getByRole('button', { name: 'Complete Finance Setup' });

    // Add Bank Account dialog
    this.bankDialog = page.getByRole('dialog', { name: 'Add Bank Account' });
    this.bankNameSelect = this.bankDialog.getByRole('combobox').first(); // searchable list of banks
    this.accountTitleInput = this.bankDialog.getByPlaceholder('Account holder name');
    this.accountNumberInput = this.bankDialog.getByPlaceholder('1234567890');
    this.ibanInput = this.bankDialog.getByPlaceholder('PK36MEZN0003090101234567');
    this.swiftInput = this.bankDialog.getByPlaceholder('MEZNPKKA');
    this.branchNameInput = this.bankDialog.getByPlaceholder('Branch name');
    this.branchCodeInput = this.bankDialog.getByPlaceholder('Branch code');
    this.submitBankAccountButton = this.bankDialog.getByRole('button', { name: 'Add Bank Account' });

    // After Complete Finance Setup: confirmation, then Payroll Setup (Payroll Cycle tab)
    this.financeCompleteDialog = page.getByRole('dialog', { name: 'Banking & Finance Complete!' });
    this.payrollCycleTab = page.getByRole('tab', { name: 'Payroll Cycle' });

    this.saveAndContinueButton = page.getByRole('button', { name: 'Save & Continue' });
  }

  /** @param {string} bankName */
  bankCard(bankName) {
    return this.page
      .locator('div')
      .filter({ has: this.page.getByRole('heading', { name: bankName, exact: true, level: 3 }) })
      .filter({ has: this.page.getByRole('button', { name: 'Edit' }) })
      .last();
  }

  /**
   * @param {{ bank: string, title: string, number: string, iban: string, swift: string,
   *   branchName: string, branchCode: string, types: string[] }} account
   */
  async addBankAccount(account) {
    await this.addBankAccountButton.click();
    await expect(this.bankDialog).toBeVisible();
    await this.#choose(this.bankNameSelect, account.bank);
    await this.accountTitleInput.fill(account.title);
    await this.accountNumberInput.fill(account.number);
    await this.ibanInput.fill(account.iban);
    await this.swiftInput.fill(account.swift);
    await this.branchNameInput.fill(account.branchName);
    await this.branchCodeInput.fill(account.branchCode);
    for (const type of account.types) {
      await this.bankDialog.getByRole('checkbox', { name: type, exact: true }).check();
    }
    await this.submitBankAccountButton.click();
    await expect(this.bankDialog).toBeHidden({ timeout: 30_000 });
  }

  /** Finishes Finance Setup and lands on Payroll Setup › Payroll Cycle. */
  async completeFinanceSetup() {
    await this.completeFinanceSetupButton.click();
    await expect(this.financeCompleteDialog).toBeVisible({ timeout: 30_000 });
    await expect(this.payrollCycleTab).toHaveAttribute('aria-selected', 'true', { timeout: 30_000 });
  }

  /**
   * Each field is a `div.space-y-2` holding its label and control.
   * @param {string} label
   */
  #field(label) {
    return this.page.locator('div.space-y-2').filter({ has: this.page.getByText(label, { exact: false }) });
  }

  /**
   * @param {import('@playwright/test').Locator} trigger
   * @param {string} option
   */
  async #choose(trigger, option) {
    await trigger.click();
    await this.page.getByRole('option', { name: option, exact: true }).click();
    await expect(trigger).toHaveText(option);
  }

  async expectFiscalYearLoaded() {
    await expect(this.fiscalYearTitle).toBeVisible({ timeout: 30_000 });
    await expect(this.bankingSetupButton).toBeDisabled();
  }

  /**
   * @param {{ month: string, day: string }} start e.g. { month: 'July', day: '1' }
   */
  async setFiscalYearStart({ month, day }) {
    await this.#choose(this.startMonthSelect, month);
    await this.#choose(this.startDaySelect, day);
  }

  /** Saves the fiscal year and moves to Banking Setup. */
  async saveFiscalYear() {
    await this.saveAndContinueButton.click();
    await expect(this.bankAccountsTitle).toBeVisible({ timeout: 30_000 });
    await expect(this.bankingSetupButton).toBeEnabled();
    await expect(this.addBankAccountButton).toBeVisible();
  }
}
