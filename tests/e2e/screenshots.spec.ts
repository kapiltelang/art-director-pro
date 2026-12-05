import { test, expect } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { fresh, tab } from './util';

// Generates the mobile screenshots for the README. Runs only when SHOTS_DIR is set:
//   SHOTS_DIR=../art-director-pro-shots npx playwright test screenshots
const dir = process.env.SHOTS_DIR;

test('mobile screenshots of key tabs (Pixel 7)', async ({ page }) => {
  test.skip(!dir, 'set SHOTS_DIR to generate screenshots');
  test.setTimeout(120_000);
  mkdirSync(dir!, { recursive: true });
  const shot = async (name: string, full = false) => {
    await page.getByTestId('toast').evaluate((e) => e.classList.remove('show'));
    await page.waitForTimeout(300);
    await page.screenshot({ path: `${dir}/${name}.png`, fullPage: full });
  };
  await fresh(page);
  await page.getByTestId('subject-main').fill('A Kathakali dancer mid-spin');
  await page.getByTestId('subject-details').fill('silk skirts flaring, eyes closed');
  await page.getByTestId('subject-setting').fill('an abandoned temple courtyard at dawn');
  await page.locator('textarea').first().blur();
  await shot('01-subject');

  await tab(page, 'direction');
  for (const id of ['comp.thirds', 'focal.light', 'persp.low', 'light.golden', 'light.volumetric', 'tex.impasto', 'finish.gold', 'cons.notext']) await page.locator(`[data-option-id="${id}"]`).click();
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.getByTestId('suggest-btn').click();
  await page.getByTestId('suggestion').first().getByTestId('approve').click();
  await page.evaluate(() => window.scrollTo(0, 0));
  await shot('02-art-direction-suggestions');
  await page.locator('#ad-composition').scrollIntoViewIfNeeded();
  await page.evaluate(() => { const el = document.querySelector('#ad-composition') as HTMLElement; window.scrollTo(0, el.offsetTop - 120); });
  await shot('03-art-direction-composition');
  await page.evaluate(() => { const el = document.querySelector('#ad-lighting') as HTMLElement; window.scrollTo(0, el.offsetTop - 120); });
  await shot('04-art-direction-lighting');
  await shot('art-direction-full', true);

  await tab(page, 'artists');
  for (const id of ['artist.raviverma', 'artist.klimt']) await page.locator(`[data-option-id="${id}"]`).click();
  await page.evaluate(() => window.scrollTo(0, 0));
  await shot('05-artists');
  await shot('artists-full', true);

  await tab(page, 'styles');
  for (const id of ['style.mughal', 'style.artnouveau', 'style.baroque']) await page.locator(`[data-option-id="${id}"]`).click();
  await page.evaluate(() => window.scrollTo(0, 0));
  await shot('06-styles');
  await shot('styles-full', true);

  await tab(page, 'materials');
  for (const id of ['mat.oil', 'mat.canvas']) await page.locator(`[data-option-id="${id}"]`).click();
  await page.evaluate(() => window.scrollTo(0, 0));
  await shot('07-materials');
  await shot('materials-full', true);

  await tab(page, 'colours');
  await page.locator('[data-option-id="pal.rajasthan"]').click();
  await page.evaluate(() => window.scrollTo(0, 0));
  await shot('08-colours');
  await shot('colours-full', true);

  await tab(page, 'styles');
  await page.getByTestId('send-to-fusion').click();
  await expect(page.getByTestId('panel-fusion')).toBeVisible();
  await page.getByTestId('fusion-number').nth(0).fill('50');
  await page.getByTestId('fusion-number').nth(1).fill('30');
  await page.getByTestId('fusion-number').nth(2).fill('10');
  await page.evaluate(() => window.scrollTo(0, 0));
  await shot('09-fusion-invalid-90pct');
  await page.getByTestId('fusion-number').nth(2).fill('20');
  await page.getByTestId('fusion-finalize').click();
  await page.evaluate(() => window.scrollTo(0, 0));
  await shot('10-fusion-finalized');
  await page.evaluate(() => { const el = document.querySelector('#fusion-catalogue') as HTMLElement; window.scrollTo(0, el.offsetTop - 120); });
  await shot('11-fusion-catalogue');

  await tab(page, 'final');
  await page.getByTestId('mood-majestic').click();
  await page.getByTestId('mood-dreamy').click();
  for (const n of ['text', 'watermark', 'extra fingers']) await page.getByTestId(`neg-${n}`).click();
  await page.getByTestId('additional').fill('Marigold petals hang suspended in the air');
  await page.getByTestId('engine').locator('[data-value="midjourney"]').click();
  await page.evaluate(() => window.scrollTo(0, 0));
  await shot('12-final-midjourney');
  await page.getByTestId('engine').locator('[data-value="chatgpt"]').click();
  await page.evaluate(() => window.scrollTo(0, 0));
  await shot('13-final-chatgpt');
  await page.getByTestId('engine').locator('[data-value="midjourney"]').click();
  const mj = await page.getByTestId('final-prompt').inputValue();
  await page.getByTestId('engine').locator('[data-value="chatgpt"]').click();
  const gpt = await page.getByTestId('final-prompt').inputValue();
  const { writeFileSync } = await import('node:fs');
  writeFileSync(`${dir}/sample-prompts.txt`, `MIDJOURNEY\n${mj}\n\nCHATGPT IMAGE\n${gpt}\n`);
  await page.getByTestId('engine').locator('[data-value="midjourney"]').click();
  await shot('final-full', true);
});
