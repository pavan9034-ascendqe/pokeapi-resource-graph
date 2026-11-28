import { defineConfig } from '@playwright/test';
export default defineConfig({ testDir: './tests', timeout: 120000, workers: 1, retries: 0, fullyParallel: false, forbidOnly: !!process.env.CI, reporter: [['list'], ['html', { open: 'never' }], ['junit', { outputFile: 'test-results/junit.xml' }]], use: { trace: 'off' } });
