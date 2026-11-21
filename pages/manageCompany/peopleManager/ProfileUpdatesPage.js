// @ts-check
import { AppPage } from '../../AppPage.js';

/**
 * Manage Company › PeopleManager › Employee Profile Updates (/ProfileUpdateApprovals).
 * "Pending Employee Profiles" lists every submitted profile with its review status
 * (Submission Pending → Approved); approved rows stay in the list.
 */
export class ProfileUpdatesPage extends AppPage {
  /**
   * @param {import('@playwright/test').Page} page
   * @param {string} userName
   */
  constructor(page, userName) {
    super(page, userName);
    this.heading = page.getByRole('heading', { name: 'Employee Profile Updates', level: 1 });
    this.pendingProfilesTab = page.getByRole('tab', { name: 'Pending Employee Profiles' });
    this.existingUpdatesTab = page.getByRole('tab', { name: 'Existing Employee Updates' });
    this.pendingPanel = page.getByRole('tabpanel', { name: 'Pending Employee Profiles' });
    this.searchInput = this.pendingPanel.getByPlaceholder('Search by employee name or ID...');
  }

  async goto() {
    await this.gotoWithRetry('/ProfileUpdateApprovals', this.heading, { readyTimeout: 45_000 });
  }

  /** @param {string} employeeCode e.g. 'ORB1058-41099' */
  row(employeeCode) {
    return this.pendingPanel.getByRole('row').filter({ hasText: employeeCode });
  }

  /** The Status cell of an employee's row ('Submission Pending', 'Approved', ...). @param {string} employeeCode */
  status(employeeCode) {
    return this.row(employeeCode).getByRole('cell').nth(3);
  }

  /** Opens the employee's profile in review mode. @param {string} employeeCode */
  async viewDetails(employeeCode) {
    await this.row(employeeCode).getByRole('button', { name: 'View Details' }).click();
  }
}
