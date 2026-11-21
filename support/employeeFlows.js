// @ts-check
import { SetPasswordPage } from '../pages/auth/SetPasswordPage.js';
import { ProfileCompletionPage } from '../pages/employeePortal/ProfileCompletionPage.js';

/**
 * Employee side of the invitation, for specs that need a submitted profile as setup:
 * opens the invite link in a clean context (no admin session), sets the password and
 * completes the profile wizard (required fields only, optional steps skipped).
 * tests/employeeOnboarding.spec.js checks these screens in detail; this just gets through them.
 *
 * @param {import('@playwright/test').Browser} browser
 * @param {{ inviteLink: string, fullName: string }} employee
 * @param {string} password
 */
export async function acceptInviteAndCompleteProfile(browser, employee, password) {
  const context = await browser.newContext({ storageState: { cookies: [], origins: [] } });
  try {
    const page = await context.newPage();
    const setPassword = new SetPasswordPage(page);
    const wizard = new ProfileCompletionPage(page);
    await page.goto(employee.inviteLink);
    await setPassword.expectLoaded(employee.fullName);
    await setPassword.setPassword(password);
    await wizard.start();
    await wizard.fillPersonalInformation({ dateOfBirth: '1995-05-15', gender: 'Male' });
    await wizard.skipOptionalSteps();
    await wizard.completeOnboarding();
  } finally {
    await context.close();
  }
}
