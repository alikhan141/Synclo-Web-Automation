// @ts-check
import { BasePage } from './BasePage.js';
import { Header } from './components/Header.js';
import { Sidebar } from './components/Sidebar.js';

/** Base for every after-login page: adds the shared header and sidebar. */
export class AppPage extends BasePage {
  /**
   * @param {import('@playwright/test').Page} page
   * @param {string} userName display name of the logged-in user
   */
  constructor(page, userName) {
    super(page);
    this.header = new Header(page, userName);
    this.sidebar = new Sidebar(page);
  }
}
