// @ts-check
import { expect } from '@playwright/test';
import { BasePage } from '../BasePage.js';

/**
 * Onboarding wizard step 3: Grades & Designations tab, with sub-tabs
 * Designations, Grades and Job Roles. Its footer button "Complete Company Setup"
 * finishes the Company Setup stage and moves on to Admin Profile.
 */
export class GradesDesignationsPage extends BasePage {
  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    super(page);

    this.tab = page.getByRole('tab', { name: 'Grades & Designations' });
    this.panel = page.getByRole('tabpanel', { name: 'Grades & Designations' });

    // Designations sub-tab
    this.designationsTab = page.getByRole('tab', { name: 'Designations', exact: true });
    this.designationsPanel = page.getByRole('tabpanel', { name: 'Designations', exact: true });
    this.addDesignationsButton = this.designationsPanel.getByRole('button', { name: 'Add Designations' });
    this.mapDialog = page.getByRole('dialog', { name: 'Map Designations to Departments' });
    this.customDesignationsInput = this.mapDialog.getByRole('textbox');
    this.addToListButton = this.mapDialog.getByRole('button', { name: 'Add to List Below' });
    this.mapSelectedButton = this.mapDialog.getByRole('button', { name: 'Map Selected' });
    this.mappingSuccessDialog = page.getByRole('dialog', { name: 'Mapping successful!' });
    this.mappingDoneButton = this.mappingSuccessDialog.getByRole('button', { name: 'Done' });

    // Grades sub-tab
    this.gradesTab = page.getByRole('tab', { name: 'Grades', exact: true });
    this.gradesPanel = page.getByRole('tabpanel', { name: 'Grades', exact: true });
    this.enableGradeSystemButton = this.gradesPanel.getByRole('button', { name: 'Enable Grade System' });
    this.skipGradeSystemButton = this.gradesPanel.getByRole('button', { name: 'Skip Grade System' });
    this.gradeSystemDisabledHeading = this.gradesPanel.getByRole('heading', { name: 'Grade System Disabled' });
    this.createGradeButton = this.gradesPanel.getByRole('button', { name: /^(Create|Add) Grade$/ });
    this.gradeDialog = page.getByRole('dialog', { name: 'Create Grade' });
    this.gradeCodeInput = this.gradeDialog.getByPlaceholder('e.g., G1');
    this.layerSelect = this.gradeDialog.getByRole('combobox');
    this.basicSalaryInput = this.gradeDialog.getByPlaceholder('e.g., 150000');
    this.submitGradeButton = this.gradeDialog.getByRole('button', { name: 'Create Grade' });

    // Job Roles sub-tab (optional, configurable once; not enabled here)
    this.jobRolesTab = page.getByRole('tab', { name: 'Job Roles', exact: true });

    this.completeCompanySetupButton = page.getByRole('button', { name: 'Complete Company Setup' });
    this.setupCompleteDialog = page.getByRole('dialog', { name: 'Company Setup Complete!' });
    this.adminProfileHeading = page.getByRole('heading', { name: 'Complete Your Admin Profile' });
  }

  /**
   * Checkboxes have no accessible name; each sits in a row next to its label text.
   * @param {import('@playwright/test').Locator} scope
   * @param {string} label
   */
  #checkbox(scope, label) {
    return scope
      .locator('div.flex.items-center.gap-2')
      .filter({ has: this.page.getByText(label, { exact: true }) })
      .getByRole('checkbox');
  }

  /** @param {string} name */
  designationCard(name) {
    return this.designationsPanel
      .locator('div')
      .filter({ has: this.page.getByRole('heading', { name, exact: true, level: 3 }) })
      .filter({ has: this.page.getByRole('button', { name: 'Edit' }) })
      .last();
  }

  async expectLoaded() {
    await expect(this.tab).toHaveAttribute('aria-selected', 'true');
    await expect(this.designationsTab).toHaveAttribute('aria-selected', 'true');
    await expect(this.designationsPanel.getByRole('heading', { name: 'Designation Mapping' })).toBeVisible();
  }

  /**
   * Adds a custom designation and maps it to the given departments.
   * @param {string} designation
   * @param {string[]} departments
   */
  async addDesignation(designation, departments) {
    await this.addDesignationsButton.click();
    await expect(this.mapDialog).toBeVisible();
    await this.customDesignationsInput.fill(designation);
    await this.addToListButton.click();

    const designationBox = this.#checkbox(this.mapDialog, designation);
    await expect(designationBox).toBeVisible();
    await designationBox.check();
    for (const department of departments) await this.#checkbox(this.mapDialog, department).check();

    await this.mapSelectedButton.click();
    await expect(this.mappingSuccessDialog).toContainText(designation);
    await this.mappingDoneButton.click();
    await expect(this.mappingSuccessDialog).toBeHidden();
  }

  async openGrades() {
    await this.gradesTab.click();
    await expect(this.gradesTab).toHaveAttribute('aria-selected', 'true');
  }

  async skipGradeSystem() {
    await this.skipGradeSystemButton.click();
    await expect(this.skipGradeSystemButton).toBeHidden();
    await expect(this.gradeSystemDisabledHeading).toBeVisible();
  }

  async enableGradeSystem() {
    await this.enableGradeSystemButton.click();
    await expect(this.gradesPanel.getByRole('heading', { name: 'Grade Management' })).toBeVisible();
  }

  /**
   * @param {{ code: string, layer: string, designations: string[], basicSalary: string }} grade
   */
  async createGrade({ code, layer, designations, basicSalary }) {
    await this.createGradeButton.click();
    await expect(this.gradeDialog).toBeVisible();
    await this.gradeCodeInput.fill(code);
    await this.layerSelect.click();
    await this.page.getByRole('option', { name: layer, exact: true }).click();
    await expect(this.layerSelect).toHaveText(layer);
    for (const designation of designations) await this.#checkbox(this.gradeDialog, designation).check();
    await this.basicSalaryInput.fill(basicSalary);
    await this.submitGradeButton.click();
    await expect(this.gradeDialog).toBeHidden();
  }

  async completeCompanySetup() {
    await this.completeCompanySetupButton.click();
    await expect(this.setupCompleteDialog).toBeVisible({ timeout: 30_000 });
    await expect(this.adminProfileHeading).toBeVisible({ timeout: 30_000 });
  }
}
