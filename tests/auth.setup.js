// @ts-check
import { test as setup } from '@playwright/test';
import { LoginPage } from '../pages/LoginPage.js';
import { AUTH_FILE } from '../playwright.config.js';

/** Logs in once to the QA account and saves the session for the 'app' project. */
setup('log in to QA account', async ({ page }) => {
  const { SYNCLO_URL, SYNCLO_USERNAME, SYNCLO_PASSWORD } = process.env;
  if (!SYNCLO_URL || !SYNCLO_USERNAME || !SYNCLO_PASSWORD) {
    throw new Error('Set SYNCLO_URL, SYNCLO_USERNAME and SYNCLO_PASSWORD in .env (copy .env.example).');
  }

  const login = new LoginPage(page);
  await login.goto(SYNCLO_URL);
  await login.login(SYNCLO_USERNAME, SYNCLO_PASSWORD);
  await page.context().storageState({ path: AUTH_FILE });
});
