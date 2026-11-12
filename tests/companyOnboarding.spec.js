// @ts-check
import path from 'node:path';
import { test, expect } from '@playwright/test';
import { SignupPage } from '../pages/SignupPage.js';
import { SetPasswordPage } from '../pages/SetPasswordPage.js';
import { OnboardingPage } from '../pages/OnboardingPage.js';
import { DepartmentsPage } from '../pages/DepartmentsPage.js';
import { GradesDesignationsPage } from '../pages/GradesDesignationsPage.js';
import { AdminProfilePage } from '../pages/AdminProfilePage.js';
import { AttendanceSettingsPage } from '../pages/AttendanceSettingsPage.js';
import { FinanceSetupPage } from '../pages/FinanceSetupPage.js';
import { PayrollSetupPage } from '../pages/PayrollSetupPage.js';

const OTP_CODE = '555555';

/** Unique data per run; email, phone and company must all be unused. */
function buildCompanyData() {
  const ts = Date.now().toString();
  return {
    fullName: 'QA Tester',
    email: `qa.${ts}@synclotest.com`,
    personalEmail: `qa.personal.${ts}@synclotest.com`,
    // Pakistani mobile format (default country +92): 3 followed by 9 digits.
    phone: `3${ts.slice(-9)}`,
    company: `QACorp${ts}`,
    website: `https://qacorp${ts}.com`,
    password: `Qa@${ts.slice(-6)}x`,
    department: `QA Dept ${ts.slice(-7)}`,
    designation: `QA Lead ${ts.slice(-7)}`,
    gradeCode: 'QAG1',
    shiftName: `QA Shift ${ts.slice(-7)}`,
    shiftCode: `QS${ts.slice(-6)}`, // max 8 characters
    breakTitle: `QA Break ${ts.slice(-7)}`,
    leaveName: `QA Leave ${ts.slice(-7)}`,
    leaveCode: 'QAAL',
    payrollCycleName: `QA Monthly Payroll ${ts.slice(-7)}`,
    payrollGroupName: `QA Payroll Group ${ts.slice(-7)}`,
  };
}

const companyInformation = {
  streetAddress: '12 Main Boulevard, Gulberg',
  zipCode: '54000',
  state: 'Punjab',
  city: 'Lahore',
};

