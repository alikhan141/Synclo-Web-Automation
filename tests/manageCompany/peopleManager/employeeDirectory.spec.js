// @ts-check
import { test, expect } from '../../../support/fixtures.js';
import { checkKnownBug } from '../../../support/knownBugs.js';
import { randomPerson } from '../../../support/testData.js';

// PeopleManager › Employee Directory. The employee under test is created through the API
// (fast setup); everything else is checked in the UI. Read-only in the UI: no Resend Invite,
// Delete, Edit or Add New Employee clicks.

test('employee directory lists a new employee and opens their profile', async ({
  api,
  employeeDirectory,
  employeeProfile,
}) => {
  const employee = await test.step('Create an employee through the API', async () => {
    const placement = await api.defaultPlacement();
    const created = await api.createEmployee({ ...randomPerson(), ...placement });
    console.log(`Created ${created.fullName} (${created.employeeCode})`);
    return { ...created, ...placement };
  });

  await employeeDirectory.goto();

  await test.step('Summary counters match the employee records', async () => {
    const all = await api.employees();
    /** @param {(e: import('../../../support/api.js').Employee) => boolean} match */
    const count = (match) => String(all.filter(match).length);
    // Counts employee status "Confirmed", including profiles whose system status is still Activation Pending.
    await expect(employeeDirectory.statCount('Active')).toHaveText(count((e) => e.employeeStatusName === 'Confirmed'));
    // Counts employee status "Invite Sent": not yet accepted, plus submitted profiles awaiting approval.
    await expect(employeeDirectory.statCount('Invites Sent')).toHaveText(
      count((e) => e.employeeStatusName === 'Invite Sent'),
    );
    for (const label of /** @type {const} */ (['Resigned/Terminated', 'On Probation', 'In Draft'])) {
      await expect(employeeDirectory.statCount(label), label).toHaveText(/^\d+$/);
    }
    await expect(employeeDirectory.addNewEmployeeButton).toBeEnabled();
    await expect(employeeDirectory.exportButton).toBeEnabled();
  });

  await test.step('Search finds the new employee card', async () => {
    await employeeDirectory.search(employee.fullName);
    const card = employeeDirectory.card(employee.employeeCode);
    await expect(card).toBeVisible();
    await expect(card.getByRole('heading', { level: 3 })).toHaveText(employee.fullName);
    await expect(card).toContainText('Invite Sent');
    await expect(card).toContainText(employee.designation);
    await expect(card).toContainText(employee.department);
    await expect(card).toContainText(employee.workEmail);
    await expect(card).toContainText(`${employee.phoneCountry} ${employee.phone}`);
  });

  await test.step('Profile shows the employee details', async () => {
    await employeeDirectory.openProfile(employee.employeeCode);
    await expect(employeeProfile.heading).toBeVisible();
    await expect(employeeProfile.profileTab).toHaveAttribute('aria-selected', 'true');
    await expect(employeeProfile.employeeName).toHaveText(employee.fullName);
    await expect(employeeProfile.employeeCode).toHaveText(employee.employeeCode);
    await expect(employeeProfile.field('Work Email')).toHaveText(employee.workEmail);
    await expect(employeeProfile.field('Phone')).toHaveText(employee.phone);
    await expect(employeeProfile.field('Department')).toHaveText(employee.department);
    await expect(employeeProfile.field('Designation')).toHaveText(employee.designation);
    await expect(employeeProfile.field('Employee Status')).toHaveText('Invite Sent');
    for (const tab of [employeeProfile.bankingTab, employeeProfile.attendanceTab, employeeProfile.lifecycleTab]) {
      await expect(tab).toBeVisible();
    }
  });

  await test.step('Account password is never revealed', async () => {
    // The profile no longer shows an Account Password field (removed since KAN-236).
    await expect(employeeProfile.profilePanel.getByText('Account Password', { exact: true })).toHaveCount(0);
    const record = await api.employee(employeeProfile.encryptedId());
    await checkKnownBug({ ticket: 'KAN-236', summary: 'Employee password returned by the employee API' }, async () => {
      expect(record.password, 'employee API returns no password').toBeFalsy();
    });
  });

  await test.step('Back to Employees returns to the directory', async () => {
    await employeeProfile.backToEmployeesButton.click();
    await expect(employeeDirectory.heading).toBeVisible();
  });
});
