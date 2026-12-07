// @ts-check
import { AppPage } from '../../AppPage.js';

/** Manage Company › PeopleManager › Employee Directory (/Employees): summary counters and employee cards. */
export class EmployeeDirectoryPage extends AppPage {
  /**
   * @param {import('@playwright/test').Page} page
   * @param {string} userName
   */
  constructor(page, userName) {
    super(page, userName);
    this.heading = page.getByRole('heading', { name: 'All Employees', level: 1 });
    this.exportButton = page.getByRole('button', { name: 'Export' });
    this.addNewEmployeeButton = page.getByRole('button', { name: 'Add New Employee' });
    this.sortSelect = page.getByRole('combobox').filter({ hasText: /Alphabetically|Joining Date|Date Added/ });

    // Filters side panel
    this.filtersButton = page.getByRole('button', { name: 'Filters' });
    this.filterPanel = page
      .getByRole('dialog')
      .filter({ has: page.getByRole('heading', { name: 'Filter Employees' }) });
    this.searchInput = this.filterPanel.getByRole('textbox', { name: 'Search' });
    this.applyFiltersButton = this.filterPanel.getByRole('button', { name: 'Apply Filters' });

    this.cards = page.locator('div.p-4.pb-8').filter({ hasText: 'EMP ID:' });
    this.actionsMenu = page.getByRole('menu');
    this.viewProfileMenuItem = page.getByRole('menuitem', { name: 'View & Edit Profile' });
  }

  async goto() {
    await this.gotoWithRetry('/Employees', this.heading, { readyTimeout: 45_000 });
  }

  /**
   * The number shown above a summary label, e.g. 'Invites Sent'.
   * @param {'Active' | 'Resigned/Terminated' | 'On Probation' | 'Invites Sent' | 'In Draft'} label
   */
  statCount(label) {
    return this.page.getByText(label, { exact: true }).locator('xpath=preceding-sibling::*[1]');
  }

  /** @param {string} text name, email or code typed into the Filters › Search box */
  async search(text) {
    await this.filtersButton.click();
    await this.searchInput.fill(text);
    await this.applyFiltersButton.click();
  }

  /** @param {string} employeeCode e.g. 'ORB1058-41100' */
  card(employeeCode) {
    return this.cards.filter({ hasText: `EMP ID: ${employeeCode}` });
  }

  /** Opens a card's Actions menu › View & Edit Profile. @param {string} employeeCode */
  async openProfile(employeeCode) {
    await this.card(employeeCode).getByRole('button').first().click();
    await this.viewProfileMenuItem.click();
  }
}
