import { defineConfig, devices } from '@playwright/test';
import process from 'node:process';

const allureResultsDir = process.env.ALLURE_RESULTS_DIR || 'reports/allure-results';

/**
 * Playwright Configuration for Sample Framework
 * 10 test cases demonstrating various testing scenarios
 */
export default defineConfig({
  testDir: '../tests/e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: process.env.ALLURE_RESULTS_DIR
    ? [
        ['line'],
        ['allure-playwright', { resultsDir: allureResultsDir }],
      ]
    : [
        ['html', { outputFolder: 'reports/html' }],
        ['json', { outputFile: 'reports/json/results.json' }],
        ['junit', { outputFile: 'reports/junit/results.xml' }],
        ['allure-playwright', { resultsDir: allureResultsDir }],
      ],
  use: {
    baseURL: process.env.BASE_URL || 'https://example.com',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices.chromium },
    },
    {
      name: 'firefox',
      use: { ...devices.firefox },
    },
    {
      name: 'webkit',
      use: { ...devices.webkit },
    },
  ],
});
