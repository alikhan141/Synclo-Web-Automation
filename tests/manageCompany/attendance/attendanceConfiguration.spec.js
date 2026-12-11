// @ts-check
import { test, expect } from '../../../support/fixtures.js';
import { checkKnownBug } from '../../../support/knownBugs.js';

// Manage Company › Attendance › Attendance Configuration. Every tab is checked against the
// settings saved in the API (by onboarding). Read-only: no Add, Edit, Delete, Save or Restore clicks.

/** 9 → "9h 0m", 8.5 → "8h 30m" */
const duration = (/** @type {number} */ hours) => `${Math.floor(hours)}h ${Math.round((hours % 1) * 60)}m`;

/**
 * "Code: GEN01" on a card, where label and value are separate elements (no space between them in the text).
 * @param {string} label
 * @param {string} value
 */
const labelled = (label, value) => new RegExp(`${label}:\\s*${String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`);

/** API value of Discrepancy Approval Authority → the option the dropdown shows. */
// discrepancyApprovalLevel is saved as a code (older companies) or as the label itself (new signups).
const APPROVAL_AUTHORITY = { HR: 'HR Only' };
const APPROVAL_LABELS = ['Reporting Authority Only', 'Reporting Authority then HR', 'HR Only'];

test('attendance configuration shows the saved tracking method, shifts, breaks, rules, leaves and holidays', async ({
  api,
  attendanceConfiguration: att,
}) => {
  const [
    config,
    methods,
    shifts,
    shiftTypes,
    breakConfig,
    breakTypes,
    rules,
    leaveConfig,
    leaveTypes,
    accruals,
    holidays,
  ] = await Promise.all([
    api.attendanceConfig(),
    api.trackingMethods(),
    api.shifts(),
    api.shiftTypes(),
    api.breakConfig(),
    api.breakCategories(),
    api.attendanceRules(),
    api.leaveConfiguration(),
    api.leaveTypes(),
    api.accrualMethods(),
    api.holidays(),
  ]);

  await att.goto();

  await test.step('Attendance System marks the saved tracking method as Active', async () => {
    await expect(att.tab('Attendance System')).toHaveAttribute('aria-selected', 'true');
    await expect(att.trackingMethodTitle).toBeVisible();
    await expect(att.defaultMethodNote).toBeVisible();

    // Without a saved method the header has no Check-In (onboarding must press Confirm Selection).
    expect(config.trackingMethodId, 'attendanceconfig.trackingMethodId (tracking method saved)').not.toBeNull();
    for (const method of methods) {
      const card = att.methodCard(method.label);
      await expect(card, method.label).toBeVisible();
      if (method.trackingMethodId === config.trackingMethodId) await expect(card).toContainText('Active');
      else await expect(card).not.toContainText('Active');
    }
    await checkKnownBug({ ticket: null, summary: 'Hybrid tracking method card shows leaked code text' }, async () =>
      expect(att.methodCard('Hybrid (Biometric + Portal)')).not.toContainText('description:'),
    );
    await expect(att.saveSettingsButton).toBeEnabled();
    await expect(att.restoreDefaultsButton).toBeEnabled();
  });

  await test.step('Shift Setup lists every shift with code, type, timings and off days', async () => {
    await att.openTab('Shift Setup');
    await expect(att.shiftTypeConfigurationTitle).toBeVisible();
    await expect(att.addShiftButton).toBeEnabled();
    // 10 per page
    await expect(att.cards('Shift Setup')).toHaveCount(Math.min(shifts.length, 10));
    for (const shift of shifts.slice(0, 10)) {
      const name = shift.name.trim();
      const card = att.card('Shift Setup', name);
      const type = shiftTypes.find((/** @type {any} */ t) => t.id === shift.shiftTypeId)?.name;
      await expect(card, name).toContainText(shift.isActive ? 'Active' : 'Inactive');
      await expect(card, name).toContainText(labelled('Code', shift.code));
      await expect(card, name).toContainText(labelled('Type', type));
      await expect(card, name).toContainText(labelled('Timings', `${shift.startTime} - ${shift.endTime}`));
      await expect(card, name).toContainText(labelled('Duration', duration(shift.workingHours)));
      await expect(card, name).toContainText(labelled('Off Days', shift.offDays.join(', ')));
    }
  });

  await test.step('Break Setup shows the break mapping, break types and system break settings', async () => {
    await att.openTab('Break Setup');
    const checked = (/** @type {boolean} */ on) => String(!!on);
    await expect(att.settingSwitch('Break Setup', 'Allow Users to Map Breaks')).toHaveAttribute(
      'aria-checked',
      checked(breakConfig.allowUsersToMapBreaks),
    );
    await expect(att.addBreakTypeButton).toBeEnabled();

    for (const breakType of breakTypes) {
      const check = async () => {
        const card = att.card('Break Setup', breakType.name);
        await expect(card, breakType.name).toContainText(`Max: ${breakType.maxAllowanceMinutes} mins`);
        await expect(card, breakType.name).toContainText(breakType.isActive ? 'Active' : 'Inactive');
      };
      if (breakType.isActive) await check();
      else
        await checkKnownBug({ ticket: null, summary: `Inactive break type "${breakType.name}" is not listed` }, check);
    }

    await expect(att.settingSwitch('Break Setup', 'Enable System-Generated Breaks')).toHaveAttribute(
      'aria-checked',
      checked(breakConfig.systemBreakEnabled),
    );
    if (breakConfig.systemBreakEnabled) {
      await expect(att.numberField('Break Setup', 'Inactivity Threshold (minutes)')).toHaveValue(
        String(breakConfig.inactivityThresholdMinutes),
      );
      await expect(att.numberField('Break Setup', 'Mark Break Threshold After Inactivity (seconds)')).toHaveValue(
        String(breakConfig.inactivityBreakMappingDelaySeconds),
      );
      await expect(att.numberField('Break Setup', 'Minimum System Break Duration to Log (minutes)')).toHaveValue(
        String(breakConfig.minSystemBreakDurationToLogMinutes),
      );
      await expect(
        att.settingSwitch('Break Setup', 'Allow User Wise Decision for System Generated Breaks'),
      ).toHaveAttribute('aria-checked', checked(breakConfig.allowUserWiseBreakDecision));
    }
    await expect(att.downloadSoftwareButton).toBeEnabled();
  });

  await test.step('Attendance Rules shows every saved rule', async () => {
    await att.openTab('Attendance Rules');
    /** @type {[string, boolean][]} switch title → saved value */
    const switches = [
      ['Late Check-In/Early Check-Out Converts to Unpaid Leave', rules.lateToUnpaidLeaveEnabled],
      ['Allow Backdated Leave for Half-Day', rules.allowBackdatedLeaveForHalfDay],
      ['Allow Backdated Leave for Full-Day Absence', rules.allowBackdatedLeaveForFullDay],
      ['Manual Adjustment of Attendance for HR', rules.manualAdjustmentEnabled],
      ['Employees Can Apply for Discrepancy Approvals', rules.employeeDiscrepancyEnabled],
      ['Require Approval for Discrepancy Requests', rules.discrepancyApprovalRequired],
      ['Auto-Approve Minor Discrepancies', rules.autoApproveMinorDiscrepancies],
      ['Notify RA on Manual Adjustments', rules.manualAdjustmentNotifyRa],
    ];
    // Discrepancy types are only listed while employees can apply for discrepancies.
    if (rules.employeeDiscrepancyEnabled) {
      switches.push(
        ['Late Check-In (Hours Completed)', rules.lateCheckInEnabled],
        ['Late Check-In (Hours Incomplete, within leniency)', rules.lateHoursIncompleteEnabled],
        ['Early Check-Out (Hours Completed)', rules.earlyCheckOutEnabled],
        ['Early Check-Out (Hours Incomplete, within leniency)', rules.earlyHoursIncompleteEnabled],
        ['On Time (Hours Incomplete, within leniency)', rules.onTimeHoursIncompleteEnabled],
      );
    }
    for (const [title, on] of switches) {
      await expect(att.settingSwitch('Attendance Rules', title), title).toHaveAttribute('aria-checked', String(!!on));
    }

    if (rules.lateToUnpaidLeaveEnabled) {
      await expect(att.numberField('Attendance Rules', 'Number of Consecutive Late Check-Ins')).toHaveValue(
        String(rules.lateCountForUnpaidLeave),
      );
    }
    if (rules.manualAdjustmentEnabled) {
      await expect(att.dropdown('Attendance Rules', 'Adjustments Allowed Per Day')).toHaveText(
        `${rules.adjustmentsPerDay} Adjustments`,
      );
    }
    if (rules.employeeDiscrepancyEnabled) {
      await expect(att.numberField('Attendance Rules', 'Max Hours Leniency (Global)')).toHaveValue(
        String(rules.maxHoursLeniency),
      );
      await expect(att.numberField('Attendance Rules', 'Max Discrepancy Approval Count')).toHaveValue(
        String(rules.maximumDiscrepancyApproveCount ?? ''),
      );
    }
    if (rules.discrepancyApprovalRequired) {
      const level = rules.discrepancyApprovalLevel;
      const savedAsLabel = APPROVAL_LABELS.includes(level);
      const authority = savedAsLabel
        ? level
        : APPROVAL_AUTHORITY[/** @type {keyof typeof APPROVAL_AUTHORITY} */ (level)];
      expect(authority, `dropdown label for discrepancyApprovalLevel "${level}"`).toBeTruthy();
      const authorityDropdown = att.dropdown('Attendance Rules', 'Discrepancy Approval Authority');
      if (savedAsLabel) {
        await checkKnownBug(
          { ticket: null, summary: 'Discrepancy Approval Authority shows empty when saved as a label by onboarding' },
          async () => expect(authorityDropdown).toHaveText(authority, { timeout: 5_000 }),
        );
      } else {
        await expect(authorityDropdown).toHaveText(authority);
      }
    }
  });

  await test.step('Leaves Setup lists every leave type', async () => {
    await att.openTab('Leaves Setup');
    await expect(att.settingSwitch('Leaves Setup', 'Enable Paid Leaves')).toHaveAttribute(
      'aria-checked',
      String(!!leaveConfig.paidLeavesEnabled),
    );
    if (!leaveConfig.paidLeavesEnabled) return;

    await expect(att.addLeaveTypeButton).toBeEnabled();
    // 10 per page
    await expect(att.leaveRows).toHaveCount(Math.min(leaveTypes.length, 10));
    for (const leave of leaveTypes.slice(0, 10)) {
      const accrual = accruals.find((/** @type {any} */ a) => a.id === leave.accrualMethodId)?.name ?? '-';
      const cells = att.leaveRow(leave.name).getByRole('cell');
      await expect(cells, leave.name).toHaveText([
        leave.name,
        leave.code,
        String(leave.annualAllocation ?? leave.defaultDaysPerYear),
        accrual,
        leave.isActive ? 'Active' : 'Inactive',
        '',
      ]);
    }

    const total = leaveTypes
      .filter((/** @type {any} */ l) => l.isActive)
      .reduce(
        (/** @type {number} */ sum, /** @type {any} */ l) => sum + (l.annualAllocation ?? l.defaultDaysPerYear),
        0,
      );
    await checkKnownBug({ ticket: 'KAN-235', summary: 'Leaves "Total Allocated" shows 0 days' }, async () =>
      expect(att.panel('Leaves Setup')).toContainText(`Total Allocated: ${total} days`),
    );
  });

  await test.step('Company Holidays lists the saved holidays', async () => {
    await att.openTab('Company Holidays');
    await expect(att.holidayCalendarTitle).toBeVisible();
    if (!holidays.length) {
      await expect(att.noHolidaysText).toBeVisible();
      await expect(att.addFirstHolidayButton).toBeEnabled();
      return;
    }
    await expect(att.noHolidaysText).toBeHidden();
    await expect(att.addHolidayButton).toBeEnabled();
    // No company has holidays yet, so the field name is unconfirmed: check it on the first company that has one.
    for (const holiday of holidays) {
      await expect(att.panel('Company Holidays')).toContainText(holiday.holidayName ?? holiday.name);
    }
  });
});
