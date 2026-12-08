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
  }

  async goto() {
    await this.gotoWithRetry('/attendanceconfiguration', this.tab('Attendance System'), { readyTimeout: 45_000 });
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

  /** @param {string} name leave type name, e.g. 'Marriage Leave' */
  leaveRow(name) {
    return this.leaveRows.filter({ has: this.page.getByRole('cell', { name, exact: true }) });
  }
}
