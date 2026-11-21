// @ts-check
import { AppPage } from '../../AppPage.js';

/** Admin view of one employee (/ViewEditEmployeeProfile?id=...), opened from the Employee Directory. */
export class EmployeeProfilePage extends AppPage {
  /**
   * @param {import('@playwright/test').Page} page
   * @param {string} userName
   */
  constructor(page, userName) {
    super(page, userName);
    this.heading = page.getByRole('heading', { name: 'Employee Profile', level: 1 });
    this.backToEmployeesButton = page.getByRole('button', { name: 'Back to Employees' });

    this.profileTab = page.getByRole('tab', { name: 'Employee Profile' });
    this.bankingTab = page.getByRole('tab', { name: 'Banking Information' });
    this.attendanceTab = page.getByRole('tab', { name: 'Attendance History' });
    this.lifecycleTab = page.getByRole('tab', { name: 'Employment Lifecycle' });

    this.profilePanel = page.getByRole('tabpanel', { name: 'Employee Profile' });
    this.employeeName = this.profilePanel.getByRole('heading', { level: 2 });
    this.employeeCode = this.employeeName.locator('xpath=following-sibling::p[1]');
    this.showPasswordButton = this.profilePanel.getByRole('button', { name: 'Show password' });

    // Employment Details › Edit opens "Edit Job Details". Setting the statuses here is how
    // an admin approves a submitted profile (there is no separate Approve button).
    this.editJobDetailsButton = this.profilePanel.getByRole('button', { name: 'Edit', exact: true });
    this.jobDetailsDialog = page.getByRole('dialog', { name: 'Edit Job Details' });
    this.joiningDateInput = this.jobDetailsDialog.locator('input[type="date"]');
    this.saveJobDetailsButton = this.jobDetailsDialog.getByRole('button', { name: 'Save Changes' });
  }

  /**
   * A select in the Edit Job Details dialog, found by its label.
   * @param {'Salary Mode' | 'Employment Type' | 'Work Mode' | 'Employee Status' | 'System Status' | 'Duration of Probation Period'} label
   */
  jobDetailsSelect(label) {
    return this.jobDetailsDialog
      .getByText(new RegExp(`^${label}`))
      .locator('xpath=following::*[@role="combobox"][1]');
  }

  /**
   * Approves a submitted profile: fills the required job details and sets the statuses.
   * @param {{ joiningDate: string, salaryMode: string, employmentType: string, workMode: string,
   *   employeeStatus: string, systemStatus: string }} job joiningDate as YYYY-MM-DD
   */
  async approveWithJobDetails(job) {
    await this.editJobDetailsButton.click();
    await this.jobDetailsDialog.waitFor();
    await this.choose(this.jobDetailsSelect('Salary Mode'), job.salaryMode);
    await this.joiningDateInput.fill(job.joiningDate);
    await this.choose(this.jobDetailsSelect('Employment Type'), job.employmentType);
    await this.choose(this.jobDetailsSelect('Work Mode'), job.workMode);
    await this.choose(this.jobDetailsSelect('Employee Status'), job.employeeStatus);
    await this.choose(this.jobDetailsSelect('System Status'), job.systemStatus);
    await this.saveJobDetailsButton.click();
    await this.jobDetailsDialog.waitFor({ state: 'hidden', timeout: 30_000 });
  }

  /** The encrypted employee id in the URL, as the employee API expects it. */
  encryptedId() {
    const id = new URL(this.page.url()).searchParams.get('id');
    if (!id) throw new Error(`No employee id in ${this.page.url()}`);
    return id;
  }

  /**
   * The value shown under a field label, e.g. 'Department' or 'Account Password'.
   * @param {string} label
   */
  field(label) {
    return this.profilePanel.getByText(label, { exact: true }).locator('xpath=following-sibling::*[1]');
  }
}
