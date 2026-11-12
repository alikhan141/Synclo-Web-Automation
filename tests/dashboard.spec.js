// @ts-check
import { test, expect } from '@playwright/test';
import { DashboardPage } from '../pages/DashboardPage.js';

// Read-only checks: never click Check-Out, Raise Ticket or Change Cover here.

const MY_WORK = ['Payroll Management', 'HireHub', 'Resolve', 'ProjectHub', 'Finance Management', 'Approvals'];
const MY_EMPLOYMENT = ['My Attendance', 'Performance & Conduct', 'Forms & Documents'];
const USER_NAME = 'QA Team';

test('dashboard shows header, sidebar, profile and widgets', async ({ page }) => {
  const dashboard = new DashboardPage(page);
  await dashboard.goto();

  await test.step('Header', async () => {
    await expect(dashboard.searchEmployee).toBeVisible();
    await expect(dashboard.searchEmployee).toBeEditable();
    await expect(dashboard.checkOutButton).toBeVisible();
    await expect(dashboard.checkOutButton).toBeEnabled();
    await expect(dashboard.headerDate).toBeVisible();
    await expect(dashboard.headerTime).toBeVisible();
    await expect(dashboard.notificationsBell).toBeVisible();
    await expect(dashboard.userMenu).toBeVisible();
    await expect(dashboard.userMenu).toContainText(USER_NAME);
  });

  await test.step('Sidebar', async () => {
    await expect(dashboard.goToDashboardButton).toBeVisible();
    for (const item of MY_WORK) {
      await expect(dashboard.sidebarItem('My Work', item), item).toBeVisible();
    }
    for (const item of MY_EMPLOYMENT) {
      await expect(dashboard.sidebarItem('My Employment', item), item).toBeVisible();
    }
  });

  await test.step('Profile card', async () => {
    await expect(dashboard.profileName).toHaveText(USER_NAME);
    await expect(dashboard.onlineStatus).toBeVisible();
    await expect(dashboard.myProfileLink).toHaveAttribute('href', '/myprofile');
    await expect(dashboard.manageCompanyButton).toBeEnabled();
    await expect(dashboard.peopleManagerButton).toBeEnabled();
  });

  await test.step('Details', async () => {
    await expect(dashboard.detailValue('Office Location')).toHaveText(/\S/);
    await expect(dashboard.detailValue('Shift Timing')).toHaveText(/^\d{2}:\d{2} (AM|PM) - \d{2}:\d{2} (AM|PM)$/);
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
