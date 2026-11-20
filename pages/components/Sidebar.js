// @ts-check

/** @typedef {'My Work' | 'My Employment' | 'Manage My Team' | 'Leisure & Learning'} SidebarSection */

/** Left navigation shown on every after-login page. */
export class Sidebar {
  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    this.page = page;
    this.goToDashboardButton = page.getByRole('button', { name: 'Go to Dashboard' });
    this.logoutButton = page.getByRole('button', { name: 'Logout' });
  }

  /** @param {SidebarSection} name */
  section(name) {
    return this.page.getByText(name, { exact: true }).locator('xpath=..');
  }

  /**
   * A menu button inside a section.
   * @param {SidebarSection} section
   * @param {string} name
   */
  item(section, name) {
    // .first(): some items repeat (e.g. "Payroll Management" is listed twice under My Work, KAN-238).
    return this.items(section, name).first();
  }

  /**
   * Every menu button with this name in a section (use to check for duplicates).
   * @param {SidebarSection} section
   * @param {string} name
   */
  items(section, name) {
    return this.section(section).getByRole('button', { name, exact: true });
  }

  /** @param {SidebarSection} section @param {string} name */
  async open(section, name) {
    await this.item(section, name).click();
  }
}
