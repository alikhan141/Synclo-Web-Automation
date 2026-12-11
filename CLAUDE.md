# CLAUDE.md

## Project

- Playwright UI tests for Synclo, JavaScript only (no TypeScript).
- Simple Page Object Model: one file per page in pages/, tests in tests/.
- Folders follow the app's menu, and pages/ mirrors tests/:
  - tests/setup/ (login), tests/onboarding/ (company signup wizard), tests/dashboard/
  - tests/manageCompany/<sidebar module>/ for Manage Company areas, e.g. peopleManager/, organizationSetup/, hireHub/, attendance/, payroll/
  - pages/auth/ (login, signup, set password), pages/onboarding/, pages/dashboard/, pages/employeePortal/ (screens the employee sees), pages/manageCompany/<module>/
  - Shared code stays at the top: pages/BasePage.js, pages/AppPage.js, pages/components/, support/.
- Onboarding starts at https://synclo.com/signup/. Verification code is 555555.
- After onboarding, the URL changes to the company subdomain (e.g. topcorps.synclo.com). Capture it at runtime, never hardcode it.
- Use a unique company name and email each run (timestamp). The phone number must be unique too.
- Keep `--disable-http2` in playwright.config.js: synclo.com intermittently fails with ERR_HTTP2_PROTOCOL_ERROR.

## Branches

- `QA-Development` is the owner's working branch; `main` is release. `QA-Sherry` is the colleague's branch.
- Check `git branch --show-current` before committing. On `QA-Sherry`, commit and push only to `QA-Sherry`; never push, merge or force-push to `QA-Development` or `main` from it. Changes reach `QA-Development` through a pull request the owner reviews.
- Branch protection on both: pull request with 1 approval and a passing "Lint and format" check; no force-push or deletion. Only the admin can push directly.

## Onboarding tests

- All onboarding steps live in one test in tests/onboarding/companyOnboarding.spec.js. Never create a separate spec file per step or card: each stage needs the previous one completed on the same company, and every signup creates a new company.
- Add each new step as a `test.step(...)` after the previous step's Save & Continue, with its own page object in pages/onboarding/.
- Keep each step minimal: fill what's required, add one item where needed, press Save & Continue. No extra add/edit/delete/validation scenarios unless asked.
- If a step fails, don't sign up a new company. Fix the cause and continue the same company from the failed step with reuse mode (COMPANY_URL, COMPANY_EMAIL, COMPANY_PASSWORD, START_STEP; values are in the run's company-url/company-data attachments).
- To inspect an earlier step with MCP, reuse an existing test company and press Back from a later step instead of signing up a new company.

## Code structure

- Every page object extends pages/BasePage.js (`choose()` for dropdowns, `gotoWithRetry()`, `reloadUntilVisible()`). Don't copy these helpers into pages.
- After-login page objects extend pages/AppPage.js, which adds the shared `header` and `sidebar` (pages/components/). Don't redefine header or sidebar locators in a page.
- After-login specs import `{ test, expect }` from support/fixtures.js and receive page objects and `account` as fixtures. Add a fixture for each new page object.
- A check that fails because of a known app bug goes through `checkKnownBug()` (support/knownBugs.js) with its KAN ticket, not `expect.soft`, so runs stay green and the report lists the bug.
- Random names and passwords come from support/testData.js (`randomPerson()`, `employeePassword()`). Don't define name lists in a spec.
- Create test data through the `api` fixture (support/api.js, `SyncloApi`), not through UI forms, unless the form itself is under test. Add new endpoints to SyncloApi, copying the payload the web app sends.
- Test data is removed after each test: the `api` fixture calls `api.cleanup()`, which deletes what that client created (employees, plus shifts, leave types, holidays and break types registered with `removeShiftAfterTest()` / `removeLeaveTypeAfterTest()` / `removeHolidayAfterTest()` / `removeBreakTypeAfterTest()`). When adding a new create method, record the id and delete it in `cleanup()`. `KEEP_TEST_DATA=1` keeps the data for debugging.
- Run `npm run lint` and `npm run format` before committing.
- Expected sidebar items and optional buttons per account type live in support/profiles.js (`profile` fixture). Assert from the profile; don't skip checks with `if (isVisible())`.
- The onboarding test saves the finished company to playwright/.auth/latest-company.json. After-login tests use it by default; `ACCOUNT=env` switches to the .env login.

