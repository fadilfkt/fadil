import { defineConfig, devices } from '@playwright/test';
import { ENV } from './utils/env';

const isCI = !!process.env.CI;

/**
 * Projects:
 *   ui-chromium / ui-firefox / ui-webkit  -> cross-browser UI regression
 *   api                                   -> REST contract, CRUD, negative and auth tests (no browser)
 *   security                              -> non-destructive security checks
 */
export default defineConfig({
  testDir: './tests',
  outputDir: 'test-results',
  fullyParallel: true,
  forbidOnly: isCI,
  retries: isCI ? 2 : 1,
  workers: isCI ? 2 : undefined,
  timeout: 30_000,
  expect: { timeout: 7_000 },

  reporter: [
    ['list'],
    ['html', { outputFolder: 'playwright-report', open: 'never' }],
    ['junit', { outputFile: 'test-results/junit.xml' }],
  ],

  use: {
    baseURL: ENV.baseUrl,
    // The application under test marks elements with data-test instead of data-testid
    testIdAttribute: 'data-test',
    actionTimeout: 10_000,
    navigationTimeout: 20_000,
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },

  projects: [
    {
      name: 'ui-chromium',
      grep: /UI-/,
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'ui-firefox',
      grep: /UI-/,
      use: { ...devices['Desktop Firefox'] },
    },
    {
      name: 'ui-webkit',
      grep: /UI-/,
      use: { ...devices['Desktop Safari'] },
    },
    { name: 'api', grep: /API-/ },
    {
      name: 'security',
      grep: /SEC-/,
      use: { ...devices['Desktop Chrome'] },
    },
  ],

  // OFFLINE=true starts the bundled mock server so API/header tests run without internet.
  webServer: ENV.offline
    ? {
        command: 'node tools/mock-server.mjs',
        url: `${ENV.mockUrl}/health`,
        reuseExistingServer: !isCI,
        timeout: 15_000,
      }
    : undefined,
});
