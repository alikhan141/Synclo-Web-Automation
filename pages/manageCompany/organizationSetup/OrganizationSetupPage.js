// @ts-check
import { expect } from '@playwright/test';
import { AppPage } from '../../AppPage.js';

/** @typedef {'Departments' | 'Designations' | 'Grades' | 'Job Roles'} OrganizationTab */

/** Manage Company › Organization Setup (/organization-setup): departments, designations, grades and job roles. */
export class OrganizationSetupPage extends AppPage {
  /**
   * @param {import('@playwright/test').Page} page
   * @param {string} userName
   */
  constructor(page, userName) {
    super(page, userName);
    this.heading = page.getByRole('heading', { name: 'Organizational Setup', level: 1 });
    this.panel = page.getByRole('tabpanel');

    // Departments tab
    this.departmentsHeading = this.panel.getByRole('heading', { name: 'Department Creation', level: 2 });
    this.addDepartmentButton = this.panel.getByRole('button', { name: 'Add Department', exact: true });
    this.addAnotherDepartmentButton = this.panel.getByRole('button', { name: 'Add Another Department' });

    // Designations tab
    this.designationsHeading = this.panel.getByRole('heading', { name: 'Designation Mapping', level: 2 });
    this.addDesignationsButton = this.panel.getByRole('button', { name: 'Add Designations', exact: true });
    this.addMoreDesignationsButton = this.panel.getByRole('button', { name: 'Add More Designations' });

    // Grades tab
    this.gradesHeading = this.panel.getByRole('heading', { name: 'Grade Management', level: 2 });
    this.bulkUploadButton = this.panel.getByRole('button', { name: 'Bulk Upload' });
    this.addGradeButton = this.panel.getByRole('button', { name: 'Add Grade' });
    // Shown instead when the grade system was skipped
    this.gradeSystemDisabledHeading = this.panel.getByRole('heading', { name: 'Grade System Disabled' });
    this.enableGradeSystemButton = this.panel.getByRole('button', { name: 'Enable Grade System' });

    // Job Roles tab
    this.jobRolesHeading = this.panel.getByRole('heading', { name: 'Job Roles', level: 2 });
    this.enableJobRolesButton = this.panel.getByRole('button', { name: 'Enable Job Roles' });
    this.jobRolesOnceNote = this.panel.getByText('This setting can only be configured once.');
  }

  async goto() {
    await this.gotoWithRetry('/organization-setup', this.heading, { readyTimeout: 45_000 });
  }

  /** @param {OrganizationTab} name */
  tab(name) {
    return this.page.getByRole('tab', { name });
  }

  /** @param {OrganizationTab} name */
  async openTab(name) {
    await this.tab(name).click();
    await expect(this.tab(name)).toHaveAttribute('aria-selected', 'true');
  }

  /** Card titles (level-3 headings) in the open tab. */
  cardTitles() {
    return this.panel.getByRole('heading', { level: 3 });
  }

  /**
   * Department or designation card: the innermost block holding its title and Edit button.
   * @param {string} title
   */
  card(title) {
    return this.panel
      .locator('div')
      .filter({ has: this.page.getByRole('heading', { name: title, exact: true, level: 3 }) })
      .filter({ has: this.page.getByRole('button', { name: 'Edit' }) })
      .last();
  }

  /** Every grade card (each shows a "Fixed Salary" label). */
  gradeCards() {
    return this.panel.getByText('Fixed Salary', { exact: true });
  }

  /**
   * Grades are grouped under a grade layer header (level-3 heading, e.g. "Top Tier").
   * @param {string} layerName
   */
  gradeLayer(layerName) {
    return this.panel
      .locator('div')
      .filter({ has: this.page.getByRole('heading', { name: layerName, exact: true, level: 3 }) })
      .filter({ hasText: 'Fixed Salary' })
      .last();
  }

  /**
   * Grade card, identified by its code badge.
   * @param {string} code e.g. 'BDG1'
   * @param {import('@playwright/test').Locator} [within] e.g. gradeLayer('Top Tier')
   */
  gradeCard(code, within = this.panel) {
    return within
      .locator('div')
      .filter({ has: this.page.getByText(code, { exact: true }) })
      .filter({ hasText: 'Fixed Salary' })
      .last();
  }
}