## After-login tests

- These run against the latest company onboarded by automation (see Code structure); the "devstaging" company in .env is the fallback.
- One spec file per feature area, in its module folder (e.g. tests/manageCompany/peopleManager/employeeDirectory.spec.js), each with its own page object in the matching pages/ folder. The one-spec rule above applies to onboarding only.
- Each spec holds a single test that opens the page once; group the checks with `test.step(...)` per section. Don't split a page into several separate tests.
- Keep `--disable-quic` OFF for the after-login projects: devstaging.synclo.com resets every TCP connection from full Chromium (ERR_CONNECTION_RESET) and only loads over QUIC/HTTP3. Retry page navigations, since QUIC occasionally drops one (ERR_QUIC_PROTOCOL_ERROR).
- Log in once in tests/setup/auth.setup.js through the API (`SyncloApi.loginState()`) and save the session (in playwright/.auth/, which is gitignored), so every after-login test starts already logged in without the login screen. The login screen itself is tested in the UI by the onboarding test (pages/auth/LoginPage.js).
- support/fixtures.js closes the "Mark Check-in" prompt with Cancel on every page (pages/components/CheckInPrompt.js). Don't check in from tests.
- Read login credentials from latest-company.json or environment variables (support/account.js). Never hardcode or commit them.
- Don't click actions that change data (Check-Out, Raise Ticket, Change Cover, and so on) unless asked; assert what the page shows.

## Jira bug tickets

- Site: astrikqa.atlassian.net, project KAN (Synclo Project Hub), issue type Bug.
- Leave tickets unassigned. KAN auto-assigns new issues, so clear the assignee after creating the ticket.
- Move every new ticket to status New/Opened. Otherwise it lands in "NEW", which counts as Done.
- Description: summary, environment, steps to reproduce, expected result, actual result (include the API status/response when relevant), and links to related tickets.
- Attach an annotated screenshot: boxes, arrows and callouts on the buggy field.
- Reply with the ticket links.

## Token rules

- Only open the files the task needs. Don't explore the whole project when the work is in one file.
- Don't re-read a file you just edited.
- Use Playwright MCP only when you need DOM elements for a page that has no page object yet. Otherwise reuse the locators in pages/.
- When exploring with MCP, look at one page at a time and save the locators into its page object right away.
- Run only the related test while working: `npx playwright test <file> --project=chromium --reporter=line`
- Keep answers short: what changed and the test result, no long explanations.
- Don't install packages or refactor unrelated code unless asked.

## QA skills (.claude/skills)

- api-testing, test-data-management, test-reliability, ci-cd-integration and bug-reproduction come from github.com/petrkindlmann/qa-skills (reviewed 2026-12-07). Their examples are generic; the rules in this file win wherever they differ:
  - JavaScript only: translate their TypeScript examples, don't add tsconfig or `tsc` steps.
  - One test per spec with `test.step` sections; no `test.describe.serial` chains of separate tests.
  - No new packages (Fishery, Faker, Zod, jest-junit, axe, wait-on, …) unless the user asks. Random data comes from support/testData.js; unique timestamp names stay.
  - Known failures go through `checkKnownBug()`, not `@quarantine` tags. Never auto-apply a selector "heal" without showing the change.
  - Never run the full suite, `--repeat-each` or onboarding loops unless the user says so: every onboarding run signs up a company.
  - Don't commit, push, open PRs or deploy, and don't edit or transition Jira tickets, unless the user asks. New tickets follow the Jira rules above.
  - Don't run bug-reproduction's scripts/regression-check.mjs, `git bisect` or `git stash` without asking: they run arbitrary commands and change the working tree.
