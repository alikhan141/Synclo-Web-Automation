// @ts-check
import { expect } from '@playwright/test';
import { BasePage } from '../BasePage.js';

/**
 * Employee's own first login, after setting the password (/employeefirstlogin):
 * "Welcome to Your Employee Portal" → Complete Your Profile wizard → Profile Ready for Review.
 * Steps: 1 Personal Information, 2 Academic Details, 3 Work Experience, 4 Documents, 5 Profile Preview.
 * Steps 2-4 are optional and have a Skip button.
 */
export class ProfileCompletionPage extends BasePage {
  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    super(page);
    this.startButton = page.getByRole('button', { name: 'Start Profile Completion' });
    this.wizardHeading = page.getByRole('heading', { name: 'Complete Your Profile', level: 1 });

    // Step 1: Personal Information (name, emails and phone come prefilled from the invite)
    this.firstNameInput = page.getByPlaceholder('Enter first name');
    this.lastNameInput = page.getByPlaceholder('Enter last name');
    this.personalEmailInput = page.getByPlaceholder('personal@email.com');
    this.dateOfBirthInput = page.locator('input[type="date"]');
    this.genderSelect = page.getByRole('combobox').filter({ hasText: /Select gender|^Male$|^Female$/ });

    this.backButton = page.getByRole('button', { name: 'Back' });
    this.skipButton = page.getByRole('button', { name: 'Skip' });
    this.saveAndContinueButton = page.getByRole('button', { name: 'Save & Continue' });
    this.completeOnboardingButton = page.getByRole('button', { name: 'Complete Onboarding' });
    this.readyForReviewHeading = page.getByRole('heading', { name: 'Profile Ready for Review' });
  }

  /** @param {'Basic Information' | 'Academic Details' | 'Work Experience' | 'Documents'} name */
  stepHeading(name) {
    return this.page.getByRole('heading', { name, level: 2 });
  }

  /** A value on the Profile Preview step, e.g. 'Gender'. @param {string} label */
  previewValue(label) {
    return this.page.getByText(label, { exact: true }).locator('xpath=following-sibling::*[1]');
  }

  /** Opens the wizard from the welcome screen (skipped when it is already open). */
  async start() {
    await expect(this.startButton.or(this.wizardHeading)).toBeVisible({ timeout: 60_000 });
    if (await this.startButton.isVisible()) await this.startButton.click();
    await expect(this.wizardHeading).toBeVisible();
  }

  /**
   * Fills the required fields of step 1 and saves.
   * @param {{ dateOfBirth: string, gender: 'Male' | 'Female' }} details dateOfBirth as YYYY-MM-DD
   */
  async fillPersonalInformation(details) {
    await expect(this.stepHeading('Basic Information')).toBeVisible();
    await this.dateOfBirthInput.fill(details.dateOfBirth);
    await this.choose(this.genderSelect, details.gender);
    await this.saveAndContinueButton.click();
    await expect(this.stepHeading('Academic Details')).toBeVisible({ timeout: 30_000 });
  }

  /** Skips Academic Details, Work Experience and Documents, ending on Profile Preview. */
  async skipOptionalSteps() {
    for (const step of /** @type {const} */ (['Academic Details', 'Work Experience', 'Documents'])) {
      await expect(this.stepHeading(step)).toBeVisible({ timeout: 30_000 });
      await this.skipButton.click();
    }
    await expect(this.completeOnboardingButton).toBeVisible({ timeout: 30_000 });
  }

  async completeOnboarding() {
    await this.completeOnboardingButton.click();
    await expect(this.readyForReviewHeading).toBeVisible({ timeout: 30_000 });
  }
}