// One test walks the whole wizard: each stage needs the previous one completed
// on the same company, and every signup creates a new company.
test.describe('Company onboarding', () => {
  test('new company signs up and completes onboarding', async ({ page }, testInfo) => {
    test.setTimeout(8 * 60_000);
    const data = buildCompanyData();
    await testInfo.attach('company-data', { body: JSON.stringify(data, null, 2), contentType: 'application/json' });

    await test.step('Signup on synclo.com', async () => {
      const signup = new SignupPage(page);
      await signup.goto();
      await signup.enterName(data.fullName);
      await signup.enterContact(data.email, data.phone);
      await signup.enterCompany(data.company, data.website);
      await signup.verifyOtp(OTP_CODE);

      // Redirect to the company's own subdomain, captured at runtime
      const { subdomain, origin } = await signup.waitForCompanySubdomain();
      console.log(`Company URL: ${origin}`);
      await testInfo.attach('company-url', { body: origin, contentType: 'text/plain' });
      expect(subdomain).not.toBe('');
      expect.soft(subdomain, 'subdomain is derived from the company name').toBe(data.company.toLowerCase());

      const setPassword = new SetPasswordPage(page);
      await setPassword.expectLoaded(data.fullName);
      await setPassword.setPassword(data.password);
    });

    const onboarding = new OnboardingPage(page);

    await test.step('Company Setup › Company Information', async () => {
      await onboarding.waitForLoaded();
      await onboarding.closeWelcomeDialog();

      // Values carried over from signup
      await expect(onboarding.companyNameInput).toHaveValue(data.company);
      await expect(onboarding.websiteInput).toHaveValue(data.website.replace(/^https?:\/\//, ''));
      await expect(onboarding.countrySelect).toHaveText('Pakistan');
      await expect(onboarding.officialPhoneInput).toHaveValue(data.phone);
      await expect(onboarding.companyEmailInput).toHaveValue(data.email);

      await onboarding.fillCompanyInformation(companyInformation);
      await onboarding.saveAndContinue();

      // Saved values persist when returning to the card
      await onboarding.openCompanyInformation();
      await expect(onboarding.stateSelect).toHaveText(companyInformation.state);
      await expect(onboarding.citySelect).toHaveText(companyInformation.city);
      await expect(onboarding.streetAddressInput).toHaveValue(companyInformation.streetAddress);
      await expect(onboarding.zipCodeInput).toHaveValue(companyInformation.zipCode);
    });

    await test.step('Company Setup › Departments', async () => {
      const departments = new DepartmentsPage(page);
      await onboarding.departmentsTab.click();
      await departments.expectLoaded();
      const code = await departments.createDepartment({ name: data.department, description: 'Created by automation' });
      expect(code).toMatch(/^[A-Z0-9]{1,8}$/);
      await expect(departments.card(data.department).getByText(code, { exact: true })).toBeVisible();
      await departments.saveAndContinue();
    });

    await test.step('Company Setup › Grades & Designations', async () => {
      const grades = new GradesDesignationsPage(page);
      await grades.expectLoaded();
      await grades.addDesignation(data.designation, [data.department]);
      await expect(grades.designationCard(data.designation)).toContainText('1 Department');

      await grades.openGrades();
      await grades.enableGradeSystem();
      await grades.createGrade({ code: data.gradeCode, layer: 'Top Tier', designations: [data.designation], basicSalary: '150000' });
      await expect(grades.gradesPanel.getByText(data.gradeCode, { exact: true })).toBeVisible();
      await expect(grades.gradesPanel.getByText('PKR 150,000')).toBeVisible();
      await expect(grades.gradesPanel.getByText(data.designation, { exact: true })).toBeVisible();

      await grades.completeCompanySetup();
    });

    await test.step('Admin Profile', async () => {
      const admin = new AdminProfilePage(page);
      await admin.expectLoaded();

      // Prefilled from signup / login
      const [firstName, lastName] = data.fullName.split(' ');
      await expect(admin.firstNameInput).toHaveValue(firstName);
      await expect(admin.lastNameInput).toHaveValue(lastName);
      await expect(admin.phoneInput).toHaveValue(data.phone);
      await expect(admin.workEmailInput).toHaveValue(data.email);
      await expect(admin.roleSelect).toHaveText('Super Admin');

      await admin.fillProfile({
        personalEmail: data.personalEmail,
        gender: 'Male',
        department: data.department,
        designation: data.designation,
        grade: data.gradeCode,
      });
      await admin.complete();
    });

    const attendance = new AttendanceSettingsPage(page);

    await test.step('Attendance Settings › Attendance System', async () => {
      await attendance.expectAttendanceSystemLoaded();
      await attendance.selectMethod(attendance.portalTrackingCard);
      await expect(attendance.portalConfigTitle).toBeVisible();

      // Turn on every Portal Tracking option and fill what they require.
      // Geo-fence office location is skipped (company location has no coordinates).
      for (const title of attendance.portalSwitchTitles) await attendance.enableSwitch(title);
      await expect(attendance.addOfficeLocationButton).toBeVisible();
      await attendance.addIpAddresses(['192.168.1.100']);

      await attendance.saveAttendanceSystem();
    });

    await test.step('Attendance Settings › Shift Setup', async () => {
      // A default "Morning" shift already exists; add one more.
      await expect(attendance.shiftCard('Morning')).toBeVisible();
      await attendance.addShift({
        name: data.shiftName,
        code: data.shiftCode,
        type: 'Fixed',
        start: '14:00',
        end: '23:00',
        offDays: ['Saturday', 'Sunday'],
        breakType: 'Fixed',
        breakMinutes: '60',
        breakStart: '18:00',
        breakEnd: '7:00 PM',
        rule: { category: 'Late', intervalMinutes: '15', working: 'Ignore', markAs: 'Late In' },
      });

      const card = attendance.shiftCard(data.shiftName);
      await expect(card).toContainText('Active');
      // Card text has no space between label and value (e.g. "Code:QS123456").
      await expect(card).toContainText(new RegExp(`Code:\\s*${data.shiftCode}`));
      await expect(card).toContainText(/Type:\s*Fixed/);
      await expect(card).toContainText(/Timings:\s*14:00:00 - 23:00:00/);
      await expect(card).toContainText(/Duration:\s*9h 0m/);
      await expect(card).toContainText(/Off Days:\s*Saturday, Sunday/);

      await attendance.saveShiftSetup();
    });

    await test.step('Attendance Settings › Break Setup', async () => {
      await attendance.enableBreakMapping();
      await attendance.addBreakType({
        title: data.breakTitle,
        iconPath: path.join(__dirname, 'fixtures', 'break-icon.png'),
        maxMinutes: '20',
      });
      const card = attendance.breakCard(data.breakTitle);
      await expect(card).toContainText(/Max:\s*20 mins/);
      await expect(card).toContainText('Active');

      await attendance.saveBreakSetup();
    });

    await test.step('Attendance Settings › Attendance Rules', async () => {
      await attendance.saveAttendanceRules();
    });

    await test.step('Attendance Settings › Leaves Setup', async () => {
      await attendance.enablePaidLeaves();
      await attendance.addLeaveType({
        name: data.leaveName,
        code: data.leaveCode,
        description: 'Created by automation',
        perYear: '15',
        perInstance: '5',
        perMonth: '3',
        approval: 'HR Only',
      });

      const row = attendance.leaveRow(data.leaveName);
      await expect(row.getByRole('cell')).toHaveText([data.leaveName, data.leaveCode, '15', '-', 'Active', '']);
      await expect(attendance.leavesSetupPanel).toContainText(/Total Allocated:\s*15 days/);

      await attendance.completeAttendanceSettings();
    });

    const finance = new FinanceSetupPage(page);

    await test.step('Finance Setup › Fiscal Year Setup', async () => {
      await finance.expectFiscalYearLoaded();
      await finance.setFiscalYearStart({ month: 'July', day: '1' });
      await finance.saveFiscalYear();
    });

    await test.step('Finance Setup › Banking Setup', async () => {
      const account = {
        bank: 'Bank Alfalah',
        title: 'QA Corp Operations',
        number: '0123456789012',
        iban: 'PK36ALFH0001001234567890',
        swift: 'ALFHPKKA',
        branchName: 'Gulberg Lahore',
        branchCode: '0123',
        types: ['Operating Account', 'Payroll Account'],
      };
      await finance.addBankAccount(account);

      const card = finance.bankCard(account.bank);
      await expect(card).toContainText('Active');
      await expect(card).toContainText(`Account Title: ${account.title}`);
      await expect(card).toContainText(`Account No: ${account.number}`);
      await expect(card).toContainText(`IBAN: ${account.iban}`);
      await expect(card).toContainText(`SWIFT: ${account.swift}`);
      await expect(card).toContainText('Currency: PKR');
      await expect(card).toContainText(`Branch: ${account.branchName}`);
      for (const type of account.types) await expect(card).toContainText(type);

      await finance.completeFinanceSetup();
    });

    const payroll = new PayrollSetupPage(page);

    await test.step('Payroll Setup › Payroll Cycle & Employee Payroll Groups', async () => {
      await payroll.expectLoaded();

      await payroll.addPayrollCycle({
        name: data.payrollCycleName,
        frequency: 'Monthly',
        periodType: 'Calendar Month',
        cutOff: { day: '25th', month: 'Current Month' },
        disbursement: { day: '1st', month: 'Next Month' },
      });
      await expect(payroll.row(data.payrollCycleName).getByRole('cell')).toHaveText([
        data.payrollCycleName, 'Active', 'Monthly', '25th - Current Month', '1st - Next Month', '',
      ]);

      await payroll.addPayrollGroup({
        name: data.payrollGroupName,
        payCycle: `${data.payrollCycleName} (Monthly)`,
        description: 'Created by automation',
        audience: 'All Employees',
      });
      const group = payroll.row(data.payrollGroupName).getByRole('cell');
      await expect(group.nth(1)).toHaveText(data.payrollCycleName);
      await expect(group.nth(3)).toHaveText('1'); // the admin employee

      await payroll.savePayrollCycle();
    });
  });
});
