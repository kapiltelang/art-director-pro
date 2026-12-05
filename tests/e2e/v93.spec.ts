import { test, expect, type Page } from '@playwright/test';
import { fresh, tab, finalPrompt } from './util';

/** Scroll every card into view so lazy images load, then return [id, naturalWidth] for every sample image. */
async function loadAll(page: Page, sel: string) {
  const n = await page.locator(sel).count();
  for (let i = 0; i < n; i += 4) await page.locator(sel).nth(i).scrollIntoViewIfNeeded();
  await page.locator(sel).last().scrollIntoViewIfNeeded();
  await expect.poll(() => page.$$eval(`${sel} img.thumb-img`, (els) => els.filter((e) => !(e as HTMLImageElement).complete).length), { timeout: 20_000 }).toBe(0);
  return page.$$eval(`${sel} img.thumb-img`, (els) => els.map((e) => [(e as HTMLImageElement).currentSrc, (e as HTMLImageElement).naturalWidth] as [string, number]));
}

test.describe('v9.3: real AI sample thumbnails', () => {
  const tabs: [string, number][] = [['styles', 98], ['artists', 33], ['materials', 52], ['direction', 58]];
  for (const [id, count] of tabs) {
    test(`${id}: ${count} sample images load, each unique, SVG kept underneath`, async ({ page }) => {
      const bad: string[] = [];
      page.on('response', (r) => { if (r.url().includes('/thumbs/') && r.status() >= 400) bad.push(r.url()); });
      await fresh(page);
      await tab(page, id);
      const imgs = await loadAll(page, '[data-testid="card"]');
      expect(imgs.length).toBe(count);
      expect(imgs.every(([, w]) => w === 256), JSON.stringify(imgs.filter(([, w]) => w !== 256))).toBe(true);
      expect(new Set(imgs.map(([s]) => s)).size).toBe(count);
      expect(bad).toEqual([]);
      expect(await page.locator('[data-testid="card"] .thumb .thumb-svg svg').count()).toBeGreaterThanOrEqual(count);
      expect(await page.locator('[data-testid="card"] img.thumb-img.loaded').count()).toBe(count);
    });
  }

  test('presets and festivals show their sample images', async ({ page }) => {
    await fresh(page);
    const imgs = await loadAll(page, '.preset');
    expect(imgs.length).toBe(24);
    expect(imgs.every(([, w]) => w === 256)).toBe(true);
  });

  test('tapping an image card still updates state and the prompt', async ({ page }) => {
    await fresh(page);
    await tab(page, 'styles');
    const card = page.locator('[data-testid="card"][data-option-id="style.ukiyoe"]');
    await card.locator('img.thumb-img').click();
    await expect(card).toHaveAttribute('aria-pressed', 'true');
    await tab(page, 'direction');
    await page.locator('[data-testid="card"][data-option-id="light.candle"] img.thumb-img').click();
    expect(await finalPrompt(page)).toMatch(/candlelight/i);
    const st = JSON.parse((await page.evaluate(() => localStorage.getItem('artDirectorPro.state.v1'))) || '{}');
    expect(st.styles).toContain('style.ukiyoe');
  });

  test('a missing image falls back to the SVG', async ({ page }) => {
    await page.route('**/thumbs/style/style.cubism.webp', (r) => r.fulfill({ status: 404, body: '' }));
    await fresh(page);
    await tab(page, 'styles');
    const card = page.locator('[data-testid="card"][data-option-id="style.cubism"]');
    await card.scrollIntoViewIfNeeded();
    await expect(card.locator('img.thumb-img')).toHaveCount(0, { timeout: 10_000 });
    await expect(card.locator('.thumb-svg svg')).toBeVisible();
  });
});
