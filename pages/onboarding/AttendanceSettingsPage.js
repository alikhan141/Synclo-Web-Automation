// @ts-check
import { expect } from '@playwright/test';
import { BasePage } from '../BasePage.js';

/**
 * Onboarding wizard stage 3: Attendance Settings. Sub-tabs unlock in order:
 * Attendance System -> Shift Setup -> Break Setup -> Attendance Rules -> Leaves Setup.
 */
export class AttendanceSettingsPage extends BasePage {
  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    super(page);

    this.attendanceSystemTab = page.getByRole('tab', { name: 'Attendance System' });
    this.shiftSetupTab = page.getByRole('tab', { name: 'Shift Setup' });
    this.breakSetupTab = page.getByRole('tab', { name: 'Break Setup' });
    this.attendanceRulesTab = page.getByRole('tab', { name: 'Attendance Rules' });
    this.leavesSetupTab = page.getByRole('tab', { name: 'Leaves Setup' });

    // Attendance System: tracking method cards (buttons named by their heading)
    this.attendanceSystemPanel = page.getByRole('tabpanel', { name: 'Attendance System' });
    this.trackingMethodTitle = this.attendanceSystemPanel.getByText('Select Attendance Tracking Method');
    this.portalTrackingCard = this.methodCard('Portal Tracking');
    this.manualAttendanceCard = this.methodCard('Manual Attendance');
    this.biometricDeviceCard = this.methodCard('Biometric Device');
    this.hybridCard = this.methodCard('Hybrid (Biometric + Portal)');
    this.portalConfigTitle = this.attendanceSystemPanel.getByText('Portal Tracking Configuration');
    // Picking a method shows "Changing from: None to …"; it isn't saved until this is pressed.
    this.confirmSelectionButton = this.attendanceSystemPanel.getByRole('button', { name: 'Confirm Selection' });

    // Portal Tracking Configuration switches (no accessible names; each sits in a row with its title)
    this.portalSwitchTitles = [
      'Enable Face Verification',
      'Geo-fence Configuration',
      'Remote Work Configuration',
      'IP Restriction',
      'Reporting Authority Controls',
    ];
    this.addOfficeLocationButton = this.attendanceSystemPanel.getByRole('button', { name: 'Add Office Location' });
    this.addIpAddressButton = this.attendanceSystemPanel.getByRole('button', { name: 'Add IP Address' });
    this.ipDialog = page.getByRole('dialog', { name: 'Add IP Addresses' });
    this.ipInput = this.ipDialog.getByRole('textbox');
    this.addIpAddressesButton = this.ipDialog.getByRole('button', { name: 'Add IP Addresses' });

    // Shift Setup: shift cards + "Add New Shift" dialog
    this.shiftSetupPanel = page.getByRole('tabpanel', { name: 'Shift Setup' });
    this.addShiftButton = this.shiftSetupPanel.getByRole('button', { name: 'Add Shift' });
    this.shiftDialog = page.getByRole('dialog', { name: 'Add New Shift' });
    this.shiftNameInput = this.shiftDialog.getByPlaceholder('e.g., Morning Shift');
    this.shiftCodeInput = this.shiftDialog.getByPlaceholder('e.g., MS-S');
    // Comboboxes in dialog order: 0 Shift Type, 1 Break Type, then per rule row: Category, Working (hrs.), Mark as
    this.shiftCombos = this.shiftDialog.getByRole('combobox');
    this.shiftTypeSelect = this.shiftCombos.nth(0);
    this.breakTypeSelect = this.shiftCombos.nth(1);
    this.timeInputs = this.shiftDialog.locator('input[type=time]'); // 0 start, 1 end, 2 break start
    this.breakDurationInput = this.shiftDialog.getByPlaceholder('e.g., 60');
    this.breakEndInput = this.shiftDialog.getByPlaceholder('Auto-calculated');
    this.addRulesButton = this.shiftDialog.getByRole('button', { name: 'Add Rules' });
    this.ruleIntervalInput = this.shiftDialog.getByRole('spinbutton').nth(1); // 0 is break duration
    this.createShiftButton = this.shiftDialog.getByRole('button', { name: 'Create Shift' });

