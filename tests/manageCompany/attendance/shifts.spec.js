// @ts-check
import { test, expect } from '../../../support/fixtures.js';

// Manage Company › Attendance › Attendance Configuration › Shift Setup: add a shift, edit it, delete it.
// The shift is never assigned to anyone, and the api fixture deletes it if the test stops early.

/** "Code: QA1234" on a card, where label and value are separate elements (no space between them). */
const labelled = (/** @type {string} */ label, /** @type {string} */ value) =>
  new RegExp(`${label}:\\s*${value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`);

/**
 * The shift's break. The list API keeps it in `breaks` (a JSON string or an object), not in breakDurationMinutes.
 * @param {any} shift
 */
const breakOf = (shift) => {
  const [first] = shift.breaks ?? [];
  return typeof first === 'string' ? JSON.parse(first) : first;
};

test('admin adds, edits and deletes a shift', async ({ api, attendanceConfiguration: att }) => {
  const stamp = Date.now().toString().slice(-4);
  const added = {
    name: `QA Shift ${stamp}`,
    code: `QA${stamp}`,
    type: 'Fixed',
    start: '10:00',
    end: '19:00',
    toggleDays: ['Sunday'],
    breakMinutes: '30',
    breakStart: '14:00',
    breakEnd: '2:30 PM',
  };
  const edited = {
    name: `QA Shift ${stamp} Edited`,
    code: `QE${stamp}`,
    type: 'Fixed',
    start: '08:00',
    end: '16:30',
    toggleDays: ['Saturday'], // now off on Saturday and Sunday
    breakMinutes: '45',
    breakStart: '12:00',
    breakEnd: '12:45 PM',
  };
  api.removeShiftAfterTest(added.name, edited.name);

  await att.goto();
  await att.openTab('Shift Setup');

  await test.step('Add a shift', async () => {
    await att.addShift(added);
    const card = att.card('Shift Setup', added.name);
    await expect(card).toContainText('Active');
    await expect(card).toContainText(labelled('Code', added.code));
    await expect(card).toContainText(labelled('Type', added.type));
    await expect(card).toContainText(labelled('Timings', '10:00:00 - 19:00:00'));
    await expect(card).toContainText(labelled('Duration', '9h 0m'));
    await expect(card).toContainText(labelled('Off Days', 'Sunday'));

    const saved = await api.shiftByName(added.name);
    expect(saved, 'saved shift').toBeTruthy();
    expect(saved).toMatchObject({
      code: added.code,
      startTime: '10:00:00',
      endTime: '19:00:00',
      workingHours: 9,
      offDays: ['Sunday'],
      isActive: true,
    });
    expect(breakOf(saved)).toMatchObject({ durationMinutes: 30, startTime: '14:00', endTime: '14:30' });
  });

  await test.step('Edit the shift', async () => {
    await att.editShift(added.name, edited);
    await expect(att.card('Shift Setup', added.name)).toHaveCount(0);
    const card = att.card('Shift Setup', edited.name);
    await expect(card).toContainText(labelled('Code', edited.code));
    await expect(card).toContainText(labelled('Timings', '08:00:00 - 16:30:00'));
    await expect(card).toContainText(labelled('Duration', '8h 30m'));
    await expect(card).toContainText(/Off Days:\s*(Saturday, Sunday|Sunday, Saturday)/);

    const saved = await api.shiftByName(edited.name);
    expect(saved, 'edited shift').toBeTruthy();
    expect(saved).toMatchObject({
      code: edited.code,
      startTime: '08:00:00',
      endTime: '16:30:00',
      workingHours: 8.5,
    });
    expect(breakOf(saved)).toMatchObject({ durationMinutes: 45, startTime: '12:00', endTime: '12:45' });
    expect([...saved.offDays].sort()).toEqual(['Saturday', 'Sunday']);
  });

  await test.step('Delete the shift', async () => {
    await att.deleteShift(edited.name);
    await expect(att.card('Shift Setup', edited.name)).toHaveCount(0);
    expect(await api.shiftByName(edited.name), 'deleted shift').toBeUndefined();
  });
});
