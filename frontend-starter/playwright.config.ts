import { defineConfig } from '@playwright/test';

const baseURL = process.env.FICHELIO_BROWSER_URL ?? 'http://127.0.0.1:4200';
if (!['127.0.0.1', 'localhost', '[::1]'].includes(new URL(baseURL).hostname)) {
  throw new Error('Ce scénario requiert un serveur local de démonstration.');
}

export default defineConfig({
  testDir: './browser-tests',
  workers: 1,
  timeout: 90_000,
  reporter: 'list',
  use: {
    baseURL,
    channel: 'chrome',
    headless: true,
    actionTimeout: 7000,
    trace: 'off', video: 'off', screenshot: 'off',
  },
});
