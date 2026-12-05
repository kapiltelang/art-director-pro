import { test, expect } from '@playwright/test';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const file = resolve(process.env.SINGLE_HTML || 'dist-single/index.html');

test('single-file HTML works offline from file:// with zero network requests', async ({ page, context }) => {
  test.skip(!existsSync(file), 'run npm run build:single first');
  await context.setOffline(true);
  const external: string[] = [];
  page.on('request', (r) => { if (!/^(file|data|blob):/.test(r.url())) external.push(r.url()); });
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(pathToFileURL(file).href);
  await expect(page.getByTestId('panel-subject')).toBeVisible();
  await page.getByTestId('subject-main').fill('A glass whale above a sleeping city');
  await page.getByTestId('tab-styles').click();
  await page.locator('[data-option-id="style.surrealism"]').click();
  await expect(page.getByTestId('live-prompt')).toContainText('In the style of Surrealism');
  await page.reload();
  await expect(page.getByTestId('live-prompt')).toContainText('glass whale'); // persistence works from file://
  expect(external).toEqual([]);
  expect(errors).toEqual([]);
});
