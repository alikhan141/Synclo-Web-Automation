# CLAUDE.md

## Project
- Playwright UI tests for Synclo, JavaScript only (no TypeScript).
- Simple Page Object Model: one file per page in pages/, tests in tests/.
- Onboarding starts at https://synclo.com/signup/. Verification code is 555555.
- After onboarding, the URL changes to the company subdomain (e.g. topcorps.synclo.com). Capture it at runtime, never hardcode it.
- Use a unique company name and email each run (timestamp). The phone number must be unique too.
- Keep `--disable-http2` in playwright.config.js: synclo.com intermittently fails with ERR_HTTP2_PROTOCOL_ERROR.

## Onboarding tests
- All onboarding steps live in one test in tests/companyOnboarding.spec.js. Never create a separate spec file per step or card: each stage needs the previous one completed on the same company, and every signup creates a new company.
- Add each new step as a `test.step(...)` after the previous step's Save & Continue, with its own page object in pages/.
- Keep each step minimal: fill what's required, add one item where needed, press Save & Continue. No extra add/edit/delete/validation scenarios unless asked.
- To inspect an earlier step with MCP, reuse an existing test company and press Back from a later step instead of signing up a new company.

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
