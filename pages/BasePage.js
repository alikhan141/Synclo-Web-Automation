// @ts-check
import { expect } from '@playwright/test';
import { selectOption } from './components/Select.js';

/** Helpers every page object shares: dropdowns and the site's flaky-load retries. */
export class BasePage {
  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    this.page = page;
  }

  /**
   * Picks an option in a dropdown.
   * @param {import('@playwright/test').Locator} trigger
   * @param {string} option
   */
  async choose(trigger, option) {
    await selectOption(this.page, trigger, option);
  }

  /**
   * Navigates until `ready` shows. synclo.com intermittently drops a navigation
   * (HTTP2/QUIC protocol errors, blank page), so a failed load is retried.
   * @param {string} url
   * @param {import('@playwright/test').Locator} ready
   * @param {{ readyTimeout?: number, timeout?: number }} [options]
   */
  async gotoWithRetry(url, ready, { readyTimeout = 20_000, timeout = 90_000 } = {}) {
    await expect(async () => {
      if (!(await ready.isVisible())) {
        await this.page.goto(url, { waitUntil: 'domcontentloaded', timeout: 30_000 });
      }
      await expect(ready).toBeVisible({ timeout: readyTimeout });
    }).toPass({ timeout });
  }

  /**
   * Reloads while the app shows an error state, until `ready` shows.
   * @param {import('@playwright/test').Locator} ready
   * @param {import('@playwright/test').Locator} errorState e.g. "Couldn't load this page" or a Retry button
   * @param {{ timeout?: number }} [options]
   */
  async reloadUntilVisible(ready, errorState, { timeout = 90_000 } = {}) {
    await expect(async () => {
      if (await errorState.isVisible()) await this.page.reload({ waitUntil: 'domcontentloaded' });
      await expect(ready).toBeVisible({ timeout: 20_000 });
    }).toPass({ timeout });
  }
}
