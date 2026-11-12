// @ts-check
import { expect } from '@playwright/test';

/**
 * Onboarding wizard stage 5: Payroll Setup. Tabs: Payroll Cycle, Payroll Accounts,
 * Salary Components, Attendance Based Rules, Tax Configuration, Preview Payslip.
 */
export class PayrollSetupPage {
  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    this.page = page;

    this.payrollCycleTab = page.getByRole('tab', { name: 'Payroll Cycle' });
    this.payrollAccountsTab = page.getByRole('tab', { name: 'Payroll Accounts' });
    this.salaryComponentsTab = page.getByRole('tab', { name: 'Salary Components' });

    // Payroll Cycle tab: two sections, each a table
    this.payrollCyclePanel = page.getByRole('tabpanel', { name: 'Payroll Cycle' });
    this.newCycleButton = this.payrollCyclePanel.getByRole('button', { name: 'New Cycle' });
    this.newGroupButton = this.payrollCyclePanel.getByRole('button', { name: 'New Group' });

    // Add Payroll Cycle dialog. Comboboxes in order: 0 Frequency, 1 Period Type,
    // then (after Monthly is chosen) 2 Cut-off day, 3 Cut-off month, 4 Disbursement day, 5 Disbursement month.
    this.cycleDialog = page.getByRole('dialog', { name: 'Add Payroll Cycle' });
    this.cycleNameInput = this.cycleDialog.getByPlaceholder('e.g., Monthly Payroll');
    this.cycleCombos = this.cycleDialog.getByRole('combobox');
    this.addCycleButton = this.cycleDialog.getByRole('button', { name: 'Add', exact: true });

    // New Employee Payroll Group dialog. Comboboxes: 0 Pay Cycle, 1 Audience
    this.groupDialog = page.getByRole('dialog', { name: 'New Employee Payroll Group' });
    this.groupNameInput = this.groupDialog.getByPlaceholder('e.g., Engineering Monthly');
    this.groupDescriptionInput = this.groupDialog.getByPlaceholder('Brief description of this pay group');
    this.payCycleSelect = this.groupDialog.getByRole('combobox').nth(0);
    this.audienceSelect = this.groupDialog.getByRole('combobox').nth(1);
    this.createGroupButton = this.groupDialog.getByRole('button', { name: 'Create' });
    // Shown after creating a group when some employee isn't in any group yet
    this.unassignedEmployeesDialog = page.getByRole('dialog', { name: 'Unassigned Employees' });
    this.reviewLaterButton = this.unassignedEmployeesDialog.getByRole('button', { name: "OK, I'll Review Later" });

    // Salary Components: three sections of fixed cards, each with an Edit button that opens
    // a dialog whose first switch is the component's status.
    this.salaryComponentsPanel = page.getByRole('tabpanel', { name: 'Salary Components' });
    this.attendanceBasedRulesTab = page.getByRole('tab', { name: 'Attendance Based Rules' });
    this.componentDialog = page.getByRole('dialog');
    this.componentStatusSwitch = this.componentDialog.getByRole('switch').first();
    this.componentSaveButton = this.componentDialog.getByRole('button', { name: /^Save( Changes)?$/ });

