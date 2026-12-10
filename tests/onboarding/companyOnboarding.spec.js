// @ts-check
import path from 'node:path';
import { test, expect } from '@playwright/test';
import { SignupPage } from '../../pages/auth/SignupPage.js';
import { SetPasswordPage } from '../../pages/auth/SetPasswordPage.js';
import { OnboardingPage } from '../../pages/onboarding/OnboardingPage.js';
import { DepartmentsPage } from '../../pages/onboarding/DepartmentsPage.js';
import { GradesDesignationsPage } from '../../pages/onboarding/GradesDesignationsPage.js';
import { AdminProfilePage } from '../../pages/onboarding/AdminProfilePage.js';
import { AttendanceSettingsPage } from '../../pages/onboarding/AttendanceSettingsPage.js';
import { FinanceSetupPage } from '../../pages/onboarding/FinanceSetupPage.js';
import { PayrollSetupPage } from '../../pages/onboarding/PayrollSetupPage.js';
import { LoginPage } from '../../pages/auth/LoginPage.js';
import { AttendanceConfigurationPage } from '../../pages/manageCompany/attendance/AttendanceConfigurationPage.js';
import { saveLatestCompany } from '../../support/account.js';
import { checkKnownBug } from '../../support/knownBugs.js';

const OTP_CODE = '555555';

const pick = (/** @type {string[]} */ list) => list[Math.floor(Math.random() * list.length)];
const FIRST_NAMES = ['Ahmed', 'Hamza', 'Bilal', 'Usman', 'Fahad', 'Ayesha', 'Sana', 'Hira', 'Zainab', 'Maryam'];
const LAST_NAMES = ['Khan', 'Malik', 'Sheikh', 'Qureshi', 'Siddiqui', 'Butt', 'Chaudhry', 'Raza', 'Iqbal', 'Farooq'];
const NAME_PARTS = [
  'Nova',
  'Bright',
  'Blue',
  'Green',
  'Silver',
  'Crest',
  'Prime',
  'Summit',
  'Vertex',
  'Orbit',
  'Zen',
  'Peak',
];
const NAME_ROOTS = [
  'wave',
  'ridge',
  'stone',
  'field',
  'line',
  'path',
  'bridge',
  'gate',
  'leaf',
  'spark',
  'works',
  'point',
];
const LETTERS = 'abcdefghijklmnopqrstuvwxyz';

/**
 * Unique, realistic data per run; email, phone and company must all be unused.
 * Company name is one word (e.g. "Novaridge") with a short letter tag from the
 * timestamp so it stays unique without digits; the subdomain is derived from it.
 */
function buildCompanyData() {
  const ts = Date.now().toString();
  // 3-letter tag from the timestamp (changes every second, repeats after ~5 hours)
  const n = Math.floor(Number(ts) / 1000);
  const tag = LETTERS[n % 26] + LETTERS[Math.floor(n / 26) % 26] + LETTERS[Math.floor(n / 676) % 26];
  const brand = pick(NAME_PARTS) + pick(NAME_ROOTS);
  const company = `${brand}${tag[0].toUpperCase()}${tag.slice(1)}`; // e.g. NovaridgeKqd
  const first = pick(FIRST_NAMES);
  const last = pick(LAST_NAMES);
  const handle = `${first}.${last}.${ts.slice(-5)}`.toLowerCase();
  return {
    fullName: `${first} ${last}`,
    // Disposable inbox: the signup sends a real OTP email (the code itself is fixed).
    email: `${handle}@yopmail.com`,
    personalEmail: `${handle}.personal@yopmail.com`,
    // Pakistani mobile format (default country +92): 3 followed by 9 digits.
    phone: `3${ts.slice(-9)}`,
    company,
    website: `https://${company.toLowerCase()}.com`,
    industry: 'Information Technology',
    password: `${first}@${ts.slice(-6)}x`,
    department: 'Business Development',
    designation: 'Business Development Manager',
    shiftName: 'General Shift',
    shiftCode: 'GEN01', // max 8 characters
    breakTitle: 'Prayer Break',
    leaveName: 'Marriage Leave',
    leaveCode: 'MRL',
    payrollCycleName: 'Monthly Payroll',
    payrollGroupName: 'Head Office Staff',
  };
}

const companyInformation = {
  streetAddress: '12 Main Boulevard, Gulberg',
  zipCode: '54000',
  state: 'Punjab',
  city: 'Lahore',
  currency: 'PKR Pakistani Rupee (Rs)',
  timeZone: '(UTC+05:00) Pakistan Standard Time',
};

