// @ts-check
import { expect } from '@playwright/test';
import { AppPage } from '../../AppPage.js';

/**
 * @typedef {'Attendance System' | 'Shift Setup' | 'Break Setup' | 'Attendance Rules' | 'Leaves Setup' | 'Company Holidays'} AttendanceTab
 */

/**
 * Manage Company › Attendance › Attendance Configuration (/attendanceconfiguration).
 * The same settings onboarding saves, in six tabs. Switching tabs only loads data.
 */
export class AttendanceConfigurationPage extends AppPage {
  /**
   * @param {import('@playwright/test').Page} page
   * @param {string} userName
   */
  constructor(page, userName) {
    super(page, userName);

    // Below every tab (not clicked by tests: they change data)
    this.restoreDefaultsButton = page.getByRole('button', { name: 'Restore to Defaults' });
    this.saveSettingsButton = page.getByRole('button', { name: 'Save Settings' });

    // Attendance System
    this.trackingMethodTitle = this.panel('Attendance System').getByText('Select Attendance Tracking Method');
    this.defaultMethodNote = this.panel('Attendance System').getByText('Default Method:');

    // Shift Setup
    this.shiftTypeConfigurationTitle = this.panel('Shift Setup').getByText('Shift Type Configuration');
    this.addShiftButton = this.panel('Shift Setup').getByRole('button', { name: 'Add Shift' });

    // Break Setup
    this.addBreakTypeButton = this.panel('Break Setup').getByRole('button', { name: 'Add Break Type' });
    this.downloadSoftwareButton = this.panel('Break Setup').getByRole('button', { name: 'Download Software' });

    // Leaves Setup
    this.addLeaveTypeButton = this.panel('Leaves Setup').getByRole('button', {
      name: /^Add (Your First )?Leave Type$/,
    });
    this.leaveRows = this.panel('Leaves Setup').getByRole('rowgroup').last().getByRole('row');

    // Company Holidays
    this.holidayCalendarTitle = this.panel('Company Holidays').getByText('Holiday Calendar');
    this.addHolidayButton = this.panel('Company Holidays').getByRole('button', { name: 'Add Holiday', exact: true });
    this.noHolidaysText = this.panel('Company Holidays').getByText('No holidays configured yet');
    this.addFirstHolidayButton = this.panel('Company Holidays').getByRole('button', { name: 'Add First Holiday' });
    this.holidayRows = this.panel('Company Holidays').getByRole('rowgroup').last().getByRole('row');

    // Add New Holiday / Edit Holiday dialog (same fields)
    this.holidayDialog = page.getByRole('dialog', { name: /^(Add New|Edit) Holiday$/ });
    this.holidayNameInput = this.holidayDialog.getByPlaceholder('e.g., Independence Day');
    this.holidayFromInput = this.holidayDialog.locator('input[type=date]').nth(0);
    this.holidayToInput = this.holidayDialog.locator('input[type=date]').nth(1);
    this.holidayTypeSelect = this.holidayDialog.getByRole('combobox');
    this.holidayNotesInput = this.holidayDialog.getByPlaceholder('Additional notes about this holiday');
    this.submitHolidayButton = this.holidayDialog.getByRole('button', { name: /^(Add|Update) Holiday$/ });
    this.deleteHolidayDialog = page.getByRole('dialog', { name: 'Confirm Deletion' });

    // Add New Shift / Edit Shift dialog (same fields)
    this.shiftDialog = page.getByRole('dialog', { name: /^(Add New|Edit) Shift$/ });
    this.shiftNameInput = this.shiftDialog.getByPlaceholder('e.g., Morning Shift');
    this.shiftCodeInput = this.shiftDialog.getByPlaceholder('e.g., MS-S');
    // Comboboxes in dialog order: 0 Shift Type, 1 Break Type (then attendance rule rows)
    this.shiftTypeSelect = this.shiftDialog.getByRole('combobox').nth(0);
    this.breakTypeSelect = this.shiftDialog.getByRole('combobox').nth(1);
    // Time inputs: 0 shift start, 1 shift end, 2 break start
    this.shiftTimeInputs = this.shiftDialog.locator('input[type=time]');
    this.breakDurationInput = this.shiftDialog.getByPlaceholder('e.g., 60');
    this.breakEndInput = this.shiftDialog.getByPlaceholder('Auto-calculated');
    this.submitShiftButton = this.shiftDialog.getByRole('button', { name: /^(Create|Update) Shift$/ });
    this.deleteShiftDialog = page.getByRole('alertdialog', { name: 'Delete Shift' });

    // Add New Break Type / Edit Break Type dialog (same fields). The API builds a code from the
    // title and rejects codes over 20 characters, so keep titles short.
    this.breakDialog = page.getByRole('dialog', { name: /^(Add New|Edit) Break Type$/ });
    this.breakTitleInput = this.breakDialog.getByPlaceholder('e.g., Lunch Break');
    this.breakIconInput = this.breakDialog.locator('input[type=file]');
    this.breakAllowanceInput = this.breakDialog.getByRole('spinbutton');
    this.submitBreakButton = this.breakDialog.getByRole('button', { name: /^(Add|Update) Break Type$/ });
    this.deleteBreakDialog = page.getByRole('alertdialog', { name: 'Delete Break Category' });

    // Add New Leave Type / Edit Leave Type dialog (same fields); row actions are View, Edit, Delete
    this.leaveDialog = page.getByRole('dialog', { name: /^(Add New|Edit) Leave Type$/ });
    this.leaveNameInput = this.leaveDialog.getByPlaceholder('e.g., Annual Leave');
    this.leaveCodeInput = this.leaveDialog.getByPlaceholder('e.g., AL');
    this.leaveDescriptionInput = this.leaveDialog.getByPlaceholder('Leave type description');
    this.leavesPerYearInput = this.leaveDialog.getByPlaceholder('e.g., 15');
    this.leavesPerInstanceInput = this.leaveDialog.getByPlaceholder('e.g., 5');
    this.leavesPerMonthInput = this.leaveDialog.getByPlaceholder('e.g., 3');
    this.leaveAllEmployeesCheckbox = this.leaveDialog.getByRole('checkbox', { name: 'All Employees' });
    this.leaveApprovalSelect = this.leaveDialog.getByRole('combobox').last();
    this.submitLeaveButton = this.leaveDialog.getByRole('button', { name: /^(Add|Update) Leave Type$/ });
    this.deleteLeaveDialog = page.getByRole('dialog', { name: 'Delete Leave Type' });
  }