    // Break Setup: "Allow Users to Map Breaks" reveals Break Types Configuration
    this.breakSetupPanel = page.getByRole('tabpanel', { name: 'Break Setup' });
    this.allowMapBreaksSwitch = this.breakSetupPanel.getByRole('switch').first();
    this.addBreakTypeButton = this.breakSetupPanel.getByRole('button', { name: 'Add Break Type' });
    this.breakDialog = page.getByRole('dialog', { name: 'Add New Break Type' });
    this.breakTitleInput = this.breakDialog.getByPlaceholder('e.g., Lunch Break');
    this.breakIconInput = this.breakDialog.locator('input[type=file]');
    this.breakMaxMinutesInput = this.breakDialog.getByRole('spinbutton');
    this.submitBreakTypeButton = this.breakDialog.getByRole('button', { name: 'Add Break Type' });

    // Attendance Rules: defaults are kept; the required approval authority can load empty.
    this.attendanceRulesPanel = page.getByRole('tabpanel', { name: 'Attendance Rules' });
    this.discrepancyAuthoritySelect = this.attendanceRulesPanel
      .locator('div.space-y-2')
      .filter({ has: page.getByText('Discrepancy Approval Authority', { exact: false }) })
      .getByRole('combobox');

    // Leaves Setup: "Enable Paid Leaves" reveals Leave Types Configuration (a table)
    this.leavesSetupPanel = page.getByRole('tabpanel', { name: 'Leaves Setup' });
    this.enablePaidLeavesSwitch = this.leavesSetupPanel.getByRole('switch').first();
    // Named "Add Your First Leave Type" while no leave types exist.
    this.addLeaveTypeButton = this.leavesSetupPanel.getByRole('button', { name: /^Add (Your First )?Leave Type$/ });
    this.leaveDialog = page.getByRole('dialog', { name: 'Add New Leave Type' });
    this.leaveNameInput = this.leaveDialog.getByPlaceholder('e.g., Annual Leave');
    this.leaveCodeInput = this.leaveDialog.getByPlaceholder('e.g., AL');
    this.leaveDescriptionInput = this.leaveDialog.getByPlaceholder('Leave type description');
    this.leavesPerYearInput = this.leaveDialog.getByPlaceholder('e.g., 15');
    this.leavesPerInstanceInput = this.leaveDialog.getByPlaceholder('e.g., 5');
    this.leavesPerMonthInput = this.leaveDialog.getByPlaceholder('e.g., 3');
    this.allEmployeesCheckbox = this.leaveDialog.getByRole('checkbox', { name: 'All Employees' });
    this.approvalLevelSelect = this.leaveDialog.getByRole('combobox');
    this.submitLeaveTypeButton = this.leaveDialog.getByRole('button', { name: 'Add Leave Type' });
    this.completeAttendanceSettingsButton = page.getByRole('button', { name: 'Complete Attendance Settings' });
    // Next stage: Finance Setup, opening on Fiscal Year Setup
    this.fiscalYearConfigurationTitle = page.getByText('Fiscal Year Configuration');

