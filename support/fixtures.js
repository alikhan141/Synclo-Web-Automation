// @ts-check
import { test as base, expect } from '@playwright/test';
import { resolveAccount } from './account.js';
import { profileFor } from './profiles.js';
import { LoginPage } from '../pages/LoginPage.js';
import { DashboardPage } from '../pages/DashboardPage.js';

/**
 * After-login specs import { test, expect } from here instead of @playwright/test.
 * Ask for what you need: test('...', async ({ dashboard, account }) => { ... }).
 * Add one fixture per new page object.
 *
 * @typedef {{
 *   account: import('./account.js').Account,
 *   profile: import('./profiles.js').AccountProfile,
 *   loginPage: LoginPage,
 *   dashboard: DashboardPage,
 * }} Fixtures
 */

/** @type {import('@playwright/test').TestType<import('@playwright/test').PlaywrightTestArgs & import('@playwright/test').PlaywrightTestOptions & Fixtures, import('@playwright/test').PlaywrightWorkerArgs & import('@playwright/test').PlaywrightWorkerOptions>} */
export const test = base.extend({
  // eslint-disable-next-line no-empty-pattern
  account: async ({}, use) => {
    await use(resolveAccount());
  },
  // What this account should show (sidebar items, optional buttons); see support/profiles.js.
  profile: async ({ account }, use) => {
    await use(profileFor(account));
  },
  loginPage: async ({ page }, use) => {
    await use(new LoginPage(page));
  },
  dashboard: async ({ page, account }, use) => {
    await use(new DashboardPage(page, account.fullName));
  },
});

export { expect };
