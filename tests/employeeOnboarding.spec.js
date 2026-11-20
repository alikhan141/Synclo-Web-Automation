// @ts-check
import { test, expect } from '../support/fixtures.js';
import { SetPasswordPage } from '../pages/SetPasswordPage.js';
import { ProfileCompletionPage } from '../pages/ProfileCompletionPage.js';

// An invited employee accepts the invitation: opens the invite link in a clean browser
// (no admin session), sets a password and completes the "Complete Your Profile" wizard.
// The employee is created through the API; the admin-side result is checked through the API.

const FIRST_NAMES = ['Ali', 'Ayesha', 'Hassan', 'Fatima', 'Usama', 'Mahnoor', 'Saad', 'Iqra'];
const LAST_NAMES = ['Javed', 'Rehman', 'Aslam', 'Nawaz', 'Shah', 'Akhtar', 'Raza', 'Khalid'];
const pick = (/** @type {string[]} */ list) => list[Math.floor(Math.random() * list.length)];

test('invited employee sets a password and completes their profile', async ({ api, browser }) => {
  const employee = await test.step('Create an employee through the API', async () => {
    const created = await api.createEmployee({ firstName: pick(FIRST_NAMES), lastName: pick(LAST_NAMES), ...(await api.defaultPlacement()) });
    const { inviteLink } = await api.employeeById(created.employeeId);
    expect(inviteLink, 'invite link').toMatch(/^https:\/\/[^/]+\.synclo\.com\/activate\?token=/);
    const password = `Emp@${Date.now().toString().slice(-6)}x`;
    console.log(`Created ${created.fullName} (${created.employeeCode}), login ${created.workEmail} / ${password}`);
    return { ...created, inviteLink: /** @type {string} */ (inviteLink), password };
  });

  // Clean context, like an incognito window: nothing from the admin session.
  const context = await browser.newContext({ storageState: { cookies: [], origins: [] } });
  const page = await context.newPage();
  const setPassword = new SetPasswordPage(page);
  const wizard = new ProfileCompletionPage(page);

  try {
    await test.step('Open the invite link and set a password', async () => {
      await page.goto(employee.inviteLink);
      await setPassword.expectLoaded(employee.fullName);
      await setPassword.setPassword(employee.password);
    });

    await test.step('Personal Information: prefilled details, add date of birth and gender', async () => {
      await wizard.start();
      await expect(wizard.firstNameInput).toHaveValue(employee.firstName);
      await expect(wizard.lastNameInput).toHaveValue(employee.lastName);
      await expect(wizard.personalEmailInput).toHaveValue(employee.email);
      await wizard.fillPersonalInformation({ dateOfBirth: '1995-05-15', gender: 'Male' });
    });

    await test.step('Skip the optional steps', async () => {
      await wizard.skipOptionalSteps();
    });

    await test.step('Profile Preview shows the entered details', async () => {
      await expect(wizard.previewValue('First Name')).toHaveText(employee.firstName);
      await expect(wizard.previewValue('Last Name')).toHaveText(employee.lastName);
      await expect(wizard.previewValue('Email')).toHaveText(employee.email);
      await expect(wizard.previewValue('Date of Birth')).toHaveText('5/15/1995');
      await expect(wizard.previewValue('Gender')).toHaveText('Male');
    });

    await test.step('Complete onboarding: profile goes to review', async () => {
      await wizard.completeOnboarding();
      const record = await api.employeeById(employee.employeeId);
      expect(record.profileCompleted, 'profileCompleted').toBe(true);
      expect(record.systemStatusName, 'system status').toBe('Pending');
    });
  } finally {
    await context.close();
  }
});
