// @ts-check
import { test, expect } from '../support/fixtures.js';

// Read-only checks: never click Check-Out, Raise Ticket or Change Cover here.

// Items every company shows (Approvals only appears on some accounts).
const MY_WORK = ['Payroll Management', 'HireHub', 'Resolve', 'ProjectHub', 'Finance Management'];
const MY_EMPLOYMENT = ['My Attendance', 'Performance & Conduct', 'Forms & Documents'];

test('dashboard shows header, sidebar, profile and widgets', async ({ dashboard, account }) => {
  await dashboard.goto();

  await test.step('Header', async () => {
    await expect(dashboard.header.searchEmployee).toBeVisible();
    await expect(dashboard.header.searchEmployee).toBeEditable();
    await expect(dashboard.header.attendanceButton).toBeVisible();
    // Date and time are shown next to Check-Out only while checked in.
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
    for (const item of MY_WORK) {
      await expect(dashboard.sidebar.item('My Work', item), item).toBeVisible();
    }
    for (const item of MY_EMPLOYMENT) {
      await expect(dashboard.sidebar.item('My Employment', item), item).toBeVisible();
    }
  });

  await test.step('Profile card', async () => {
    await expect(dashboard.profileName).toHaveText(account.fullName);
    await expect(dashboard.presenceStatus).toBeVisible();
    await expect(dashboard.myProfileLink).toHaveAttribute('href', '/myprofile');
    await expect(dashboard.manageCompanyButton).toBeEnabled();
    // People Manager only shows on some accounts.
    if (await dashboard.peopleManagerButton.isVisible()) await expect(dashboard.peopleManagerButton).toBeEnabled();
  });

  await test.step('Details', async () => {
    await expect(dashboard.detailValue('Office Location')).toHaveText(/\S/);
    // Soft: on a newly onboarded company this shows "N/A" while the My Shift card shows the timing.
    await expect.soft(dashboard.detailValue('Shift Timing'), 'Shift Timing on the profile card')
      .toHaveText(/^\d{2}:\d{2} (AM|PM) - \d{2}:\d{2} (AM|PM)$/);
    await expect(dashboard.detailValue('Reporting Authority')).toHaveText(/\S/);
  });

  await test.step('Raise Ticket, Change Cover, notices and Today card', async () => {
    await expect(dashboard.raiseTicketButton).toBeEnabled();
    await expect(dashboard.changeCoverButton).toBeEnabled();

    await expect(dashboard.viewAllNoticesLink).toHaveAttribute('href', '/viewallnotices');
    await expect(dashboard.noticeSlideTitle).toHaveText(/\S/);

    const today = new Date().toLocaleDateString('en-US', {
      weekday: 'long', month: 'long', day: 'numeric', year: 'numeric',
    });
    await expect(dashboard.todayHeading).toBeVisible();
    await expect(dashboard.todayCard).toContainText(today);
    await expect(dashboard.calendarMonth).toHaveText(/^[A-Z][a-z]+ \d{4}$/);
  });
});
