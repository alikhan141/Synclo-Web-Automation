// @ts-check
import { expect } from '@playwright/test';
import { AppPage } from '../AppPage.js';

/**
 * Employee dashboard: <company>.synclo.com/dashboard (first page after login).
 * Header and sidebar come from AppPage (this.header, this.sidebar).
 */
export class DashboardPage extends AppPage {
  /**
   * @param {import('@playwright/test').Page} page
   * @param {string} userName display name of the logged-in user
   */
  constructor(page, userName) {
    super(page, userName);

    // Profile card
    this.raiseTicketButton = page.getByRole('button', { name: 'Raise Ticket' });
    this.changeCoverButton = page.getByRole('button', { name: 'Change Cover' });
    this.profileName = page.getByRole('heading', { level: 1 });
    this.presenceStatus = page.getByText(/^(Online|Offline)$/);
    this.myProfileLink = page.getByRole('link', { name: 'My Profile' });
    this.manageCompanyButton = page.getByRole('button', { name: 'Manage Company' });
    this.peopleManagerButton = page.getByRole('button', { name: 'People Manager' });

    // Notice carousel
    this.viewAllNoticesLink = page.getByRole('link', { name: 'View All Notices' });
    // Title of the current notice: the heading inside the card that holds View All Notices.
    this.noticeCard = page
      .locator('div')
      .filter({ has: this.viewAllNoticesLink })
      .filter({ has: page.getByRole('heading') })
      .last();
    this.noticeSlideTitle = this.noticeCard.getByRole('heading').first();

    // Today card
    this.todayHeading = page.getByRole('heading', { name: 'Today', level: 3 });
    this.todayCard = this.todayHeading.locator('xpath=..');
    this.calendarMonth = this.todayCard.getByRole('heading', { level: 4 });
  }

  async goto() {
    // The profile card and notices load after the shell; Change Cover is the last of them.
    await this.gotoWithRetry('/dashboard', this.changeCoverButton, { readyTimeout: 45_000 });
    await expect(this.page).toHaveURL(/\/dashboard/);
  }

  /**
   * Value shown under a details label, e.g. "Office Location" -> "Karachi Head office".
   * @param {'Office Location' | 'Shift Timing' | 'Reporting Authority'} label
   */
  detailValue(label) {
    return this.page.getByText(label, { exact: true }).locator('xpath=following-sibling::p[1]');
  }
}
