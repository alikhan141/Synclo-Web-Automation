// @ts-check
import { test, expect } from '../../../support/fixtures.js';

// Manage Company › Organization Setup. Every card is checked against the company's API data.
// Read-only: no Add, Edit, Delete, Bulk Upload or Enable Job Roles clicks.

/** "1 Department", "9 Departments" */
const plural = (/** @type {number} */ n, /** @type {string} */ word) => `${n} ${word}${n === 1 ? '' : 's'}`;

test('organization setup shows the company departments, designations, grades and job roles', async ({
  api,
  organizationSetup: org,
}) => {
  const [company, departments, designations, grades, jobRolesEnabled] = await Promise.all([
    api.company(),
    api.departments(),
    api.designations(),
    api.grades(),
    api.isJobRoleEnabled(),
  ]);

  await org.goto();

  await test.step('Departments tab lists every department', async () => {
    await expect(org.tab('Departments')).toHaveAttribute('aria-selected', 'true');
    await expect(org.departmentsHeading).toBeVisible();
    await expect(org.addDepartmentButton).toBeEnabled();
    await expect(org.cardTitles()).toHaveCount(departments.length);
    for (const department of departments) {
      const card = org.card(department.name);
      await expect(card, department.name).toContainText(department.code);
      await expect(card, department.name).toContainText(plural(department.employeeCount, 'Employee'));
      await expect(card.getByRole('button', { name: 'Edit' })).toBeEnabled();
      await expect(card.getByRole('button', { name: 'Delete' })).toBeEnabled();
    }
  });

  await test.step('Designations tab lists every designation with its counts', async () => {
    await org.openTab('Designations');
    await expect(org.designationsHeading).toBeVisible();
    await expect(org.addDesignationsButton).toBeEnabled();
    await expect(org.cardTitles()).toHaveCount(designations.length);
    for (const designation of designations) {
      const card = org.card(designation.name);
      await expect(card, designation.name).toContainText(plural(designation.employeeCount, 'Employee'));
      await expect(card, designation.name).toContainText(plural(designation.departmentCount, 'Department'));
    }
  });

  await test.step('Grades tab shows each grade with salary and designations', async () => {
    await org.openTab('Grades');
    if (!company.gradeSystemEnabled) {
      // Skipped during onboarding: the tab offers to turn it on instead of listing grades.
      await expect(org.gradeSystemDisabledHeading).toBeVisible();
      await expect(org.enableGradeSystemButton).toBeEnabled();
      return;
    }
    await expect(org.gradesHeading).toBeVisible();
    await expect(org.addGradeButton).toBeEnabled();
    await expect(org.bulkUploadButton).toBeEnabled();
    // Level-3 headings here are grade layers ("Top Tier"), each grouping its grade cards.
    await expect(org.cardTitles()).toHaveCount(new Set(grades.map((g) => g.gradeLayerName)).size);
    await expect(org.gradeCards()).toHaveCount(grades.length);
    for (const grade of grades) {
      const card = org.gradeCard(grade.code, org.gradeLayer(grade.gradeLayerName));
      await expect(card, grade.code).toBeVisible();
      await expect(card).toContainText(`${company.currency} ${grade.fixedSalary.toLocaleString('en-US')}`);
      await expect(card).toContainText(`Designation (${grade.designationTitle.length})`);
      for (const { name } of grade.designationTitle) await expect(card).toContainText(name);
      await expect(card).toContainText(plural(grade.mappedEmployeeCount, 'employee'));
    }
  });

  await test.step('Job Roles tab matches the job-role setting', async () => {
    await org.openTab('Job Roles');
    await expect(org.jobRolesHeading).toBeVisible();
    // Can only be configured once, so it's asserted from the API value, never toggled.
    await expect(org.enableJobRolesButton).toHaveCount(jobRolesEnabled ? 0 : 1);
    if (!jobRolesEnabled) await expect(org.jobRolesOnceNote).toBeVisible();
  });
});
