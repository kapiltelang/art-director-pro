import { test, expect } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { fresh, tab } from './util';

// Generates the mobile screenshots for the README. Runs only when SHOTS_DIR is set:
//   SHOTS_DIR=../art-director-pro-shots npx playwright test screenshots
const dir = process.env.SHOTS_DIR;

test('mobile screenshots of key tabs (Pixel 7)', async ({ page }) => {
  test.skip(!dir, 'set SHOTS_DIR to generate screenshots');
  test.setTimeout(300_000);
  mkdirSync(dir!, { recursive: true });
  const top = () => page.evaluate(() => window.scrollTo(0, 0));
  const to = (sel: string) => page.evaluate((s) => { const el = document.querySelector(s) as HTMLElement | null; if (el) window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 110); }, sel);
  const shot = async (name: string, full = false) => {
    await page.getByTestId('toast').evaluate((e) => e.classList.remove('show')).catch(() => undefined);
    await page.waitForTimeout(350);
    await page.screenshot({ path: `${dir}/${name}.png`, fullPage: full });
  };

  await fresh(page);
  await page.getByTestId('subject-main').fill('A koi dragon rising from a lotus pond');
  await page.getByTestId('subject-setting').fill('a misty temple garden at dawn');
  await page.locator('textarea').first().blur();
  await shot('01-subject');
  await to('[data-testid^="festival-"]');
  await shot('02-presets-festivals');

  await tab(page, 'styles');
  await page.getByTestId('style-region-japan').click();
  await page.locator('[data-option-id="style.ukiyoe"]').click();
  await top();
  await shot('03-styles-japan');
  await page.getByTestId('style-region-africa').click();
  await top();
  await shot('04-styles-africa');
  await page.getByTestId('style-region-all').click();

  await tab(page, 'colours');
  await page.locator('[data-option-id="pal.sakura"]').click();
  await page.getByTestId('colour-region-japan').click();
  await top();
  await shot('05-colours-regional');

  await tab(page, 'direction');
  for (const id of ['comp.thirds', 'light.golden', 'cons.notext']) await page.locator(`[data-option-id="${id}"]`).click();
  await top();
  await shot('06-art-direction');

  await tab(page, 'final');
  await page.getByTestId('mood-serene').click();
  await page.getByTestId('engine').locator('[data-value="midjourney"]').click();
  await page.getByTestId('mj-raw').check();
  await page.getByTestId('mj-sref').fill('2847591036');
  await top();
  await shot('07-final-midjourney');
  await to('#mj');
  await shot('08-midjourney-parameters');
  const prompts: Record<string, string> = {};
  for (const e of ['universal', 'midjourney', 'chatgpt', 'grok', 'flux']) {
    await page.getByTestId('engine').locator(`[data-value="${e}"]`).click();
    prompts[e] = await page.getByTestId('final-prompt').inputValue();
  }
  await page.getByTestId('engine').locator('[data-value="flux"]').click();
  await top();
  await shot('09-final-flux');

  await tab(page, 'motion');
  await page.getByTestId('move-water').click().catch(() => undefined);
  await page.getByTestId('move-smoke').click();
  await page.getByTestId('camera-pushin').click();
  await page.getByTestId('ending-hold').click();
  await page.getByTestId('video-engine').locator('[data-value="grok"]').click();
  await page.getByTestId('motion-sound').fill('soft water, wind chimes and a low drone');
  await top();
  await shot('10-motion-grok');
  const motion = await page.getByTestId('motion-prompt').inputValue();
  await page.getByTestId('video-engine').locator('[data-value="mj"]').click();
  const motionMj = await page.getByTestId('motion-prompt').inputValue();

  await tab(page, 'social');
  const tags = page.getByTestId('hashtag');
  for (let i = 0; i < 4; i++) await tags.nth(i).click();
  await top();
  await shot('11-captions');
  const ig = (await page.getByTestId('ig-caption').textContent()) || '';
  const x = (await page.getByTestId('x-post').textContent()) || '';

  await page.waitForTimeout(4500); // auto-history
  await tab(page, 'library');
  await page.getByTestId('fav-btn').first().click();
  await top();
  await shot('12-library');

  await tab(page, 'analyse');
  await page.getByTestId('analyse-file').setInputFiles('tests/fixtures/wave.jpg');
  await expect(page.getByTestId('swatch-item').first()).toBeVisible();
  await top();
  await shot('13-analyse-palette');
  if (!process.env.SKIP_MODEL) {
    await page.getByTestId('deep-analyse').click();
    await expect(page.getByTestId('vision-results')).toBeVisible({ timeout: 240_000 });
    await to('[data-testid="vision-results"]');
    await shot('14-analyse-deep');
    await to('#image-suggestions');
    await shot('15-analyse-suggestions');
  }
  await page.getByTestId('settings-btn').click();
  await page.waitForTimeout(300);
  await shot('16-settings');

  writeFileSync(`${dir}/sample-prompts.txt`, [
    ...Object.entries(prompts).map(([k, v]) => `${k.toUpperCase()}\n${v}`),
    `GROK IMAGINE VIDEO\n${motion}`, `MIDJOURNEY VIDEO\n${motionMj}`, `INSTAGRAM CAPTION\n${ig}`, `X POST\n${x}`,
  ].join('\n\n') + '\n');
});