    this.saveAndContinueButton = page.getByRole('button', { name: 'Save & Continue' });
  }

  /**
   * A card inside a Salary Components section. Names repeat across sections (e.g. "Loan"),
   * so the section heading is required.
   * @param {'Earnings Components' | 'Deduction Components' | 'Employee Benefits'} section
   * @param {string} name
   */
  componentCard(section, name) {
    return this.salaryComponentsPanel
      .locator('div.p-8')
      .filter({ has: this.page.getByRole('heading', { name: section, exact: true, level: 3 }) })
      .locator('div.rounded-xl.border-2')
      .filter({ has: this.page.getByRole('heading', { name, exact: true, level: 4 }) });
  }

  /**
   * Opens a card's Edit dialog, sets its status switch and saves.
   * Returns the save response so callers can check what was sent.
   * @param {'Earnings Components' | 'Deduction Components' | 'Employee Benefits'} section
   * @param {string} name
   * @param {boolean} active
   */
  async setComponentActive(section, name, active) {
    await this.componentCard(section, name).getByRole('button').first().click();
    await expect(this.componentDialog).toBeVisible();
    if ((await this.componentStatusSwitch.getAttribute('aria-checked')) !== String(active)) {
      await this.componentStatusSwitch.click();
    }
    await expect(this.componentStatusSwitch).toHaveAttribute('aria-checked', String(active));
    const saved = this.page.waitForResponse((r) => r.request().method() === 'PUT' && /salarycomponent|servicebenefit/.test(r.url()));
    await this.componentSaveButton.click();
    const response = await saved;
    await expect(this.componentDialog).toBeHidden();
    return response;
  }

  /** Saves Salary Components and moves to Attendance Based Rules. */
  async saveSalaryComponents() {
    await this.saveAndContinueButton.click();
    await expect(this.attendanceBasedRulesTab).toHaveAttribute('aria-selected', 'true', { timeout: 30_000 });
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

  /** @param {string} firstCell */
  row(firstCell) {
    return this.payrollCyclePanel.getByRole('row').filter({ has: this.page.getByRole('cell', { name: firstCell, exact: true }) });
  }

  async expectLoaded() {
    await expect(this.payrollCycleTab).toHaveAttribute('aria-selected', 'true', { timeout: 30_000 });
    await expect(this.newCycleButton).toBeVisible();
  }

  /**
   * @param {{ name: string, frequency: string, periodType: string,
   *   cutOff: { day: string, month: string }, disbursement: { day: string, month: string } }} cycle
   * day like '25th', month 'Current Month' | 'Next Month'
   */
  async addPayrollCycle(cycle) {
    await this.newCycleButton.click();
    await expect(this.cycleDialog).toBeVisible();
    await this.cycleNameInput.fill(cycle.name);
    await this.#choose(this.cycleCombos.nth(0), cycle.frequency);
    await this.#choose(this.cycleCombos.nth(1), cycle.periodType);
    await this.#choose(this.cycleCombos.nth(2), cycle.cutOff.day);
    await this.#choose(this.cycleCombos.nth(3), cycle.cutOff.month);
    await this.#choose(this.cycleCombos.nth(4), cycle.disbursement.day);
    await this.#choose(this.cycleCombos.nth(5), cycle.disbursement.month);
    await this.addCycleButton.click();
    await expect(this.cycleDialog).toBeHidden({ timeout: 30_000 });
  }

  /**
   * @param {{ name: string, payCycle: string, description: string, audience: string }} group
   * payCycle is the option text, e.g. 'QA Monthly Payroll (Monthly)'
   */
  async addPayrollGroup(group) {
    await this.newGroupButton.click();
    await expect(this.groupDialog).toBeVisible();
    await this.groupNameInput.fill(group.name);
    await this.#choose(this.payCycleSelect, group.payCycle);
    await this.groupDescriptionInput.fill(group.description);
    await this.#choose(this.audienceSelect, group.audience);
    await this.createGroupButton.click();
    await expect(this.groupDialog).toBeHidden({ timeout: 30_000 });
    // An "Unassigned Employees" notice may follow; dismiss it if it shows.
    await this.reviewLaterButton.click({ timeout: 5_000 }).catch(() => {});
    await expect(this.unassignedEmployeesDialog).toBeHidden();
  }

  /** Saves the Payroll Cycle tab; the wizard moves on to Salary Components. */
  async savePayrollCycle() {
    await this.saveAndContinueButton.click();
    await expect(this.salaryComponentsTab).toHaveAttribute('aria-selected', 'true', { timeout: 30_000 });
  }
}