/** Step names in wizard order; START_STEP must be one of these. */
const STEPS = [
  'Company Setup › Company Information',
  'Company Setup › Departments',
  'Company Setup › Grades & Designations',
  'Admin Profile',
  'Attendance Settings › Attendance System',
  'Attendance Settings › Shift Setup',
  'Attendance Settings › Break Setup',
  'Attendance Settings › Attendance Rules',
  'Attendance Settings › Leaves Setup',
  'Finance Setup › Fiscal Year Setup',
  'Finance Setup › Banking Setup',
  'Payroll Setup › Payroll Cycle & Employee Payroll Groups',
  'Payroll Setup › Salary Components',
  'Payroll Setup › Attendance Based Rules',
  'Payroll Setup › Tax Configuration',
  'Payroll Setup › Preview Payslip',
  'Attendance Configuration › Tracking method',
];

/**
 * Reuse an existing company instead of signing up a new one. The wizard only moves
 * forward, so START_STEP must be the step the company is currently on.
 *   COMPANY_URL, COMPANY_EMAIL, COMPANY_PASSWORD, START_STEP (required together)
 *   DEPARTMENT, DESIGNATION (only if starting at Admin Profile)
 *   COMPANY_FULL_NAME (admin's name; needed to save the company for after-login tests)
 */
const reuse = process.env.COMPANY_URL
  ? {
      origin: process.env.COMPANY_URL.replace(/\/+$/, ''),
      email: process.env.COMPANY_EMAIL ?? '',
      password: process.env.COMPANY_PASSWORD ?? '',
      startStep: process.env.START_STEP ?? '',
    }
  : null;

