// @ts-check
import { expect } from '@playwright/test';
import { BasePage } from '../BasePage.js';

/** Onboarding wizard stage 2: "Complete Your Admin Profile" (the signed-up user as an employee). */
export class AdminProfilePage extends BasePage {
  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    super(page);

    this.heading = page.getByRole('heading', { name: 'Complete Your Admin Profile' });

    // Personal Information (names and phone are prefilled from signup)
    this.firstNameInput = page.getByPlaceholder('Enter first name');
    this.lastNameInput = page.getByPlaceholder('Enter last name');
    this.personalEmailInput = page.getByPlaceholder('personal@email.com');
    this.phoneInput = page.getByPlaceholder('Phone number');
    this.genderSelect = this.#field('Gender').getByRole('combobox');

    // Employment Information: Designation needs a Department, Grade needs a Designation.
    this.departmentSelect = this.#field('Department').getByRole('combobox');
    this.designationSelect = this.#field('Designation').getByRole('combobox');
    this.gradeSelect = this.#field('Grade').getByRole('combobox');
    this.employmentTypeSelect = this.#field('Employment Type').getByRole('combobox');
    this.workModeSelect = this.#field('Work Mode').getByRole('combobox');

    // Salary Information: read-only "Auto-filled from grade" with the grade system on,
    // a typed number input when it was skipped.
    this.basicSalaryInput = page.getByPlaceholder(/^Enter (salary amount|basic salary)$/);

    // Access Details (locked, taken from the login)
    this.usernameInput = this.#field('Username').getByRole('textbox');
    this.workEmailInput = this.#field('Work Email').getByRole('textbox');
    this.roleSelect = this.#field('Role').getByRole('combobox');

    this.completeButton = page.getByRole('button', { name: 'Complete Admin Profile' });
    // Next stage: Attendance Settings
    this.attendanceSettingsHeading = page.getByRole('heading', { name: 'Portal Tracking' });
  }

  /**
   * Each field is a `div.space-y-2` holding a <label> and its control.
   * @param {string} label
   */
  #field(label) {
    return this.page
      .locator('div.space-y-2')
      .filter({ has: this.page.locator('label', { hasText: new RegExp(`^${label}`) }) });
  }

  async expectLoaded() {
    await expect(this.heading).toBeVisible({ timeout: 30_000 });
  }

  /**
   * Pass `grade` when the grade system is on (salary is filled from it), or `basicSalary` when it was skipped.
   * @param {{ personalEmail: string, gender: string, department: string, designation: string, grade?: string, basicSalary?: string }} profile
   */
  async fillProfile({ personalEmail, gender, department, designation, grade, basicSalary }) {
    await this.personalEmailInput.fill(personalEmail);
    await this.choose(this.genderSelect, gender);
    await this.choose(this.departmentSelect, department);
    await this.choose(this.designationSelect, designation);
    if (grade) await this.choose(this.gradeSelect, grade);
    if (basicSalary) await this.basicSalaryInput.fill(basicSalary);
  }

  async complete() {
    await this.completeButton.click();
    await expect(this.attendanceSettingsHeading).toBeVisible({ timeout: 30_000 });
  }
}
