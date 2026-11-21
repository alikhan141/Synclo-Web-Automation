// @ts-check
import { test as setup } from '../../support/fixtures.js';
import { AUTH_FILE } from '../../support/account.js';

/** Logs in once and saves the session for the 'app' project. */
setup('log in to the test company', async ({ page, account, loginPage }) => {
  console.log(`Logging in to ${account.url} as ${account.fullName} (from ${account.source === 'latest' ? 'latest onboarded company' : '.env'})`);
  await loginPage.goto(account.url);
  await loginPage.login(account.username, account.password);
  await page.context().storageState({ path: AUTH_FILE });
});