    this.saveAndContinueButton = page.getByRole('button', { name: 'Save & Continue' });
  }

  /** Saves Attendance Rules (defaults) and moves to Leaves Setup. */
  async saveAttendanceRules() {
    await expect(this.attendanceRulesTab).toHaveAttribute('aria-selected', 'true');
    await expect(this.discrepancyAuthoritySelect).toBeVisible();
    // Required field; pick one if it loaded empty, otherwise Save & Continue does nothing.
    if (!(await this.discrepancyAuthoritySelect.innerText()).trim()) {
      await this.choose(this.discrepancyAuthoritySelect, 'HR Only');
    }
    await this.saveAndContinueButton.click();
    await expect(this.leavesSetupTab).toHaveAttribute('aria-selected', 'true', { timeout: 30_000 });
  }

  async enablePaidLeaves() {
    if ((await this.enablePaidLeavesSwitch.getAttribute('aria-checked')) !== 'true')
      await this.enablePaidLeavesSwitch.click();
    await expect(this.enablePaidLeavesSwitch).toHaveAttribute('aria-checked', 'true');
    await expect(this.addLeaveTypeButton).toBeVisible();
  }

  /** Saves every Attendance Settings tab and moves to Finance Setup (Fiscal Year Setup). */
  async completeAttendanceSettings() {
    await this.completeAttendanceSettingsButton.click();
    await expect(this.fiscalYearConfigurationTitle).toBeVisible({ timeout: 30_000 });
  }

  /** @param {string} name */
  leaveRow(name) {
    return this.leavesSetupPanel.getByRole('row').filter({ has: this.page.getByRole('cell', { name, exact: true }) });
  }

  /**
   * @param {{ name: string, code: string, description: string, perYear: string,
   *   perInstance: string, perMonth: string, approval: string }} leave
   */
  async addLeaveType(leave) {
    await this.addLeaveTypeButton.click();
    await expect(this.leaveDialog).toBeVisible();
    await this.leaveNameInput.fill(leave.name);
    await this.leaveCodeInput.fill(leave.code);
    await this.leaveDescriptionInput.fill(leave.description);
    await this.leavesPerYearInput.fill(leave.perYear);
    await this.leavesPerInstanceInput.fill(leave.perInstance);
    await this.leavesPerMonthInput.fill(leave.perMonth);
    await this.allEmployeesCheckbox.check();
    await this.choose(this.approvalLevelSelect, leave.approval);
    await this.submitLeaveTypeButton.click();
    await expect(this.leaveDialog).toBeHidden({ timeout: 30_000 });
  }

  /** @param {string} name */
  breakCard(name) {
    return this.breakSetupPanel
      .locator('div')
      .filter({ has: this.page.getByRole('heading', { name, exact: true, level: 3 }) })
      .filter({ has: this.page.getByRole('button', { name: 'Edit' }) })
      .last();
  }

  async enableBreakMapping() {
    if ((await this.allowMapBreaksSwitch.getAttribute('aria-checked')) !== 'true')
      await this.allowMapBreaksSwitch.click();
    await expect(this.allowMapBreaksSwitch).toHaveAttribute('aria-checked', 'true');
    await expect(this.addBreakTypeButton).toBeVisible();
  }

  /**
   * Adds a break type (Paid and Active keep their defaults: on).
   * @param {{ title: string, iconPath: string, maxMinutes: string }} breakType
   */
  async addBreakType({ title, iconPath, maxMinutes }) {
    await this.addBreakTypeButton.click();
    await expect(this.breakDialog).toBeVisible();
    await this.breakTitleInput.fill(title);
    await this.breakIconInput.setInputFiles(iconPath);
    await expect(this.breakDialog.getByText('Icon ready to upload')).toBeVisible();
    await this.breakMaxMinutesInput.fill(maxMinutes);
    await this.submitBreakTypeButton.click();
    await expect(this.breakDialog).toBeHidden({ timeout: 30_000 });
  }

  /** Saves Break Setup and moves to Attendance Rules. */
  async saveBreakSetup() {
    await this.saveAndContinueButton.click();
    await expect(this.attendanceRulesTab).toHaveAttribute('aria-selected', 'true', { timeout: 30_000 });
  }

  /** @param {string} name */
  shiftCard(name) {
    return this.shiftSetupPanel
      .locator('div')
      .filter({ has: this.page.getByRole('heading', { name, exact: true, level: 3 }) })
      .filter({ has: this.page.getByRole('button', { name: 'Edit' }) })
      .last();
  }

  /**
   * Fills and submits the Add New Shift dialog.
   * @param {{
   *   name: string, code: string, type: string, start: string, end: string, offDays: string[],
   *   breakType: string, breakMinutes: string, breakStart: string, breakEnd: string,
   *   rule?: { category: string, intervalMinutes: string, working: string, markAs: string },
   * }} shift times are 24h "HH:MM"; breakEnd is the expected auto value (e.g. "7:00 PM")
   */
  async addShift(shift) {
    await this.addShiftButton.click();
    await expect(this.shiftDialog).toBeVisible();

    await this.shiftNameInput.fill(shift.name);
    await this.shiftCodeInput.fill(shift.code);
    await this.choose(this.shiftTypeSelect, shift.type);
    await this.timeInputs.nth(0).fill(shift.start);
    await this.timeInputs.nth(1).fill(shift.end);

    // Each selected off day adds a rule row, defaulting to "Every Week".
    for (const day of shift.offDays) {
      await this.shiftDialog.getByRole('button', { name: day, exact: true }).click();
      await expect(this.shiftDialog.getByText(`Off every week on ${day}.`)).toBeVisible();
    }

    await this.choose(this.breakTypeSelect, shift.breakType);
    await this.breakDurationInput.fill(shift.breakMinutes);
    await this.timeInputs.nth(2).fill(shift.breakStart);
    await expect(this.breakEndInput).toHaveValue(shift.breakEnd);

    if (shift.rule) {
      await this.addRulesButton.click();
      await this.choose(this.shiftCombos.nth(2), shift.rule.category);
      await this.ruleIntervalInput.fill(shift.rule.intervalMinutes);
      await this.choose(this.shiftCombos.nth(3), shift.rule.working);
      await this.choose(this.shiftCombos.nth(4), shift.rule.markAs);
    }

    await this.createShiftButton.click();
    await expect(this.shiftDialog).toBeHidden();
  }

  /** Saves Shift Setup and moves to Break Setup. */
  async saveShiftSetup() {
    await this.saveAndContinueButton.click();
    await expect(this.breakSetupTab).toHaveAttribute('aria-selected', 'true', { timeout: 30_000 });
  }

  /** @param {string} name */
  methodCard(name) {
    return this.attendanceSystemPanel
      .getByRole('button')
      .filter({ has: this.page.getByRole('heading', { name, exact: true, level: 3 }) });
  }

  /** @param {string} title e.g. 'IP Restriction' */
  configSwitch(title) {
    return this.attendanceSystemPanel
      .locator('div.flex.items-center.justify-between')
      .filter({ has: this.page.getByText(title, { exact: true }) })
      .getByRole('switch');
  }

  /**
   * Picks a tracking method and presses Confirm Selection, which saves it.
   * Returns false when Confirm Selection never shows: new companies show Portal Tracking
   * as Active by default although nothing is saved (no Check-In until it is).
   * @param {import('@playwright/test').Locator} card
   * @returns {Promise<boolean>} whether the method was saved here
   */
  async selectMethod(card) {
    await card.click();
    const shown = await this.confirmSelectionButton.waitFor({ timeout: 10_000 }).then(
      () => true,
      () => false,
    );
    if (!shown) return false;
    await this.confirmSelectionButton.click();
    await expect(this.confirmSelectionButton).toBeHidden({ timeout: 30_000 });
    await expect(card).toContainText('Active');
    return true;
  }

  /** @param {string} title */
  async enableSwitch(title) {
    const toggle = this.configSwitch(title);
    if ((await toggle.getAttribute('aria-checked')) !== 'true') await toggle.click();
    await expect(toggle).toHaveAttribute('aria-checked', 'true');
  }

  /** @param {string[]} ips */
  async addIpAddresses(ips) {
    await this.addIpAddressButton.click();
    await expect(this.ipDialog).toBeVisible();
    await this.ipInput.fill(ips.join(', '));
    await this.addIpAddressesButton.click();
    await expect(this.ipDialog).toBeHidden();
    for (const ip of ips) await expect(this.attendanceSystemPanel.getByText(ip, { exact: true })).toBeVisible();
  }

  async expectAttendanceSystemLoaded() {
    await expect(this.attendanceSystemTab).toHaveAttribute('aria-selected', 'true');
    await expect(this.trackingMethodTitle).toBeVisible();
    // Later sub-tabs stay locked until the previous one is saved.
    await expect(this.shiftSetupTab).toBeDisabled();
  }

  /** @param {import('@playwright/test').Locator} card */
  async expectActiveMethod(card) {
    await expect(card).toContainText('Active');
  }

  /** Saves Attendance System and moves to Shift Setup. */
  async saveAttendanceSystem() {
    await this.saveAndContinueButton.click();
    await expect(this.shiftSetupTab).toHaveAttribute('aria-selected', 'true', { timeout: 30_000 });
  }
}
