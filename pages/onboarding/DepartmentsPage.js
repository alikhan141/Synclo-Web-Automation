// @ts-check
import { expect } from '@playwright/test';
import { BasePage } from '../BasePage.js';

/** Onboarding wizard step 2: Departments tab and its Create / Edit / Delete dialogs. */
export class DepartmentsPage extends BasePage {
  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    super(page);

    this.tab = page.getByRole('tab', { name: 'Departments' });
    this.panel = page.getByRole('tabpanel', { name: 'Departments' });
    this.heading = this.panel.getByRole('heading', { name: 'Department Creation', level: 2 });
    this.addDepartmentButton = this.panel.getByRole('button', { name: 'Add Department', exact: true });
    // Each department is a bordered card: h3 name, code paragraph, optional "Reports to: <parent>", Edit/Delete.
    this.cards = this.panel.locator('div.rounded-xl.border-2');

    // Create / Edit dialog (same form, different title and submit button)
    this.createDialog = page.getByRole('dialog', { name: 'Create Department' });
    this.editDialog = page.getByRole('dialog', { name: 'Edit Department' });
    this.form = this.createDialog.or(this.editDialog);
    this.nameInput = this.form.getByPlaceholder('e.g., Human Resources');
    this.codeInput = this.form.getByPlaceholder('e.g., HR');
    this.parentSelect = this.form.getByRole('combobox');
    this.headSearchInput = this.form.getByPlaceholder('Search employee by name...');
    this.descriptionInput = this.form.getByPlaceholder('Brief description of the department');
    this.createButton = this.createDialog.getByRole('button', { name: 'Create Department' });
    this.updateButton = this.editDialog.getByRole('button', { name: 'Update Department' });
    this.cancelButton = this.form.getByRole('button', { name: 'Cancel' });

    // Delete confirmation
    this.deleteDialog = page.getByRole('dialog', { name: 'Delete Department' });
    this.confirmDeleteButton = this.deleteDialog.getByRole('button', { name: 'Delete Department' });

    this.saveAndContinueButton = page.getByRole('button', { name: 'Save & Continue' });
    this.gradesTab = page.getByRole('tab', { name: 'Grades & Designations' });
  }

  /** @param {string} name */
  card(name) {
    return this.cards.filter({ has: this.page.getByRole('heading', { name, exact: true, level: 3 }) });
  }

  async expectLoaded() {
    await expect(this.tab).toHaveAttribute('aria-selected', 'true');
    await expect(this.heading).toBeVisible();
  }

  async openCreateDialog() {
    await this.addDepartmentButton.click();
    await expect(this.createDialog).toBeVisible();
  }

  /**
   * Picks a parent in the Radix select (options render outside the dialog).
   * @param {string} parent
   */
  async selectParent(parent) {
    await this.parentSelect.click();
    await this.page.getByRole('option', { name: parent, exact: true }).click();
    await expect(this.parentSelect).toHaveText(parent);
  }

  /**
   * Fills the open form. Code is left as auto-suggested unless given.
   * @param {{ name?: string, code?: string, parent?: string, description?: string }} data
   */
  async fillForm({ name, code, parent, description }) {
    if (name !== undefined) await this.nameInput.fill(name);
    if (code !== undefined) await this.codeInput.fill(code);
    if (parent) await this.selectParent(parent);
    if (description !== undefined) await this.descriptionInput.fill(description);
  }

  /**
   * Creates a department and returns the code that was saved (auto-suggested if none given).
   * @param {{ name: string, code?: string, parent?: string, description?: string }} data
   */
  async createDepartment(data) {
    await this.openCreateDialog();
    await this.fillForm(data);
    const code = await this.codeInput.inputValue();
    await this.createButton.click();
    await expect(this.createDialog).toBeHidden();
    await expect(this.card(data.name)).toBeVisible();
    return code;
  }

  /**
   * @param {string} currentName
   * @param {{ name?: string, code?: string, parent?: string, description?: string }} changes
   */
  async editDepartment(currentName, changes) {
    await this.card(currentName).getByRole('button', { name: 'Edit' }).click();
    await expect(this.editDialog).toBeVisible();
    await expect(this.nameInput).toHaveValue(currentName);
    await this.fillForm(changes);
    await this.updateButton.click();
    await expect(this.editDialog).toBeHidden();
  }

  /** @param {string} name */
  async deleteDepartment(name) {
    await this.card(name).getByRole('button', { name: 'Delete' }).click();
    await expect(this.deleteDialog).toBeVisible();
    await expect(this.deleteDialog).toContainText(`Are you sure you want to delete "${name}"?`);
    await this.confirmDeleteButton.click();
    await expect(this.deleteDialog).toBeHidden();
  }

  async saveAndContinue() {
    await this.saveAndContinueButton.click();
    await expect(this.gradesTab).toHaveAttribute('aria-selected', 'true', { timeout: 30_000 });
  }
}
