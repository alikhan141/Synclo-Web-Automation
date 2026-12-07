// @ts-check
import { test, expect } from '../../support/fixtures.js';
import { checkKnownBug } from '../../support/knownBugs.js';

// Read-only checks: never click Check-Out, Raise Ticket or Change Cover here.
// What the account should show (sidebar items, optional buttons) comes from support/profiles.js.

test('dashboard shows header, sidebar, profile and widgets', async ({ dashboard, account, profile }) => {
  console.log(`Checking dashboard as: ${profile.name}`);
  await dashboard.goto();

  await test.step('Header', async () => {
    await expect(dashboard.header.searchEmployee).toBeVisible();
    await expect(dashboard.header.searchEmployee).toBeEditable();
    await expect(dashboard.header.attendanceButton).toBeVisible();
    // Date and time are shown next to Check-Out only while checked in. This depends on the
    // user's attendance state at run time, not on the account, so it stays conditional.
    if (await dashboard.header.checkOutButton.isVisible()) {
      await expect(dashboard.header.checkOutButton).toBeEnabled();
      await expect(dashboard.header.date).toBeVisible();
      await expect(dashboard.header.time).toBeVisible();
    }
    await expect(dashboard.header.notificationsBell).toBeVisible();
    await expect(dashboard.header.userMenu).toBeVisible();
    await expect(dashboard.header.userMenu).toContainText(account.fullName);
  });

  await test.step('Sidebar', async () => {
    await expect(dashboard.sidebar.goToDashboardButton).toBeVisible();
    for (const item of profile.myWork) {
      await expect(dashboard.sidebar.item('My Work', item), item).toBeVisible();
    }
    await checkKnownBug(
      { ticket: 'KAN-238', summary: 'Sidebar lists "Payroll Management" twice under My Work' },
      async () => {
        await expect(dashboard.sidebar.items('My Work', 'Payroll Management')).toHaveCount(1, { timeout: 5_000 });
      },
    );
    if (!profile.hasApprovals) {
      await expect(dashboard.sidebar.item('My Work', 'Approvals'), 'Approvals not shown').toHaveCount(0);
    }
    for (const item of profile.myEmployment) {
      await expect(dashboard.sidebar.item('My Employment', item), item).toBeVisible();
    }
    for (const item of profile.manageMyTeam ?? []) {
      await expect(dashboard.sidebar.item('Manage My Team', item), item).toBeVisible();
    }
  });

  await test.step('Profile card', async () => {
    await expect(dashboard.profileName).toHaveText(account.fullName);
    await expect(dashboard.presenceStatus).toBeVisible();
    await expect(dashboard.myProfileLink).toHaveAttribute('href', '/myprofile');
    await expect(dashboard.manageCompanyButton).toBeEnabled();
    if (profile.hasPeopleManager) {
      await expect(dashboard.peopleManagerButton).toBeEnabled();
    } else {
      await expect(dashboard.peopleManagerButton).toHaveCount(0);
    }
  });

  await test.step('Details', async () => {
    await expect(dashboard.detailValue('Office Location')).toHaveText(/\S/);
    // Shows the shift only after the user clocks in for the day; N/A before that (tests don't clock in).
    await expect(dashboard.detailValue('Shift Timing')).toHaveText(
      /^(N\/A|\d{2}:\d{2} (AM|PM) - \d{2}:\d{2} (AM|PM))$/,
    );
    await expect(dashboard.detailValue('Reporting Authority')).toHaveText(/\S/);
  });

  await test.step('Raise Ticket, Change Cover, notices and Today card', async () => {
    await expect(dashboard.raiseTicketButton).toBeEnabled();
    await expect(dashboard.changeCoverButton).toBeEnabled();

    await expect(dashboard.viewAllNoticesLink).toHaveAttribute('href', '/viewallnotices');
    await expect(dashboard.noticeSlideTitle).toHaveText(/\S/);

    const today = new Date().toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    });
    await expect(dashboard.todayHeading).toBeVisible();
    await expect(dashboard.todayCard).toContainText(today);
    await expect(dashboard.calendarMonth).toHaveText(/^[A-Z][a-z]+ \d{4}$/);
  });
});
