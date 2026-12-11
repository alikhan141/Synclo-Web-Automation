// @ts-check
import { test, expect } from '../../../support/fixtures.js';

// Manage Company › Attendance › Attendance Configuration › Leaves Setup: add a leave type, view it,
// edit it, delete it. The api fixture deletes it if the test stops early.

test('admin adds, edits and deletes a leave type', async ({ api, attendanceConfiguration: att }) => {
  const stamp = Date.now().toString().slice(-4);
  const added = {
    name: `QA Leave ${stamp}`,
    code: `QL${stamp}`,
    description: 'Created by automation',
    perYear: '10',
    perInstance: '3',
    perMonth: '2',
    approval: 'HR Only',
  };
  const edited = {
    name: `QA Leave ${stamp} Edited`,
    code: `QE${stamp}`,
    description: 'Edited by automation',
    perYear: '12',
    perInstance: '4',
    perMonth: '3',
    approval: 'Reporting Authority then HR',
  };
  api.removeLeaveTypeAfterTest(added.name, edited.name);

  await att.goto();
  await att.openTab('Leaves Setup');

  await test.step('Add a leave type', async () => {
    await att.addLeaveType(added);
    await expect(att.leaveRow(added.name).getByRole('cell')).toHaveText([
      added.name,
      added.code,
      added.perYear,
      '-',
      'Active',
      '',
    ]);

    const saved = await api.leaveTypeByName(added.name);
    expect(saved, 'saved leave type').toBeTruthy();
    expect(saved).toMatchObject({
      code: added.code,
      description: added.description,
      annualAllocation: Number(added.perYear),
      maxConsecutiveDays: Number(added.perInstance),
      maxLeavesPerMonth: Number(added.perMonth),
      isActive: true,
    });
  });

  await test.step('View shows the saved details', async () => {
    const details = await att.viewLeaveType(added.name);
    await expect(details).toContainText(added.description);
    await expect(details).toContainText(`${added.perYear} days`);
    await expect(details).toContainText(`${added.perInstance} days`);
    await expect(details).toContainText(`${added.perMonth} days`);
    await att.page.keyboard.press('Escape');
    await expect(details).toBeHidden();
  });

  await test.step('Edit the leave type', async () => {
    await att.editLeaveType(added.name, edited);
    await expect(att.leaveRow(added.name)).toHaveCount(0);
    await expect(att.leaveRow(edited.name).getByRole('cell')).toHaveText([
      edited.name,
      edited.code,
      edited.perYear,
      '-',
      'Active',
      '',
    ]);

    const saved = await api.leaveTypeByName(edited.name);
    expect(saved, 'edited leave type').toBeTruthy();
    expect(saved).toMatchObject({
      code: edited.code,
      description: edited.description,
      annualAllocation: Number(edited.perYear),
      maxConsecutiveDays: Number(edited.perInstance),
      maxLeavesPerMonth: Number(edited.perMonth),
    });
  });

  await test.step('Delete the leave type', async () => {
    await att.deleteLeaveType(edited.name);
    await expect(att.leaveRow(edited.name)).toHaveCount(0);
    expect(await api.leaveTypeByName(edited.name), 'deleted leave type').toBeUndefined();
  });
});
