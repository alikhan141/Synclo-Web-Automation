// @ts-check
import { expect } from '@playwright/test';
import { BasePage } from '../BasePage.js';

/**
 * Onboarding wizard stage 5: Payroll Setup. Tabs: Payroll Cycle, Payroll Accounts,
 * Salary Components, Attendance Based Rules, Tax Configuration, Preview Payslip.
 */
export class PayrollSetupPage extends BasePage {
  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    super(page);

    this.payrollCycleTab = page.getByRole('tab', { name: 'Payroll Cycle' });
    this.payrollAccountsTab = page.getByRole('tab', { name: 'Payroll Accounts' });
    this.salaryComponentsTab = page.getByRole('tab', { name: 'Salary Components' });

    // Payroll Cycle tab: two sections, each a table
    this.payrollCyclePanel = page.getByRole('tabpanel', { name: 'Payroll Cycle' });
    // Named "Create First Cycle" / "Create First Group" while none exist.
    this.newCycleButton = this.payrollCyclePanel.getByRole('button', { name: /^(New|Create First) Cycle$/ });
    this.newGroupButton = this.payrollCyclePanel.getByRole('button', { name: /^(New|Create First) Group$/ });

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

    // Attendance Based Rules: five selects in order, plus an overtime switch.
    this.attendanceRulesPanel = page.getByRole('tabpanel', { name: 'Attendance Based Rules' });
    this.attendanceRuleCombos = this.attendanceRulesPanel.getByRole('combobox');
    this.overtimeSwitch = this.attendanceRulesPanel.getByRole('switch');
    this.taxConfigurationTab = page.getByRole('tab', { name: 'Tax Configuration' });

    // Tax Configuration: the first switch enables tax deduction and reveals the rest.
    this.taxPanel = page.getByRole('tabpanel', { name: 'Tax Configuration' });
    this.enableTaxSwitch = this.taxPanel.getByRole('switch').first();
    this.flatRateRadio = this.taxPanel.getByRole('radio', { name: /Flat Rate/ });
    this.deductionFrequencySelect = this.taxPanel.getByRole('combobox').first();
    this.fixedTaxRateInput = this.taxPanel.getByPlaceholder('e.g., 15');
    this.previewPayslipTab = page.getByRole('tab', { name: 'Preview Payslip' });

    // Preview Payslip: read-only template, then the wizard's final button.
    this.payslipPanel = page.getByRole('tabpanel', { name: 'Preview Payslip' });
    this.completePayrollSetupButton = page.getByRole('button', { name: 'Complete Payroll Setup' });

    this.saveAndContinueButton = page.getByRole('button', { name: 'Save & Continue' });
  }

  /**
   * Fills Attendance Based Rules, saves, and waits for Tax Configuration.
   * @param {{ unpaidLeave: string, absence: string, fullDay: string, halfDay: string, encashment: string }} rules
   */
  async fillAttendanceBasedRules(rules) {
    await expect(this.attendanceBasedRulesTab).toHaveAttribute('aria-selected', 'true', { timeout: 30_000 });
    const values = [rules.unpaidLeave, rules.absence, rules.fullDay, rules.halfDay, rules.encashment];
    for (const [i, value] of values.entries()) {
      await this.choose(this.attendanceRuleCombos.nth(i), value);
    }
    await this.saveAndContinueButton.click();
    await expect(this.taxConfigurationTab).toHaveAttribute('aria-selected', 'true', { timeout: 30_000 });
  }

  /**
   * Enables a flat-rate tax, saves, and waits for Preview Payslip.
   * @param {{ frequency: 'Monthly' | 'Annually', ratePercent: string }} tax
   */
  async setFlatRateTax(tax) {
    await expect(this.taxConfigurationTab).toHaveAttribute('aria-selected', 'true', { timeout: 30_000 });
    if ((await this.enableTaxSwitch.getAttribute('aria-checked')) !== 'true') await this.enableTaxSwitch.click();
    await this.flatRateRadio.click();
    await expect(this.flatRateRadio).toBeChecked();
    await this.choose(this.deductionFrequencySelect, tax.frequency);
    await this.fixedTaxRateInput.fill(tax.ratePercent);
    await this.saveAndContinueButton.click();
    await expect(this.previewPayslipTab).toHaveAttribute('aria-selected', 'true', { timeout: 30_000 });
  }

  /** @param {string} name a row's first cell in the payslip preview, e.g. 'Tax' */
  payslipRow(name) {
    return this.payslipPanel.getByRole('row').filter({ has: this.page.getByRole('cell', { name, exact: true }) });
  }

  /** Finishes onboarding; the app leaves the wizard. */
  async completePayrollSetup() {
    await this.completePayrollSetupButton.click();
    await expect(this.page).not.toHaveURL(/\/onboardingwizard/, { timeout: 60_000 });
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
    const saved = this.page.waitForResponse(
      (r) => r.request().method() === 'PUT' && /salarycomponent|servicebenefit/.test(r.url()),
    );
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

  /** @param {string} firstCell */
  row(firstCell) {
    return this.payrollCyclePanel
      .getByRole('row')
      .filter({ has: this.page.getByRole('cell', { name: firstCell, exact: true }) });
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
    await this.choose(this.cycleCombos.nth(0), cycle.frequency);
    await this.choose(this.cycleCombos.nth(1), cycle.periodType);
    await this.choose(this.cycleCombos.nth(2), cycle.cutOff.day);
    await this.choose(this.cycleCombos.nth(3), cycle.cutOff.month);
    await this.choose(this.cycleCombos.nth(4), cycle.disbursement.day);
    await this.choose(this.cycleCombos.nth(5), cycle.disbursement.month);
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
    await this.choose(this.payCycleSelect, group.payCycle);
    await this.groupDescriptionInput.fill(group.description);
    await this.choose(this.audienceSelect, group.audience);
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
