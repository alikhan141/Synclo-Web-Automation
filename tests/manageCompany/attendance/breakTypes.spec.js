// @ts-check
import path from 'node:path';
import { test, expect } from '../../../support/fixtures.js';
import { checkKnownBug } from '../../../support/knownBugs.js';

// Manage Company › Attendance › Attendance Configuration › Break Setup: add a break type, edit it, delete it.
// The api fixture deletes it if the test stops early.

const ICON = path.join(import.meta.dirname, '../../onboarding/test-data/break-icon.png');

test('admin adds, edits and deletes a break type', async ({ api, attendanceConfiguration: att }) => {
  const stamp = Date.now().toString().slice(-4);
  // Short titles: the API derives a code from the title and rejects codes over 20 characters.
  const added = { title: `QA Break ${stamp}`, maxMinutes: '20', paid: false, active: true, icon: ICON };
  const edited = { title: `QA Rest ${stamp}`, maxMinutes: '35', paid: true, active: true };
  api.removeBreakTypeAfterTest(added.title, edited.title);

  await att.goto();
  await att.openTab('Break Setup');

  await test.step('Add a break type', async () => {
    await att.addBreakType(added);
    const card = att.card('Break Setup', added.title);
    await expect(card).toContainText('Max: 20 mins');
    await expect(card).toContainText('Active');

    const saved = await api.breakTypeByName(added.title);
    expect(saved, 'saved break type').toBeTruthy();
    expect(saved).toMatchObject({ maxAllowanceMinutes: 20, isPaid: false, isActive: true });
    expect(saved.iconDocumentId, 'uploaded icon').not.toBeNull();
  });

  await test.step('Edit the break type', async () => {
    await att.editBreakType(added.title, edited);
    await expect(att.card('Break Setup', added.title)).toHaveCount(0);
    await expect(att.card('Break Setup', edited.title)).toContainText('Max: 35 mins');

    const saved = await api.breakTypeByName(edited.title);
    expect(saved, 'edited break type').toBeTruthy();
    expect(saved).toMatchObject({ maxAllowanceMinutes: 35, isPaid: true, isActive: true });
    expect(saved.iconDocumentId, 'icon kept').not.toBeNull();
  });

  await test.step('Delete the break type', async () => {
    await att.openBreakTypeDelete(edited.title);
    await checkKnownBug(
      { ticket: null, summary: 'Delete Break Category confirmation leaves out the break name' },
      async () => expect(att.deleteBreakDialog).toContainText(`delete ${edited.title}?`, { timeout: 2_000 }),
    );
    await att.confirmBreakTypeDelete();
    await expect(att.card('Break Setup', edited.title)).toHaveCount(0);
    expect(await api.breakTypeByName(edited.title), 'deleted break type').toBeUndefined();
  });
});
