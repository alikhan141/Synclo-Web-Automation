// @ts-check
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { test as setup } from '../../support/fixtures.js';
import { AUTH_FILE } from '../../support/account.js';
import { SyncloApi } from '../../support/api.js';

/**
 * Logs in once through the API and saves the session for the 'app' project,
 * so after-login specs start logged in without going through the login screen.
 * The login screen itself is covered in the UI by the onboarding test.
 */
setup('log in to the test company', async ({ account }) => {
  console.log(
    `Logging in to ${account.url} as ${account.fullName} (from ${account.source === 'latest' ? 'latest onboarded company' : '.env'})`,
  );
  const state = await SyncloApi.loginState(account);
  mkdirSync(path.dirname(AUTH_FILE), { recursive: true });
  writeFileSync(AUTH_FILE, JSON.stringify(state, null, 2));
});