  /** @param {string} [origin] company origin; defaults to the project's baseURL */
  async goto(origin = '') {
    await this.gotoWithRetry(`${origin}/attendanceconfiguration`, this.tab('Attendance System'), {
      readyTimeout: 45_000,
    });
  }

  /** @param {AttendanceTab} name */
  tab(name) {
    return this.page.getByRole('tab', { name, exact: true });
  }

  /** @param {AttendanceTab} name */
  panel(name) {
    return this.page.getByRole('tabpanel', { name });
  }

  /** @param {AttendanceTab} name */
  async openTab(name) {
    await this.tab(name).click();
    await expect(this.tab(name)).toHaveAttribute('aria-selected', 'true');
  }

  /**
   * Tracking method card on Attendance System; shows "Active" when it's the saved method.
   * @param {string} label e.g. 'Portal Tracking'
   */
  methodCard(label) {
    return this.panel('Attendance System')
      .getByRole('button')
      .filter({ has: this.page.getByRole('heading', { name: label, exact: true, level: 3 }) });
  }

  /**
   * Saves a tracking method unless it is already the Active one (Confirm Selection changes data).
   * @param {string} label e.g. 'Portal Tracking'
   */
  async saveTrackingMethod(label) {
    const card = this.methodCard(label);
    await expect(card).toBeVisible();
    if ((await card.innerText()).includes('Active')) return;
    await card.click();
    const confirm = this.panel('Attendance System').getByRole('button', { name: 'Confirm Selection' });
    await confirm.click();
    await expect(confirm).toBeHidden({ timeout: 30_000 });
    await expect(card).toContainText('Active');
  }

  /**
   * Shift or break type card: the innermost block holding its title and Edit button.
   * @param {'Shift Setup' | 'Break Setup'} tab
   * @param {string} title
   */
  card(tab, title) {
    return this.panel(tab)
      .locator('div')
      .filter({ has: this.page.getByRole('heading', { name: title, exact: true, level: 3 }) })
      .filter({ has: this.page.getByRole('button', { name: 'Edit' }) })
      .last();
  }

