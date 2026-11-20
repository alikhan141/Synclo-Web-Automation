// @ts-check
import { test, expect } from '../support/fixtures.js';
import { acceptInviteAndCompleteProfile } from '../support/employeeFlows.js';
import { checkKnownBug } from '../support/knownBugs.js';

// PeopleManager › Employee Profile Updates: the admin reviews a submitted employee profile
// and approves it. Approval = Edit Job Details with the required fields and the statuses
// Confirmed / Active (the app has no separate Approve button).

const FIRST_NAMES = ['Bilal', 'Areeba', 'Taha', 'Zoya', 'Haris', 'Laiba', 'Fahad', 'Anum'];
const LAST_NAMES = ['Farooq', 'Iqbal', 'Sultan', 'Haider', 'Latif', 'Saeed', 'Abbasi', 'Rana'];
const pick = (/** @type {string[]} */ list) => list[Math.floor(Math.random() * list.length)];

test('admin approves a submitted employee profile', async ({ api, browser, profileUpdates, employeeProfile, employeeDirectory }) => {
  const employee = await test.step('Setup: employee is invited and submits their profile', async () => {
    const created = await api.createEmployee({ firstName: pick(FIRST_NAMES), lastName: pick(LAST_NAMES), ...(await api.defaultPlacement()) });
    const { inviteLink } = await api.employeeById(created.employeeId);
    await acceptInviteAndCompleteProfile(browser, { inviteLink: /** @type {string} */ (inviteLink), fullName: created.fullName }, `Emp@${Date.now().toString().slice(-6)}x`);
    console.log(`Submitted profile: ${created.fullName} (${created.employeeCode})`);
    return created;
  });

  await test.step('Profile is listed for review as Submission Pending', async () => {
    await profileUpdates.goto();
    await expect(profileUpdates.pendingProfilesTab).toHaveAttribute('aria-selected', 'true');
    await expect(profileUpdates.row(employee.employeeCode)).toContainText(employee.fullName);
    await expect(profileUpdates.status(employee.employeeCode)).toHaveText(/Pending/);
    await checkKnownBug({ ticket: 'KAN-239', summary: 'Submitted profile is labelled "Submission Pending"' }, async () => {
      await expect(profileUpdates.status(employee.employeeCode)).not.toHaveText('Submission Pending', { timeout: 3_000 });
    });
  });

  await test.step('View Details shows the submitted profile, still Pending', async () => {
    await profileUpdates.viewDetails(employee.employeeCode);
    await expect(employeeProfile.employeeName).toHaveText(employee.fullName);
    await expect(employeeProfile.field('Date of Birth')).toHaveText('1995-05-15');
    await expect(employeeProfile.field('Gender')).toHaveText('Male');
    await expect(employeeProfile.field('System Status')).toHaveText('Pending');
  });

  const joiningDate = new Date().toLocaleDateString('en-CA'); // YYYY-MM-DD, local date

  await test.step('Approve: Edit Job Details with statuses Confirmed / Active', async () => {
    await employeeProfile.approveWithJobDetails({
      joiningDate, salaryMode: 'Monthly', employmentType: 'Full-Time', workMode: 'On-Site',
      employeeStatus: 'Confirmed', systemStatus: 'Active',
    });
    await expect(employeeProfile.field('Employee Status')).toHaveText('Confirmed');
    await expect(employeeProfile.field('System Status')).toHaveText('Active');
    await expect(employeeProfile.field('Date of Joining')).toHaveText(joiningDate);
    await expect(employeeProfile.field('Employment Type')).toHaveText('Full-Time');
    await expect(employeeProfile.field('Work Mode')).toHaveText('On-Site');
  });

  await test.step('Review list shows Approved; directory card shows Confirmed', async () => {
    await profileUpdates.goto();
    await expect(profileUpdates.status(employee.employeeCode)).toHaveText('Approved');

    await employeeDirectory.goto();
    await employeeDirectory.search(employee.fullName);
    await expect(employeeDirectory.card(employee.employeeCode)).toContainText('Confirmed');

    const record = await api.employeeById(employee.employeeId);
    expect(record.systemStatusName, 'system status').toBe('Active');
    expect(record.employeeStatusName, 'employee status').toBe('Confirmed');
    await checkKnownBug({ ticket: 'KAN-240', summary: 'Salary Mode chosen in Edit Job Details is not saved' }, async () => {
      expect(record.salaryModeId, 'salaryModeId (Monthly = 1)').toBe(1);
    });
  });
});
