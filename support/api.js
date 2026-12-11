// @ts-check
import { readFileSync } from 'node:fs';
import { request as playwrightRequest } from '@playwright/test';

export const API_URL = 'https://demoapi.synclo.com/api/';

/**
 * The employee fields tests use (the API returns more).
 * @typedef {{
 *   employeeId: number, employeeCode: string, firstName: string, lastName: string, fullName: string,
 *   email: string, workEmail: string, username: string, phone: string, phoneCountry: string,
 *   departmentName: string, designationName: string,
 *   employeeStatusName: string, systemStatusName: string, password?: string | null,
 *   inviteLink: string | null, profileCompleted: boolean, salaryModeId: number | null,
 * }} Employee
 */

/**
 * Talks to Synclo's backend directly, for fast test-data setup and for checking
 * values the UI hides. Use it to prepare data; test the feature itself in the UI.
 * Get it through the `api` fixture (support/fixtures.js); it reuses the saved login.
 *
 * Endpoints and payloads are copied from what the web app sends (browser Network tab).
 */
export class SyncloApi {
  /**
   * @param {import('@playwright/test').APIRequestContext} request
   * @param {string} [token] sent as Bearer when the context doesn't already send it
   */
  constructor(request, token) {
    this.request = request;
    this.headers = token ? { Authorization: `Bearer ${token}` } : undefined;
    /** Employees created through this client, removed by cleanup(). @type {number[]} */
    this.createdEmployeeIds = [];
    /**
     * Names of records a test creates in the UI; cleanup() deletes any that still exist.
     * @type {Record<'shift' | 'leaveType' | 'holiday', string[]>}
     */
    this.namesToCleanup = { shift: [], leaveType: [], holiday: [], breakType: [] };
  }

  /**
   * Builds a client from the login session saved by tests/auth.setup.js.
   * @param {string} authFile storageState file, e.g. playwright/.auth/qa.json
   * @param {string} companyUrl e.g. https://orbitbridgedtd.synclo.com
   */
  static async fromStorageState(authFile, companyUrl) {
    const origin = new URL(companyUrl).origin;
    const state = JSON.parse(readFileSync(authFile, 'utf8'));
    const token = state.origins
      ?.find((/** @type {{ origin: string }} */ o) => o.origin === origin)
      ?.localStorage.find((/** @type {{ name: string }} */ i) => i.name === 'token')?.value;
    if (!token) throw new Error(`No login token for ${origin} in ${authFile}. Run the 'setup' project first.`);
    const request = await playwrightRequest.newContext({
      baseURL: API_URL,
      extraHTTPHeaders: { Authorization: `Bearer ${token}` },
    });
    return new SyncloApi(request);
  }

  /**
   * Logs in through the API and returns a Playwright storageState with the same
   * localStorage the web app writes after a UI login (the session has no cookies).
   * Used by tests/setup/auth.setup.js so after-login specs skip the login screen.
   * @param {{ url: string, username: string, password: string }} account
   */
  static async loginState(account) {
    const origin = new URL(account.url).origin;
    const request = await playwrightRequest.newContext({ baseURL: API_URL });
    try {
      const response = await request.post('core/auth/login', {
        data: { email: account.username, password: account.password, subdomain: new URL(account.url).host },
      });
      const login = await response.json().catch(() => ({}));
      if (!response.ok() || !login.token) {
        throw new Error(
          `API login failed for ${account.username} on ${origin}: ${response.status()} ${login.message ?? ''}`,
        );
      }
      const company = (await new SyncloApi(request, login.token).company()) ?? {};
      /** @type {Record<string, unknown>} */
      const values = {
        token: login.token,
        access_token: login.access_token,
        refresh_token: login.refresh_token,
        companyId: login.companyId,
        user: login.user,
        roleIds: login.user.roleIds,
        roleNames: login.user.roles,
        is2FAEnabled: login.is2FAEnabled,
        // Redux-persist store: language and the company's currency.
        'persist:synclo': {
          language: JSON.stringify({ code: 'en' }),
          currency: JSON.stringify({ code: company.currency ?? 'PKR', symbol: company.currencySymbol ?? 'Rs' }),
          _persist: JSON.stringify({ version: 1, rehydrated: true }),
        },
      };
      return {
        cookies: [],
        origins: [
          {
            origin,
            localStorage: Object.entries(values).map(([name, value]) => ({
              name,
              value: typeof value === 'string' ? value : JSON.stringify(value),
            })),
          },
        ],
      };
    } finally {
      await request.dispose();
    }
  }

  async dispose() {
    await this.request.dispose();
  }

  // ---- low level -------------------------------------------------------------

