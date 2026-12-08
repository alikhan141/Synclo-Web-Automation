// @ts-check
import { existsSync } from 'node:fs';
import { defineConfig, devices } from '@playwright/test';
import { resolveAccount, AUTH_FILE } from './support/account.js';

// After-login credentials live in a local, gitignored .env (see .env.example).
if (existsSync('.env')) process.loadEnvFile('.env');

/** Company the after-login projects use: latest onboarded, else .env (ACCOUNT=latest|env). */
function afterLoginBaseURL() {
  try {
    return resolveAccount().url;
  } catch {
    return undefined; // setup reports the missing account with a clear message
  }
}

// Chromium settings shared by all projects.
const browser = process.env.HEADLESS
  ? { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } }
  : // Headed: size the page to the real maximized window. A fixed viewport is
    // larger than the screen under Windows display scaling, which pushes the
    // sticky "Save & Continue" bar below the visible window.
    {
      ...devices['Desktop Chrome'],
      viewport: null,
      deviceScaleFactor: undefined,
      launchOptions: {
        slowMo: 150,
        args: ['--disable-http2', '--disable-quic', '--start-maximized'],
      },
    };

// After-login projects (company subdomains): QUIC must stay ON. With QUIC disabled,
// full Chromium falls back to TCP and some company sites (e.g. devstaging.synclo.com) reset every TCP connection
// (net::ERR_CONNECTION_RESET) and only load over HTTP/3. Onboarding keeps --disable-quic.
const chromiumApp = {
  ...browser,
  launchOptions: {
    slowMo: process.env.HEADLESS ? 0 : 150,
    args: ['--disable-http2', ...(process.env.HEADLESS ? [] : ['--start-maximized'])],
  },
};

// BROWSER=firefox|webkit runs the after-login projects in that browser (default chromium).
// Onboarding always uses Chromium: every run signs up a company.
const otherBrowsers = {
  firefox: devices['Desktop Firefox'],
  webkit: devices['Desktop Safari'],
};
const appBrowserName = process.env.BROWSER ?? 'chromium';
if (appBrowserName !== 'chromium' && !(appBrowserName in otherBrowsers)) {
  throw new Error(`BROWSER must be chromium, firefox or webkit, not "${appBrowserName}".`);
}
const appBrowser =
  appBrowserName === 'chromium'
    ? chromiumApp
    : {
        ...otherBrowsers[/** @type {'firefox' | 'webkit'} */ (appBrowserName)],
        viewport: { width: 1440, height: 900 },
        launchOptions: { slowMo: process.env.HEADLESS ? 0 : 150 },
      };

/**
 * @see https://playwright.dev/docs/test-configuration
 */
export default defineConfig({
  testDir: './tests',
  // Each onboarding run creates a real company, so keep runs sequential.
  fullyParallel: false,
  workers: 1,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  // Signup + workspace provisioning takes a couple of minutes.
  timeout: 4 * 60_000,
  expect: { timeout: 15_000 },
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    // Live mode by default (visible browser). Set HEADLESS=1 to run headless, e.g. on CI.
    headless: !!process.env.HEADLESS,
    launchOptions: {
      slowMo: process.env.HEADLESS ? 0 : 150,
      // synclo.com requests intermittently fail with net::ERR_HTTP2_PROTOCOL_ERROR / ERR_QUIC_PROTOCOL_ERROR
      // (signup API calls and app JS chunks), which stalls the flow. Force HTTP/1.1.
      args: ['--disable-http2', '--disable-quic'],
    },
    actionTimeout: 20_000,
    navigationTimeout: 60_000,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },

  // Onboarding is Chromium only: other browsers would create one extra company per browser per run.
  projects: [
    // Onboarding: signs up a new company each run, no saved session.
    {
      name: 'chromium',
      testMatch: /companyOnboarding\.spec\.js/,
      use: browser,
    },
    // After-login: log in once (latest onboarded company, or .env) and save the session.
    {
      name: 'setup',
      testMatch: /\.setup\.js/,
      timeout: 2 * 60_000,
      use: appBrowser,
    },
    // After-login specs (one per feature area) start already logged in.
    {
      name: 'app',
      testIgnore: /companyOnboarding\.spec\.js/,
      dependencies: ['setup'],
      timeout: 90_000,
      use: {
        ...appBrowser,
        baseURL: afterLoginBaseURL(),
        storageState: AUTH_FILE,
      },
    },
  ],
});
