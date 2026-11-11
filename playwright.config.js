// @ts-check
import { defineConfig, devices } from '@playwright/test';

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
      // synclo.com requests intermittently fail with net::ERR_HTTP2_PROTOCOL_ERROR
      // (signup API calls and app JS chunks), which stalls the flow. Force HTTP/1.1.
      args: ['--disable-http2'],
    },
    actionTimeout: 20_000,
    navigationTimeout: 60_000,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },

  // Chromium only: running other browsers would create one extra company per browser per run.
  projects: [
    {
      name: 'chromium',
      use: process.env.HEADLESS
        ? { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } }
        // Headed: size the page to the real maximized window. A fixed viewport is
        // larger than the screen under Windows display scaling, which pushes the
        // sticky "Save & Continue" bar below the visible window.
        : {
            ...devices['Desktop Chrome'],
            viewport: null,
            deviceScaleFactor: undefined,
            launchOptions: {
              slowMo: 150,
              args: ['--disable-http2', '--start-maximized'],
            },
          },
    },
  ],
});