  /**
   * Sends a request and returns the response's `data`. Throws with the status and
   * body when the call fails, so a broken setup step is easy to spot in the report.
   * @param {'get' | 'post' | 'put' | 'delete'} method
   * @param {string} path relative to /api/, e.g. 'payroll/servicebenefit'
   * @param {object} [body]
   */
  async call(method, path, body) {
    const response = await this.request[method](path, { headers: this.headers, data: body });
    const text = await response.text();
    /** @type {any} */
    let json;
    try {
      json = JSON.parse(text);
    } catch {
      json = undefined;
    }
    if (!response.ok() || json?.success === false) {
      throw new Error(`${method.toUpperCase()} ${path} failed: ${response.status()} ${text.slice(0, 500)}`);
    }
    return json?.data ?? json;
  }

  /** @param {string} path */
  get(path) {
    return this.call('get', path);
  }

  // ---- company setup lookups --------------------------------------------------

  /** The logged-in company (the endpoint returns a one-item list). */
  async company() {
    const data = await this.get('company-onboarding/company');
    return Array.isArray(data) ? data[0] : data;
  }
  departments() {
    return this.get('company-onboarding/department?pageSize=1000');
  }
  designations() {
    return this.get('company-onboarding/designation?pageSize=1000');
  }
  grades() {
    return this.get('company-onboarding/grade');
  }
  /** @returns {Promise<boolean>} */
  isJobRoleEnabled() {
    return this.get('company-onboarding/JobRoleConfiguration/is-job-role-enabled');
  }
  themes() {
    return this.get('company-onboarding/theme');
  }
  async storageUsage() {
    return (await this.get('core/storageusage?pageNumber=1&pageSize=50'))[0];
  }

  /**
   * One record of a core lookup list by id, e.g. lookup('country', 5).
   * @param {'country' | 'stateprovince' | 'city' | 'currency' | 'timezone'} list
   * @param {number} id
   */
  async lookup(list, id) {
    /** @type {any[]} */
    const items = await this.get(`core/${list}?pageNumber=1&pageSize=1000`);
    const found = items.find((item) => item.id === id);
    if (!found) throw new Error(`core/${list} has no id ${id}`);
    return found;
  }
  shifts() {
    return this.get('company-onboarding/shift?pageSize=1000');
  }

  /** @param {string} name */
  async shiftByName(name) {
    return (await this.shifts()).find((/** @type {any} */ s) => s.name.trim() === name);
  }
  /** @param {number} shiftId */
  deleteShift(shiftId) {
    return this.call('delete', `company-onboarding/shift/${shiftId}`);
  }
  /**
   * A shift a test creates in the UI: cleanup() deletes it if the test didn't get to.
   * @param {...string} names every name the shift may have (before and after an edit)
   */
  removeShiftAfterTest(...names) {
    this.namesToCleanup.shift.push(...names);
  }

  // ---- attendance configuration ---------------------------------------------

  /** Attendance System settings: trackingMethodId, geo-fence, IP restriction, face verification. */
  attendanceConfig() {
    return this.get('company-onboarding/attendanceconfig');
  }
  /** @returns {Promise<{ trackingMethodId: number, label: string, description: string }[]>} */
  trackingMethods() {
    return this.get('Configuration/get-all-attendance-tracking-method');
  }
  shiftTypes() {
    return this.get('company-onboarding/shifttype');
  }
  /** Break Setup switches and system-generated break thresholds. */
  breakConfig() {
    return this.get('company-onboarding/breakconfig');
  }
  breakCategories() {
    return this.get('company-onboarding/breakcategory?pageSize=1000');
  }
  /** @param {string} name */
  async breakTypeByName(name) {
    return (await this.breakCategories()).find((/** @type {any} */ b) => b.name.trim() === name);
  }
  /** @param {number} breakTypeId */
  deleteBreakType(breakTypeId) {
    return this.call('delete', `company-onboarding/breakcategory/${breakTypeId}`);
  }
  /**
   * A break type a test creates in the UI: cleanup() deletes it if the test didn't get to.
   * @param {...string} names every name it may have (before and after an edit)
   */
  removeBreakTypeAfterTest(...names) {
    this.namesToCleanup.breakType.push(...names);
  }
  /** The newest Attendance Rules record (each save adds one; the page shows the latest). */
  async attendanceRules() {
    return newest(await this.get('configuration/attendancerulesconfiguration?pageNumber=1&pageSize=1000'));
  }
  /** The newest Leaves Setup record (paidLeavesEnabled). */
  async leaveConfiguration() {
    return newest(await this.get('attendance/leaveconfiguration?pageNumber=1&pageSize=1000'));
  }
  leaveTypes() {
    return this.get('attendance/leavetype?pageNumber=1&pageSize=1000');
  }
  /** @param {string} name */
  async leaveTypeByName(name) {
    return (await this.leaveTypes()).find((/** @type {any} */ l) => l.name.trim() === name);
  }
  /** @param {number} leaveTypeId */
  deleteLeaveType(leaveTypeId) {
    return this.call('delete', `attendance/leavetype/${leaveTypeId}`);
  }
  /**
   * A leave type a test creates in the UI: cleanup() deletes it if the test didn't get to.
   * @param {...string} names every name it may have (before and after an edit)
   */
  removeLeaveTypeAfterTest(...names) {
    this.namesToCleanup.leaveType.push(...names);
  }
  accrualMethods() {
    return this.get('attendance/accrualmethod?pageNumber=1');
  }
  holidays() {
    return this.get('attendance/Holiday/get-all-holiday?PageNumber=1&PageSize=1000&sortOrder=1');
  }
  holidayTypes() {
    return this.get('attendance/holidaytype?pageNumber=1');
  }
  /** @param {string} name */
  async holidayByName(name) {
    return (await this.holidays()).find((/** @type {any} */ h) => h.holidayName === name);
  }
  /** @param {number} holidayId */
  deleteHoliday(holidayId) {
    return this.call('post', `attendance/Holiday/delete-holiday?holidayId=${holidayId}`);
  }
  /**
   * A holiday a test creates in the UI: cleanup() deletes it if the test didn't get to.
   * @param {...string} names every name the holiday may have (before and after an edit)
   */
  removeHolidayAfterTest(...names) {
    this.namesToCleanup.holiday.push(...names);
  }
  payrollGroups() {
    return this.get('company-onboarding/payrollgroup?pageSize=1000');
  }
  serviceBenefits() {
    return this.get('payroll/servicebenefit?pageNumber=1&pageSize=100');
  }