  /** @param {'Shift Setup' | 'Break Setup'} tab */
  cards(tab) {
    return this.panel(tab).getByRole('button', { name: 'Edit' });
  }

  /**
   * The switch next to a setting title. Switches have no accessible name, so this finds the
   * innermost block holding both the title and one switch.
   * @param {AttendanceTab} tab
   * @param {string} title e.g. 'Allow Backdated Leave for Half-Day'
   */
  settingSwitch(tab, title) {
    return this.#field(tab, title, 'switch').getByRole('switch');
  }

  /**
   * Number field under its label, e.g. 'Max Hours Leniency (Global)'.
   * @param {AttendanceTab} tab
   * @param {string} label
   */
  numberField(tab, label) {
    return this.#field(tab, label, 'spinbutton').getByRole('spinbutton');
  }

  /**
   * Dropdown under its label, e.g. 'Discrepancy Approval Authority'.
   * @param {AttendanceTab} tab
   * @param {string} label
   */
  dropdown(tab, label) {
    return this.#field(tab, label, 'combobox').getByRole('combobox');
  }

  /**
   * @param {AttendanceTab} tab
   * @param {string} label
   * @param {'switch' | 'spinbutton' | 'combobox'} role
   */
  #field(tab, label, role) {
    return (
      this.panel(tab)
        .locator('div')
        // Not exact: required labels end in " *".
        .filter({ has: this.page.getByText(label) })
        .filter({ has: this.page.getByRole(role) })
        .last()
    );
  }

  /** @param {string} name holiday name (the first cell shows it with the notes below) */
  holidayRow(name) {
    return this.holidayRows.filter({ has: this.page.getByText(name, { exact: true }) });
  }

  /**
   * Paid Holiday / Active Status / Notice switch in the holiday dialog (no accessible names).
   * @param {'Paid Holiday' | 'Active Status' | 'Send automated notice to employees'} label
   */
  holidaySwitch(label) {
    return this.#dialogSwitch(this.holidayDialog, label);
  }

  /** @param {'Is Paid Break' | 'Active'} label */
  breakSwitch(label) {
    return this.#dialogSwitch(this.breakDialog, label);
  }

  /** @param {import('@playwright/test').Locator} dialog @param {string} label */
  #dialogSwitch(dialog, label) {
    return dialog
      .locator('div')
      .filter({ has: this.page.getByText(label, { exact: true }) })
      .filter({ has: this.page.getByRole('switch') })
      .last()
      .getByRole('switch');
  }

  /**
   * @param {import('@playwright/test').Locator} toggle
   * @param {boolean} on
   */
  async setSwitch(toggle, on) {
    if ((await toggle.getAttribute('aria-checked')) !== String(on)) await toggle.click();
    await expect(toggle).toHaveAttribute('aria-checked', String(on));
  }

  /**
   * Fills the Add/Edit Holiday dialog and submits it. Audience stays "All Employees";
   * the notice to employees is always left off.
   * @param {{ name: string, from: string, to: string, type: string, paid: boolean, notes?: string }} holiday
   *   dates as YYYY-MM-DD
   */
  async fillAndSubmitHoliday({ name, from, to, type, paid, notes = '' }) {
    await expect(this.holidayDialog).toBeVisible();
    await this.holidayNameInput.fill(name);
    await this.holidayFromInput.fill(from);
    await this.holidayToInput.fill(to);
    await this.choose(this.holidayTypeSelect, type);
    await this.setSwitch(this.holidaySwitch('Paid Holiday'), paid);
    await expect(this.holidaySwitch('Send automated notice to employees')).toHaveAttribute('aria-checked', 'false');
    await this.holidayNotesInput.fill(notes);
    await this.submitHolidayButton.click();
    await expect(this.holidayDialog).toBeHidden({ timeout: 30_000 });
  }

  /** @param {Parameters<AttendanceConfigurationPage['fillAndSubmitHoliday']>[0]} holiday */
  async addHoliday(holiday) {
    await this.panel('Company Holidays')
      .getByRole('button', { name: /^Add (First )?Holiday$/ })
      .click();
    await expect(this.holidayDialog).toHaveAccessibleName('Add New Holiday');
    await this.fillAndSubmitHoliday(holiday);
  }

  /**
   * @param {string} currentName
   * @param {Parameters<AttendanceConfigurationPage['fillAndSubmitHoliday']>[0]} changes
   */
  async editHoliday(currentName, changes) {
    // Row actions are icon buttons: Edit, then Delete.
    await this.holidayRow(currentName).getByRole('button').first().click();
    await expect(this.holidayDialog).toHaveAccessibleName('Edit Holiday');
    await expect(this.holidayNameInput).toHaveValue(currentName);
    await this.fillAndSubmitHoliday(changes);
  }

  /** @param {string} name */
  async deleteHoliday(name) {
    await this.holidayRow(name).getByRole('button').last().click();
    await expect(this.deleteHolidayDialog).toContainText(`Would you like to delete ${name} from holidays?`);
    await this.deleteHolidayDialog.getByRole('button', { name: 'Yes, Delete' }).click();
    await expect(this.deleteHolidayDialog).toBeHidden({ timeout: 30_000 });
  }

  /** @param {string} day e.g. 'Sunday' */
  shiftDayButton(day) {
    return this.shiftDialog.getByRole('button', { name: day, exact: true });
  }

  /**
   * Fills the Add/Edit Shift dialog and submits it. Off days in `toggleDays` are clicked
   * (on if off, off if on); each selected day keeps its default "Every Week" rule.
   * @param {{ name: string, code: string, type: string, start: string, end: string,
   *   toggleDays: string[], breakMinutes: string, breakStart: string, breakEnd: string }} shift
   *   times 24h "HH:MM"; breakEnd is the auto value the dialog should show, e.g. "2:30 PM"
   */
  async fillAndSubmitShift(shift) {
    await expect(this.shiftDialog).toBeVisible();
    await this.shiftNameInput.fill(shift.name);
    await this.shiftCodeInput.fill(shift.code);
    await this.choose(this.shiftTypeSelect, shift.type);
    await this.shiftTimeInputs.nth(0).fill(shift.start);
    await this.shiftTimeInputs.nth(1).fill(shift.end);
    for (const day of shift.toggleDays) await this.shiftDayButton(day).click();
    await this.breakDurationInput.fill(shift.breakMinutes);
    await this.shiftTimeInputs.nth(2).fill(shift.breakStart);
    await expect(this.breakEndInput).toHaveValue(shift.breakEnd);
    await this.submitShiftButton.click();
    await expect(this.shiftDialog).toBeHidden({ timeout: 30_000 });
  }

  /** @param {Parameters<AttendanceConfigurationPage['fillAndSubmitShift']>[0]} shift */
  async addShift(shift) {
    await this.addShiftButton.click();
    await expect(this.shiftDialog).toHaveAccessibleName('Add New Shift');
    await this.fillAndSubmitShift(shift);
  }

  /**
   * @param {string} currentName
   * @param {Parameters<AttendanceConfigurationPage['fillAndSubmitShift']>[0]} changes
   */
  async editShift(currentName, changes) {
    await this.card('Shift Setup', currentName).getByRole('button', { name: 'Edit' }).click();
    await expect(this.shiftDialog).toHaveAccessibleName('Edit Shift');
    await expect(this.shiftNameInput).toHaveValue(currentName);
    await this.fillAndSubmitShift(changes);
  }

  /** @param {string} name */
  async deleteShift(name) {
    await this.card('Shift Setup', name).getByRole('button', { name: 'Delete' }).click();
    await expect(this.deleteShiftDialog).toContainText(`Are you sure you want to delete ${name}?`);
    await this.deleteShiftDialog.getByRole('button', { name: 'Delete', exact: true }).click();
    await expect(this.deleteShiftDialog).toBeHidden({ timeout: 30_000 });
  }

  /**
   * Fills the Add/Edit Break Type dialog and submits it. The icon is only uploaded when given
   * (editing keeps the current one).
   * @param {{ title: string, maxMinutes: string, paid: boolean, active: boolean, icon?: string }} breakType
   */
  async fillAndSubmitBreakType(breakType) {
    await expect(this.breakDialog).toBeVisible();
    await this.breakTitleInput.fill(breakType.title);
    if (breakType.icon) await this.breakIconInput.setInputFiles(breakType.icon);
    await this.breakAllowanceInput.fill(breakType.maxMinutes);
    await this.setSwitch(this.breakSwitch('Is Paid Break'), breakType.paid);
    await this.setSwitch(this.breakSwitch('Active'), breakType.active);
    await this.submitBreakButton.click();
    await expect(this.breakDialog).toBeHidden({ timeout: 30_000 });
  }

  /** @param {Parameters<AttendanceConfigurationPage['fillAndSubmitBreakType']>[0]} breakType */
  async addBreakType(breakType) {
    await this.addBreakTypeButton.click();
    await expect(this.breakDialog).toHaveAccessibleName('Add New Break Type');
    await this.fillAndSubmitBreakType(breakType);
  }

  /**
   * @param {string} currentTitle
   * @param {Parameters<AttendanceConfigurationPage['fillAndSubmitBreakType']>[0]} changes
   */
  async editBreakType(currentTitle, changes) {
    await this.card('Break Setup', currentTitle).getByRole('button', { name: 'Edit' }).click();
    await expect(this.breakDialog).toHaveAccessibleName('Edit Break Type');
    await expect(this.breakTitleInput).toHaveValue(currentTitle);
    await this.fillAndSubmitBreakType(changes);
  }

  /** Opens the delete confirmation for a break type (confirm with confirmBreakTypeDelete). @param {string} title */
  async openBreakTypeDelete(title) {
    await this.card('Break Setup', title).getByRole('button', { name: 'Delete' }).click();
    await expect(this.deleteBreakDialog).toBeVisible();
  }

  async confirmBreakTypeDelete() {
    await this.deleteBreakDialog.getByRole('button', { name: 'Delete', exact: true }).click();
    await expect(this.deleteBreakDialog).toBeHidden({ timeout: 30_000 });
  }

  /**
   * Fills the Add/Edit Leave Type dialog and submits it (other settings keep their defaults).
   * @param {{ name: string, code: string, description: string, perYear: string,
   *   perInstance: string, perMonth: string, approval: string }} leave
   */
  async fillAndSubmitLeaveType(leave) {
    await expect(this.leaveDialog).toBeVisible();
    await this.leaveNameInput.fill(leave.name);
    await this.leaveCodeInput.fill(leave.code);
    await this.leaveDescriptionInput.fill(leave.description);
    await this.leavesPerYearInput.fill(leave.perYear);
    await this.leavesPerInstanceInput.fill(leave.perInstance);
    await this.leavesPerMonthInput.fill(leave.perMonth);
    await this.leaveAllEmployeesCheckbox.check();
    await this.choose(this.leaveApprovalSelect, leave.approval);
    await this.submitLeaveButton.click();
    await expect(this.leaveDialog).toBeHidden({ timeout: 30_000 });
  }

  /** @param {Parameters<AttendanceConfigurationPage['fillAndSubmitLeaveType']>[0]} leave */
  async addLeaveType(leave) {
    await this.addLeaveTypeButton.click();
    await expect(this.leaveDialog).toHaveAccessibleName('Add New Leave Type');
    await this.fillAndSubmitLeaveType(leave);
  }

  /**
   * Opens the View dialog of a leave type (title "<name> <code>").
   * @param {string} name
   */
  async viewLeaveType(name) {
    await this.leaveRow(name).getByRole('button').nth(0).click();
    const dialog = this.page
      .getByRole('dialog')
      .filter({ has: this.page.getByRole('heading', { name: 'Basic Details' }) });
    await expect(dialog).toBeVisible();
    return dialog;
  }

  /**
   * @param {string} currentName
   * @param {Parameters<AttendanceConfigurationPage['fillAndSubmitLeaveType']>[0]} changes
   */
  async editLeaveType(currentName, changes) {
    await this.leaveRow(currentName).getByRole('button').nth(1).click();
    await expect(this.leaveDialog).toHaveAccessibleName('Edit Leave Type');
    await expect(this.leaveNameInput).toHaveValue(currentName);
    await this.fillAndSubmitLeaveType(changes);
  }

  /** @param {string} name */
  async deleteLeaveType(name) {
    await this.leaveRow(name).getByRole('button').nth(2).click();
    await expect(this.deleteLeaveDialog).toContainText(name);
    await this.deleteLeaveDialog.getByRole('button', { name: 'Yes, Delete' }).click();
    await expect(this.deleteLeaveDialog).toBeHidden({ timeout: 30_000 });
  }

  /** @param {string} name leave type name, e.g. 'Marriage Leave' */
  leaveRow(name) {
    return this.leaveRows.filter({ has: this.page.getByRole('cell', { name, exact: true }) });
  }
}
