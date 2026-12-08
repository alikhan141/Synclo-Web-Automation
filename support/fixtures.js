// @ts-check
import { test as base, expect } from '@playwright/test';
import { resolveAccount, AUTH_FILE } from './account.js';
import { profileFor } from './profiles.js';
import { SyncloApi } from './api.js';
import { CheckInPrompt } from '../pages/components/CheckInPrompt.js';
import { LoginPage } from '../pages/auth/LoginPage.js';
import { DashboardPage } from '../pages/dashboard/DashboardPage.js';
import { EmployeeDirectoryPage } from '../pages/manageCompany/peopleManager/EmployeeDirectoryPage.js';
import { EmployeeProfilePage } from '../pages/manageCompany/peopleManager/EmployeeProfilePage.js';
import { ProfileUpdatesPage } from '../pages/manageCompany/peopleManager/ProfileUpdatesPage.js';
import { OrganizationSetupPage } from '../pages/manageCompany/organizationSetup/OrganizationSetupPage.js';
import { CompanySetupPage } from '../pages/manageCompany/companySetup/CompanySetupPage.js';
import { AttendanceConfigurationPage } from '../pages/manageCompany/attendance/AttendanceConfigurationPage.js';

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
 *   employeeDirectory: EmployeeDirectoryPage,
 *   employeeProfile: EmployeeProfilePage,
 *   profileUpdates: ProfileUpdatesPage,
 *   organizationSetup: OrganizationSetupPage,
 *   companySetup: CompanySetupPage,
 *   attendanceConfiguration: AttendanceConfigurationPage,
 *   api: SyncloApi,
 * }} Fixtures
 */

/** @type {import('@playwright/test').TestType<import('@playwright/test').PlaywrightTestArgs & import('@playwright/test').PlaywrightTestOptions & Fixtures, import('@playwright/test').PlaywrightWorkerArgs & import('@playwright/test').PlaywrightWorkerOptions>} */
export const test = base.extend({
  // Every after-login page: close the "Mark Check-in" prompt whenever it shows up.
  page: async ({ page }, use) => {
    await new CheckInPrompt(page).dismissAutomatically();
    await use(page);
  },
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
  employeeDirectory: async ({ page, account }, use) => {
    await use(new EmployeeDirectoryPage(page, account.fullName));
  },
  employeeProfile: async ({ page, account }, use) => {
    await use(new EmployeeProfilePage(page, account.fullName));
  },
  profileUpdates: async ({ page, account }, use) => {
    await use(new ProfileUpdatesPage(page, account.fullName));
  },
  organizationSetup: async ({ page, account }, use) => {
    await use(new OrganizationSetupPage(page, account.fullName));
  },
  companySetup: async ({ page, account }, use) => {
    await use(new CompanySetupPage(page, account.fullName));
  },
  attendanceConfiguration: async ({ page, account }, use) => {
    await use(new AttendanceConfigurationPage(page, account.fullName));
  },
  // Backend calls for fast data setup; logged in with the session saved by auth.setup.js.
  api: async ({ account }, use) => {
    const api = await SyncloApi.fromStorageState(AUTH_FILE, account.url);
    await use(api);
    // Runs even when the test fails: remove the employees the test created.
    await api.cleanup();
    await api.dispose();
  },
});

export { expect };