  /** @param {number} departmentId */
  designationsByDepartment(departmentId) {
    return this.get(`employee-management/DepartmentDesignation/designation-by-department?departmentId=${departmentId}`);
  }

  // ---- employees --------------------------------------------------------------

  /** @returns {Promise<Employee[]>} */
  employees() {
    return this.get('employee-management/employee?pageNumber=1&pageSize=1000');
  }

  /**
   * One employee from the list endpoint (has inviteLink and statuses).
   * @param {number} employeeId
   */
  async employeeById(employeeId) {
    const found = (await this.employees()).find((e) => e.employeeId === employeeId);
    if (!found) throw new Error(`Employee ${employeeId} not found`);
    return found;
  }

  /**
   * A department, one of its designations and a payroll group that exist in this company,
   * so tests can create employees on any account without hardcoding setup names.
   * @returns {Promise<{ department: string, designation: string, payrollGroup: string }>}
   */
  async defaultPlacement() {
    const [payrollGroup] = await this.payrollGroups();
    if (!payrollGroup) throw new Error('This company has no payroll group.');
    for (const department of await this.departments()) {
      const [designation] = await this.designationsByDepartment(department.id);
      if (designation) {
        return {
          department: department.name.trim(),
          designation: designation.designationName.trim(),
          payrollGroup: payrollGroup.name.trim(),
        };
      }
    }
    throw new Error('No department in this company has a designation.');
  }

  /**
   * Full employee record, as the Employee Profile page loads it.
   * @param {string} encryptedId the `id` query value of /ViewEditEmployeeProfile
   * @returns {Promise<Employee>}
   */
  employee(encryptedId) {
    return this.get(`employee-management/employee/${encryptedId}`);
  }

  /**
   * Creates an employee the same way Add New Employee › Quick Add does, and sends
   * the invitation email. Names are looked up, so pass what the UI shows.
   * Personal email and phone must be unique; the defaults use a timestamp.
   * @param {{
   *   firstName: string, lastName: string,
   *   department: string, designation: string, payrollGroup: string,
   *   email?: string, phone?: string, basicSalary?: number, shift?: string,
   * }} employee
   * @returns {Promise<Employee>}
   */
  async createEmployee(employee) {
    const stamp = Date.now().toString();
    const username = `${employee.firstName}.${employee.lastName}.${stamp.slice(-5)}`.toLowerCase();
    const { website, subdomain } = await this.company();

    const department = byName(await this.departments(), employee.department, 'department');
    const designation = byName(
      (await this.designationsByDepartment(department.id)).map((/** @type {any} */ d) => ({
        id: d.designationId,
        name: d.designationName,
      })),
      employee.designation,
      `designation in "${employee.department}"`,
    );
    const payrollGroup = byName(await this.payrollGroups(), employee.payrollGroup, 'payroll group');
    const shift = byName(await this.shifts(), employee.shift ?? 'Morning', 'shift');

    /** @type {Employee} */
    const created = await this.call('post', 'employee-management/employee', {
      firstName: employee.firstName,
      lastName: employee.lastName,
      email: employee.email ?? `${username}@yopmail.com`,
      workEmail: `${username}@${website}`,
      username,
      phone: employee.phone ?? `31${stamp.slice(-8)}`,
      phoneCountry: '+92',
      departmentId: department.id,
      designationId: designation.id,
      payrollGroupId: payrollGroup.id,
      shiftId: shift.id,
      basicSalary: employee.basicSalary ?? null,
      // Fixed values the Quick Add form sends.
      employeeStatusId: 2,
      systemStatusId: 1,
      salaryModeId: 1, // Monthly
      payrollPaymentMethodId: 3,
      empAccessRoleJson: '[4]', // Employee
      isOnProbation: false,
      profileCompleted: false,
      draftCreationMode: 'quick',
      inviteToken: 'PENDING_BACKEND_JWT',
      inviteLink: `https://${subdomain}/PENDING_BACKEND_JWT`,
      benefitLayerIds: [],
      allowanceLayerIds: [],
    });
    this.createdEmployeeIds.push(created.employeeId);
    return created;
  }

