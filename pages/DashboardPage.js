// @ts-check
import { expect } from '@playwright/test';

/** Employee dashboard: <company>.synclo.com/dashboard (first page after login). */
export class DashboardPage {
  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    this.page = page;

    // Header: innermost block holding both the search box and Check-Out.
    this.header = page.locator('main div')
      .filter({ has: page.getByPlaceholder('Search Employee...') })
      .filter({ has: page.getByRole('button', { name: 'Check-Out', exact: true }) })
      .last();
    this.searchEmployee = this.header.getByPlaceholder('Search Employee...');
    this.checkOutButton = this.header.getByRole('button', { name: 'Check-Out', exact: true });
    // Date and time next to Check-Out, e.g. "Thu, Nov 12, 2026 | 10:16 PM".
    this.headerDate = this.header.getByText(/^[A-Z][a-z]{2}, [A-Z][a-z]{2} \d{1,2}, \d{4}$/);
    this.headerTime = this.header.getByText(/^\d{1,2}:\d{2} (AM|PM)$/);
    this.userMenu = this.header.getByRole('button').filter({ hasText: 'QA Team' });
    // The bell is an icon-only button with no label; it sits right before the user menu.
    this.notificationsBell = this.userMenu.locator('xpath=preceding-sibling::button[1]');

    // Sidebar
    this.goToDashboardButton = page.getByRole('button', { name: 'Go to Dashboard' });
    this.myWorkSection = page.getByText('My Work', { exact: true }).locator('xpath=..');
    this.myEmploymentSection = page.getByText('My Employment', { exact: true }).locator('xpath=..');

    // Profile card
    this.raiseTicketButton = page.getByRole('button', { name: 'Raise Ticket' });
    this.changeCoverButton = page.getByRole('button', { name: 'Change Cover' });
    this.profileName = page.getByRole('heading', { level: 1 });
    this.onlineStatus = page.getByText('Online', { exact: true });
    this.myProfileLink = page.getByRole('link', { name: 'My Profile' });
    this.manageCompanyButton = page.getByRole('button', { name: 'Manage Company' });
    this.peopleManagerButton = page.getByRole('button', { name: 'People Manager' });

    // Notice carousel
    this.viewAllNoticesLink = page.getByRole('link', { name: 'View All Notices' });
    this.noticeSlideTitle = page.getByRole('heading', { level: 2 }).first();

    // Today card
    this.todayHeading = page.getByRole('heading', { name: 'Today', level: 3 });
    this.todayCard = this.todayHeading.locator('xpath=..');
    this.calendarMonth = this.todayCard.getByRole('heading', { level: 4 });
  }

  async goto() {
    // devstaging only loads over QUIC, which occasionally drops a navigation
    // (net::ERR_QUIC_PROTOCOL_ERROR); retry the navigation instead of failing.
    await expect(async () => {
      await this.page.goto('/dashboard', { waitUntil: 'domcontentloaded', timeout: 30_000 });
    }).toPass({ timeout: 90_000 });
    await this.waitForLoad();
  }

  /** The profile card and notices load after the shell; wait for the last of them. */
  async waitForLoad() {
    await expect(this.page).toHaveURL(/\/dashboard/);
    await expect(this.changeCoverButton).toBeVisible({ timeout: 45_000 });
  }

  /** @param {'My Work' | 'My Employment'} section @param {string} name */
  sidebarItem(section, name) {
    const scope = section === 'My Work' ? this.myWorkSection : this.myEmploymentSection;
    // .first(): "Payroll Management" is listed twice under My Work.
    return scope.getByRole('button', { name, exact: true }).first();
  }

  /** Value shown under a details label, e.g. "Office Location" -> "Karachi Head office". */
  /** @param {'Office Location' | 'Shift Timing' | 'Reporting Authority'} label */
  detailValue(label) {
    return this.page.getByText(label, { exact: true }).locator('xpath=following-sibling::p[1]');
  }
}
