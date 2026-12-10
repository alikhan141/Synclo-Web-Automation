# Synclo Web Automation

Playwright UI tests for [Synclo](https://synclo.com), in JavaScript with a simple Page Object Model.

## Setup

```bash
npm install
npx playwright install chromium
cp .env.example .env   # fallback login; fill in if no company has been onboarded yet
```

Requires Node.js 20 or newer.

## Running tests

| Command                   | What it runs                                                                |
| ------------------------- | --------------------------------------------------------------------------- |
| `npm run test:onboarding` | Full company signup and onboarding wizard (creates a new company every run) |
| `npm run test:app`        | Every after-login test (logs in once through the API first)                 |
| `npm run test:people`     | People Manager tests only                                                   |
| `npm run report`          | Opens the last HTML report                                                  |

One file: `npx playwright test <file> --project=app --reporter=line` (use `--project=chromium` for onboarding).

The browser is visible by default. Set `HEADLESS=1` to run headless, for example on CI. `BROWSER=firefox` or `BROWSER=webkit` runs the after-login tests in that browser (onboarding always uses Chromium).

### Which company the tests use

- Onboarding saves the company it finishes to `playwright/.auth/latest-company.json`, and the after-login tests use it.
- `ACCOUNT=env` uses the login from `.env` instead.
- Both files are gitignored. Never commit credentials.

### Resuming a failed onboarding run

Don't sign up again. Continue the same company from the failed step with `COMPANY_URL`, `COMPANY_EMAIL`, `COMPANY_PASSWORD`, `COMPANY_FULL_NAME` and `START_STEP` (one of the step names in `STEPS` in the spec). The values are in the run's `company-url` and `company-data` attachments.

## GitHub Actions

`.github/workflows/tests.yml`:

- **Lint and format** on every push and pull request to `QA-Development` and `main`.
- **After-login tests** (start only after lint and format pass) nightly (around 01:37 PKT; GitHub can start scheduled runs late) from the default branch `QA-Development` and on the **Run workflow** button (Actions tab), headless, with the account from the repository secrets `SYNCLO_URL`, `SYNCLO_USERNAME`, `SYNCLO_PASSWORD`, `SYNCLO_FULL_NAME` (Settings → Secrets and variables → Actions). The button lets you pick Chromium, Firefox or WebKit; nightly runs use Chromium.
- The HTML report is attached to each run as the `playwright-report-<browser>` artifact (traces in `test-results-<browser>` when something fails).
- Onboarding isn't run on CI: every run signs up a company.

## Branches and pull requests

| Branch           | Who           | Rule                                               |
| ---------------- | ------------- | -------------------------------------------------- |
| `main`           | Project owner | Release branch. Changes only through pull requests |
| `QA-Development` | Project owner | Main working branch                                |
| `QA-Sherry`      | Colleague     | Your working branch: commit and push only here     |

- Don't push to `QA-Development` or `main` unless you own the project. Open a pull request from your branch into `QA-Development`; the owner reviews and merges it.
- Before opening a pull request, bring your branch up to date: `git pull origin QA-Development`, then run the related tests, `npm run lint` and `npm run format`.
- Use your own test company (run `npm run test:onboarding` once) or a login the owner gives you, so test runs don't collide with the nightly CI run.
- Never force-push or delete a shared branch.

GitHub enforces this on `QA-Development` and `main`: changes need a pull request with 1 approval and a passing **Lint and format** check; force-pushes and deletion are blocked. Only the repository admin can push directly.

## Project layout

```
pages/                Page objects (one per page), mirroring the app's menu
  BasePage.js         Shared helpers: choose(), gotoWithRetry(), reloadUntilVisible()
  AppPage.js          Base for after-login pages: shared header and sidebar
  components/         Header, Sidebar, Check-in prompt, Select
  auth/ onboarding/ dashboard/ employeePortal/ manageCompany/<module>/
tests/
  setup/              API login, saved once per run
  onboarding/         The whole signup wizard in one test
  dashboard/
  manageCompany/<module>/   One spec per feature area
support/
  fixtures.js         { test, expect } with page objects, `api` and `account` fixtures
  api.js              SyncloApi: fast test-data setup through the backend
  knownBugs.js        checkKnownBug(): known app bugs keep runs green and show in the report
  testData.js         Random names and passwords
  profiles.js         What each account type should see
```

## Conventions

- Each spec is one test, grouped with `test.step(...)`.
- Create test data through the `api` fixture. It is deleted after each test (`KEEP_TEST_DATA=1` keeps it).
- A check that fails because of a known app bug goes through `checkKnownBug()` with its KAN ticket.
- Don't click data-changing actions in after-login tests unless that action is what's under test.
- `npm run lint` and `npm run format` before committing.

See [CLAUDE.md](CLAUDE.md) for the full rules.