  /**
   * Permanently deletes an employee, like the directory's bulk "Delete Employees" action.
   * @param {number} employeeId
   */
  deleteEmployee(employeeId) {
    return this.call('delete', `employee-management/Employee/${employeeId}`);
  }

  /**
   * Deletes every employee this client created, and any shift, leave type or holiday registered with
   * removeShiftAfterTest() / removeLeaveTypeAfterTest() / removeHolidayAfterTest() / removeBreakTypeAfterTest(). The `api` fixture
   * calls it after each test, so test runs don't pile up data. Set KEEP_TEST_DATA=1 to keep them for debugging.
   */
  async cleanup() {
    /** How to list, name and delete each kind of record registered by name. */
    const kinds = {
      breakType: {
        list: () => this.breakCategories(),
        nameOf: (/** @type {any} */ b) => b.name.trim(),
        remove: (/** @type {any} */ b) => this.deleteBreakType(b.id),
      },
      shift: {
        list: () => this.shifts(),
        nameOf: (/** @type {any} */ s) => s.name.trim(),
        remove: (/** @type {any} */ s) => this.deleteShift(s.id),
      },
      leaveType: {
        list: () => this.leaveTypes(),
        nameOf: (/** @type {any} */ l) => l.name.trim(),
        remove: (/** @type {any} */ l) => this.deleteLeaveType(l.id),
      },
      holiday: {
        list: () => this.holidays(),
        nameOf: (/** @type {any} */ h) => h.holidayName,
        remove: (/** @type {any} */ h) => this.deleteHoliday(h.holidayId ?? h.id),
      },
    };
    if (process.env.KEEP_TEST_DATA) {
      if (this.createdEmployeeIds.length)
        console.log(`KEEP_TEST_DATA: kept employees ${this.createdEmployeeIds.join(', ')}`);
      for (const [kind, names] of Object.entries(this.namesToCleanup))
        if (names.length) console.log(`KEEP_TEST_DATA: kept ${kind} ${names.join(', ')}`);
      return;
    }
    for (const [kind, { list, nameOf, remove }] of Object.entries(kinds)) {
      const names = this.namesToCleanup[/** @type {keyof typeof kinds} */ (kind)].splice(0);
      if (!names.length) continue;
      const leftover = (await list().catch(() => [])).filter((/** @type {any} */ item) => names.includes(nameOf(item)));
      for (const item of leftover) {
        await remove(item).catch((error) =>
          console.warn(`Couldn't delete test ${kind} "${nameOf(item)}": ${error.message}`),
        );
      }
    }
    for (const id of this.createdEmployeeIds.splice(0)) {
      await this.deleteEmployee(id).catch((error) =>
        console.warn(`Couldn't delete test employee ${id}: ${error.message}`),
      );
    }
  }
}

/**
 * The record with the highest id (settings endpoints keep one row per save).
 * @template {{ id: number }} T
 * @param {T[]} list
 * @returns {T}
 */
function newest(list) {
  if (!list?.length) throw new Error('Expected at least one saved settings record, got none.');
  return list.reduce((a, b) => (b.id > a.id ? b : a));
}

/**
 * Finds a record by its display name (trimmed, case-insensitive).
 * @template {{ id: number, name: string }} T
 * @param {T[]} list
 * @param {string} name
 * @param {string} what used in the error message
 * @returns {T}
 */
function byName(list, name, what) {
  const found = list.find((item) => item.name?.trim().toLowerCase() === name.trim().toLowerCase());
  if (!found) throw new Error(`No ${what} named "${name}". Found: ${list.map((i) => i.name?.trim()).join(', ')}`);
  return found;
}