// One test walks the whole wizard: each stage needs the previous one completed
// on the same company, and every signup creates a new company.
test.describe('Company onboarding', () => {
  test('new company signs up and completes onboarding', async ({ page }, testInfo) => {
    test.setTimeout(8 * 60_000);
    const data = buildCompanyData();
    // The company's own subdomain, known after signup (or given in reuse mode).
    let companyOrigin = reuse?.origin ?? '';
    if (reuse) {
      expect(
        reuse.email && reuse.password,
        'COMPANY_EMAIL and COMPANY_PASSWORD are required with COMPANY_URL',
      ).toBeTruthy();
      expect(STEPS, `START_STEP must be one of the listed steps, got "${reuse.startStep}"`).toContain(reuse.startStep);
      data.email = reuse.email;
      data.password = reuse.password;
      data.fullName = process.env.COMPANY_FULL_NAME ?? '';
      data.department = process.env.DEPARTMENT ?? data.department;
      data.designation = process.env.DESIGNATION ?? data.designation;
    }
    await testInfo.attach('company-data', { body: JSON.stringify(data, null, 2), contentType: 'application/json' });

    // Runs a wizard step, or skips it when reusing a company that is already past it.
    let started = !reuse;
    /** @param {string} name @param {() => Promise<void>} body */
    const step = async (name, body) => {
      if (!started && name === reuse?.startStep) started = true;
      if (started) await test.step(name, body);
    };

    if (reuse) {
      await test.step('Log in to existing company', async () => {
        console.log(`Reusing company: ${reuse.origin}, starting at "${reuse.startStep}"`);
        await testInfo.attach('company-url', { body: reuse.origin, contentType: 'text/plain' });
        const login = new LoginPage(page);
        await login.goto(reuse.origin);
        await login.login(reuse.email, reuse.password);
        await new OnboardingPage(page).openExisting(reuse.origin);
      });
    } else
      await test.step('Signup on synclo.com', async () => {
        const signup = new SignupPage(page);
        await signup.goto();
        await signup.enterDetails(data.fullName, data.email, data.phone);
        await signup.enterBusiness(data.company, data.website, data.industry);
        await signup.chooseAllModules();
        await signup.verifyOtp(OTP_CODE);

        // Redirect to the company's own subdomain, captured at runtime
        const { subdomain, origin } = await signup.waitForCompanySubdomain();
        companyOrigin = origin;
        console.log(`Company URL: ${origin}`);
        await testInfo.attach('company-url', { body: origin, contentType: 'text/plain' });
        expect(subdomain).not.toBe('');
        expect.soft(subdomain, 'subdomain is derived from the company name').toBe(data.company.toLowerCase());

        const setPassword = new SetPasswordPage(page);
        await setPassword.expectLoaded(data.fullName);
        await setPassword.setPassword(data.password);
      });

    const onboarding = new OnboardingPage(page);

    await step('Company Setup › Company Information', async () => {
      // Reuse mode already logged in and closed the welcome dialog (openExisting), and the
      // signup values below belong to this run's random data, not the reused company.
      if (!reuse) {
        await onboarding.waitForLoaded();
        await onboarding.closeWelcomeDialog();

        // Values carried over from signup
        await expect(onboarding.companyNameInput).toHaveValue(data.company);
        await expect(onboarding.websiteInput).toHaveValue(data.website.replace(/^https?:\/\//, ''));
        await expect(onboarding.officialPhoneInput).toHaveValue(data.phone);
        await expect(onboarding.companyEmailInput).toHaveValue(data.email);
      }
      await expect(onboarding.countrySelect).toHaveText('Pakistan');

      await onboarding.fillCompanyInformation(companyInformation);
      await onboarding.saveAndContinue();

      // Saved values persist when returning to the card
      await onboarding.openCompanyInformation();
      await expect(onboarding.stateSelect).toHaveText(companyInformation.state);
      await expect(onboarding.citySelect).toHaveText(companyInformation.city);
      await expect(onboarding.streetAddressInput).toHaveValue(companyInformation.streetAddress);
      await expect(onboarding.zipCodeInput).toHaveValue(companyInformation.zipCode);
      await expect(onboarding.currencySelect).toHaveText(companyInformation.currency);
    });

    await step('Company Setup › Departments', async () => {
      const departments = new DepartmentsPage(page);
      await onboarding.departmentsTab.click();
      await departments.expectLoaded();
      const code = await departments.createDepartment({ name: data.department, description: 'Created by automation' });
      expect(code).toMatch(/^[A-Z0-9]{1,8}$/);
      await expect(departments.card(data.department).getByText(code, { exact: true })).toBeVisible();
      await departments.saveAndContinue();
    });

    await step('Company Setup › Grades & Designations', async () => {
      const grades = new GradesDesignationsPage(page);
      await grades.expectLoaded();
      // When resuming a failed run, the designation may already be mapped.
      const alreadyMapped = reuse !== null && (await grades.designationCard(data.designation).isVisible());
      if (!alreadyMapped) await grades.addDesignation(data.designation, [data.department]);
      await expect(grades.designationCard(data.designation)).toContainText('1 Department');

      // Grade system skipped: with grades on, Admin Profile's grade list fails (grade-by-designation 500)
      // while the company currency isn't saved, and Basic Salary can only come from a grade.
      await grades.openGrades();
      const alreadySkipped = reuse !== null && (await grades.gradeSystemDisabledHeading.isVisible());
      if (!alreadySkipped) await grades.skipGradeSystem();
      await expect(grades.gradeSystemDisabledHeading).toBeVisible();

      await grades.completeCompanySetup();
    });

    await step('Admin Profile', async () => {
      const admin = new AdminProfilePage(page);
      await admin.expectLoaded();

      // Prefilled from signup / login
      const [firstName, lastName] = data.fullName.split(' ');
      await expect(admin.firstNameInput).toHaveValue(firstName);
      await expect(admin.lastNameInput).toHaveValue(lastName);
      if (!reuse) await expect(admin.phoneInput).toHaveValue(data.phone); // phone unknown when reusing
      await expect(admin.workEmailInput).toHaveValue(data.email);
      await expect(admin.roleSelect).toHaveText('Super Admin');

      await admin.fillProfile({
        personalEmail: data.personalEmail,
        gender: 'Male',
        department: data.department,
        designation: data.designation,
        basicSalary: '150000', // no grade system, so the salary is typed in
      });
      await admin.complete();
    });

    const attendance = new AttendanceSettingsPage(page);

    await step('Attendance Settings › Attendance System', async () => {
      await attendance.expectAttendanceSystemLoaded();
      const saved = await attendance.selectMethod(attendance.portalTrackingCard);
      // Saved afterwards in Attendance Configuration (last step) when this fails.
      await checkKnownBug(
        {
          ticket: null,
          summary: 'Onboarding shows Portal Tracking as Active without Confirm Selection; no method is saved',
        },
        async () => expect(saved, 'Confirm Selection shown and pressed').toBe(true),
      );
      await expect(attendance.portalConfigTitle).toBeVisible();

      // Turn on every Portal Tracking option and fill what they require.
      // Geo-fence office location is skipped (company location has no coordinates).
      // Face Verification stays OFF: it forces every user, admin included, onto a camera
      // capture screen that blocks the whole app (and the after-login tests).
      for (const title of attendance.portalSwitchTitles) {
        if (title !== 'Enable Face Verification') await attendance.enableSwitch(title);
      }
      await expect(attendance.addOfficeLocationButton).toBeVisible();
      await attendance.addIpAddresses(['192.168.1.100']);

      await attendance.saveAttendanceSystem();
    });

    await step('Attendance Settings › Shift Setup', async () => {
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

    await step('Attendance Settings › Break Setup', async () => {
      await attendance.enableBreakMapping();
      await attendance.addBreakType({
        title: data.breakTitle,
        iconPath: path.join(import.meta.dirname, 'test-data', 'break-icon.png'),
        maxMinutes: '20',
      });
      const card = attendance.breakCard(data.breakTitle);
      await expect(card).toContainText(/Max:\s*20 mins/);
      await expect(card).toContainText('Active');

      await attendance.saveBreakSetup();
    });

    await step('Attendance Settings › Attendance Rules', async () => {
      await attendance.saveAttendanceRules();
    });

    await step('Attendance Settings › Leaves Setup', async () => {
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
      await checkKnownBug({ ticket: 'KAN-235', summary: 'Leaves Setup "Total Allocated" stays 0 days' }, async () => {
        await expect(attendance.leavesSetupPanel).toContainText(/Total Allocated:\s*15 days/, { timeout: 5_000 });
      });

      await attendance.completeAttendanceSettings();
    });

    const finance = new FinanceSetupPage(page);

    await step('Finance Setup › Fiscal Year Setup', async () => {
      await finance.expectFiscalYearLoaded();
      await finance.setFiscalYearStart({ month: 'July', day: '1' });
      await finance.saveFiscalYear();
    });

    await step('Finance Setup › Banking Setup', async () => {
      const account = {
        bank: 'Bank Alfalah',
        title: `${data.company} Operations`,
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

    await step('Payroll Setup › Payroll Cycle & Employee Payroll Groups', async () => {
      await payroll.expectLoaded();

      await payroll.addPayrollCycle({
        name: data.payrollCycleName,
        frequency: 'Monthly',
        periodType: 'Calendar Month',
        cutOff: { day: '25th', month: 'Current Month' },
        disbursement: { day: '1st', month: 'Next Month' },
      });
      await expect(payroll.row(data.payrollCycleName).getByRole('cell')).toHaveText([
        data.payrollCycleName,
        'Active',
        'Monthly',
        '25th - Current Month',
        '1st - Next Month',
        '',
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

    await step('Payroll Setup › Salary Components', async () => {
      // Earnings: disable Arrears (active by default)
      await payroll.setComponentActive('Earnings Components', 'Arrears', false);
      await expect(payroll.componentCard('Earnings Components', 'Arrears')).toContainText(/Status:\s*Inactive/);

      // Deductions: enable Loan (inactive by default)
      await payroll.setComponentActive('Deduction Components', 'Loan', true);
      await expect(payroll.componentCard('Deduction Components', 'Loan')).toContainText(/Status:\s*Active/);

      // Benefits: disable Gratuity. The save request is asserted; the card is a known bug
      // (the save returns 200 but the card and dialog stay "Active").
      const response = await payroll.setComponentActive('Employee Benefits', 'Gratuity', false);
      expect(response.status()).toBe(200);
      expect(response.request().postDataJSON()).toMatchObject({ isActive: false });
      await checkKnownBug(
        { ticket: 'KAN-237', summary: 'Employee Benefits stay Active after being disabled' },
        async () => {
          await expect(payroll.componentCard('Employee Benefits', 'Gratuity')).toContainText(/Status:\s*Inactive/, {
            timeout: 5_000,
          });
        },
      );

      await payroll.saveSalaryComponents();
    });

    await step('Payroll Setup › Attendance Based Rules', async () => {
      await payroll.fillAttendanceBasedRules({
        unpaidLeave: 'Basic Salary / 30 days',
        absence: 'Double Deduction (2x daily rate)',
        fullDay: 'Gross Salary / 30 days',
        halfDay: '50% of Daily Rate',
        encashment: 'Basic Salary / 30 days',
      });
    });

    await step('Payroll Setup › Tax Configuration', async () => {
      await payroll.setFlatRateTax({ frequency: 'Monthly', ratePercent: '10' });
    });

    await step('Payroll Setup › Preview Payslip', async () => {
      await expect(payroll.payslipPanel).toContainText('Pay Statement');
      // Tax (enabled above) and Loan (enabled in Salary Components) show as deductions.
      await expect(payroll.payslipRow('Tax')).toBeVisible();
      await expect(payroll.payslipRow('Loan')).toBeVisible();
      if (!reuse) await expect(payroll.payslipPanel).toContainText(data.company);

      await payroll.completePayrollSetup();
      console.log(`Onboarding complete: ${page.url()}`);

      // After-login specs log in to the newest onboarded company by default.
      if (data.fullName) {
        saveLatestCompany({
          url: companyOrigin,
          username: data.email,
          password: data.password,
          fullName: data.fullName,
          company: new URL(companyOrigin).hostname.split('.')[0],
        });
        console.log('Saved as the account for after-login tests (playwright/.auth/latest-company.json)');
      } else {
        console.log('COMPANY_FULL_NAME not set: company not saved for after-login tests');
      }
    });

    // Without a saved tracking method the header has no Check-In (see the known bug above).
    await step('Attendance Configuration › Tracking method', async () => {
      const config = new AttendanceConfigurationPage(page, data.fullName);
      await config.goto(companyOrigin);
      await config.saveTrackingMethod('Portal Tracking');
    });
  });
});
