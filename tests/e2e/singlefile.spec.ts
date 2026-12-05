import { test, expect } from '@playwright/test';
import { FEATURES } from '../../src/features';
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
  // The single file has no thumbs/ folder: it keeps the hand-drawn SVG thumbnails and never requests sample images.
  expect(await page.locator('img.thumb-img').count()).toBe(0);
  expect(await page.locator('[data-testid="card"] .thumb-svg svg').count()).toBeGreaterThanOrEqual(98);
  await page.reload();
  await expect(page.getByTestId('live-prompt')).toContainText('glass whale'); // persistence works from file://
  expect(external).toEqual([]);
  expect(errors).toEqual([]);
});

test('single-file HTML: deep analysis loads transformers.js from the CDN on tap (online)', async ({ page }) => {
  test.skip(!FEATURES.imageAnalysis, 'Analyse Image is hidden (FEATURES.imageAnalysis)');
  test.skip(!existsSync(file) || !!process.env.SKIP_MODEL, 'needs dist-single and network');
  test.setTimeout(300_000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const external: string[] = [];
  page.on('request', (r) => { if (/^https?:/.test(r.url())) external.push(new URL(r.url()).host); });
  await page.goto(pathToFileURL(file).href);
  await page.getByTestId('tab-analyse').click();
  await page.getByTestId('analyse-file').setInputFiles('tests/fixtures/wave.jpg');
  await expect(page.getByTestId('swatch-item').first()).toBeVisible();
  expect(external).toEqual([]); // nothing downloaded until the user taps Deep analyse
  await page.getByTestId('deep-analyse').click();
  await expect(page.getByTestId('vision-results')).toBeVisible({ timeout: 240_000 });
  await expect(page.getByTestId('vision-style').locator('li').first()).toContainText('Ukiyo-e');
  expect(external).toContain('cdn.jsdelivr.net');
  expect(errors).toEqual([]);
});
