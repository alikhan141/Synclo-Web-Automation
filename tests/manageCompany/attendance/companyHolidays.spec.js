// @ts-check
import { test, expect } from '../../../support/fixtures.js';

// Manage Company › Attendance › Attendance Configuration › Company Holidays:
// add a holiday, edit it, delete it. Dates are in the future so no real attendance day is affected,
// the notice to employees stays off, and the api fixture deletes the holiday if the test stops early.

/** YYYY-MM-DD, `days` from today (UTC). */
const isoDate = (/** @type {number} */ days) => new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);

/** "2026-12-08" → "Dec 08, 2026", the format of the Date & Day column. */
const shownDate = (/** @type {string} */ iso) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-US', {
    month: 'short',
    day: '2-digit',
    year: 'numeric',
    timeZone: 'UTC',
  });

/** "2026-12-08" → "Tuesday" */
const weekday = (/** @type {string} */ iso) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-US', { weekday: 'long', timeZone: 'UTC' });

test('admin adds, edits and deletes a company holiday', async ({ api, attendanceConfiguration: att }) => {
  const stamp = Date.now().toString().slice(-5);
  const added = {
    name: `QA Holiday ${stamp}`,
    from: isoDate(45),
    to: isoDate(45),
    type: 'Company Holiday',
    paid: true,
    notes: 'Created by automation',
  };
  const edited = {
    name: `QA Holiday ${stamp} Edited`,
    from: isoDate(60),
    to: isoDate(61),
    type: 'Public Holiday',
    paid: false,
    notes: 'Edited by automation',
  };
  api.removeHolidayAfterTest(added.name, edited.name);
  const types = await api.holidayTypes();
  const typeId = (/** @type {string} */ name) => types.find((/** @type {any} */ t) => t.name === name)?.id;

  await att.goto();
  await att.openTab('Company Holidays');

  await test.step('Add a holiday', async () => {
    await att.addHoliday(added);
    await expect(att.holidayRow(added.name).getByRole('cell')).toHaveText([
      new RegExp(`^${added.name}\\s*${added.notes}$`),
      new RegExp(`${shownDate(added.from)}\\s*${weekday(added.from)}`),
      added.type,
      'All Employees',
      'Active',
      'Paid',
      '',
    ]);
    const saved = await api.holidayByName(added.name);
    expect(saved, 'saved holiday').toBeTruthy();
    expect(saved).toMatchObject({
      holidayTypeId: typeId(added.type),
      holidayCategory: 'Paid',
      date: added.from,
      status: 'Active',
    });
  });

  await test.step('Edit the holiday', async () => {
    await att.editHoliday(added.name, edited);
    await expect(att.holidayRow(added.name)).toHaveCount(0);
    const cells = att.holidayRow(edited.name).getByRole('cell');
    await expect(cells.nth(0)).toContainText(edited.notes);
    await expect(cells.nth(1)).toContainText(shownDate(edited.from));
    await expect(cells.nth(2)).toHaveText(edited.type);
    await expect(cells.nth(5)).toHaveText(/^unpaid$/i);
    const saved = await api.holidayByName(edited.name);
    expect(saved, 'edited holiday').toBeTruthy();
    expect(saved).toMatchObject({ holidayTypeId: typeId(edited.type), holidayCategory: 'UnPaid', date: edited.from });
  });

  await test.step('Delete the holiday', async () => {
    await att.deleteHoliday(edited.name);
    await expect(att.holidayRow(edited.name)).toHaveCount(0);
    expect(await api.holidayByName(edited.name), 'deleted holiday').toBeUndefined();
  });
});
