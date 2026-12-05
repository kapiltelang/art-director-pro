import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { fresh, tab, finalPrompt } from './util';

const fx = (n: string) => readFileSync(`tests/fixtures/online/${n}.json`, 'utf8');
const CORS = { 'access-control-allow-origin': '*', 'content-type': 'application/json' };
const PIC = readFileSync('public/thumbs/style/style.ukiyoe.webp');

/** Mock Wikipedia / Wikidata / Wikimedia thumbnails. Returns the list of API requests seen. */
async function mockNet(page: Page, opts: { status?: number; delayMs?: number; hang?: boolean } = {}) {
  const seen: string[] = [];
  await page.route(/en\.wikipedia\.org\/w\/api\.php/, async (route) => {
    const url = new URL(route.request().url());
    seen.push(`wp:${url.searchParams.get('gsrsearch')}`);
    if (opts.hang) return; // never answered → timeout
    if (opts.delayMs) await new Promise((r) => setTimeout(r, opts.delayMs));
    if (opts.status) return route.fulfill({ status: opts.status, headers: CORS, body: '{}' });
    const q = (url.searchParams.get('gsrsearch') || '').toLowerCase();
    const file = q.includes('klimt') ? 'wp_Klimt' : q.includes('ukiyo') ? 'wp_ukiyo-e' : q.includes('silk') ? 'wp_silk' : null;
    return route.fulfill({ status: 200, headers: CORS, body: file ? fx(file) : '{"batchcomplete":""}' });
  });
  await page.route(/www\.wikidata\.org\/w\/api\.php/, (route) => {
    const e = new URL(route.request().url()).searchParams.get('entity');
    seen.push(`wd:${e}`);
    return route.fulfill({ status: 200, headers: CORS, body: e === 'Q34661' ? fx('wd_Q34661') : e === 'Q185905' ? fx('wd_Q185905') : '{"claims":{}}' });
  });
  await page.route(/\.wikimedia\.org\/.*\.(jpg|jpeg|png)/i, (route) => route.fulfill({ status: 200, contentType: 'image/webp', body: PIC }));
  return seen;
}
const state = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('artDirectorPro.state.v1') || '{}'));

test.describe('v9.4: online search', () => {
  test('artists: Klimt → local filter stays instant, online card appears, tap adds a selected custom artist', async ({ page }) => {
    const seen = await mockNet(page);
    await fresh(page);
    await tab(page, 'artists');
    await page.getByTestId('artist-search').fill('Klimt');
    await expect(page.locator('[data-option-id="artist.klimt"]')).toBeVisible(); // instant local match
    const online = page.getByTestId('online-customArtists');
    await expect(online.getByTestId('online-customArtists-card').first()).toBeVisible();
    await expect(online.locator('[data-online-id="Q34661"]')).toContainText('Gustav Klimt');
    await expect(online.locator('[data-online-id="Q34661"]')).toContainText('Austrian symbolist painter');
    await expect(online.locator('[data-online-id="Q34661"] img.thumb-img.loaded')).toHaveCount(1); // remote thumbnail loaded
    await expect(online.getByText('Silk')).toHaveCount(0);
    // artists only: the painting and the disambiguation page are not offered
    await expect(online.locator('[data-online-id="Q698487"]')).toHaveCount(0);
    expect(seen.filter((s) => s.startsWith('wp:'))).toEqual(['wp:Klimt']);
    await online.locator('[data-online-id="Q34661"]').click();
    const card = page.getByTestId('customArtists-online-card');
    await expect(card).toContainText('Gustav Klimt');
    await expect(card.locator('img.thumb-img')).toHaveCount(1);
    const st = await state(page);
    expect(st.customArtists[0]).toMatchObject({ text: 'Gustav Klimt', ref: 'Q34661', src: 'wikipedia' });
    expect(st.customArtists[0].thumb).toMatch(/^https:\/\/.*wikimedia\.org\//);
    expect(st.customStyles).toEqual([]);
    expect(st.fusion.items).toEqual([]);
    expect(await finalPrompt(page)).toMatch(/Inspired by[^.]*Gustav Klimt/);
    expect(await finalPrompt(page)).not.toMatch(/In the style of[^.]*Klimt/);
    await page.reload(); // persists
    await tab(page, 'artists');
    await expect(page.getByTestId('customArtists-online-card')).toContainText('Gustav Klimt');
    await page.getByTestId('customArtists-online-card-remove').click();
    await expect(page.getByTestId('customArtists-online-card')).toHaveCount(0);
  });

  test('styles: ukiyo-e shows the movement, not the artist Hokusai; pick feeds "In the style of" only', async ({ page }) => {
    await mockNet(page);
    await fresh(page);
    await tab(page, 'styles');
    await page.getByTestId('style-search').fill('ukiyo-e');
    const online = page.getByTestId('online-customStyles');
    await expect(online.locator('[data-online-id="Q185905"]')).toBeVisible();
    await expect(online.getByTestId('online-customStyles-card').filter({ hasText: 'Hokusai' })).toHaveCount(0);
    await online.locator('[data-online-id="Q185905"]').click();
    await expect(page.getByTestId('customStyles-online-card')).toContainText('Ukiyo-e');
    const st = await state(page);
    expect(st.customStyles[0]).toMatchObject({ text: 'Ukiyo-e', ref: 'Q185905' });
    expect(st.customArtists).toEqual([]);
    expect(await finalPrompt(page)).toMatch(/In the style of[^.]*Ukiyo-e/);
    await tab(page, 'styles');
    await page.getByTestId('send-to-fusion').click();
    expect((await state(page)).fusion.items.map((x: any) => x.name)).toContain('Ukiyo-e');
  });

  test('materials: silk → custom material feeds "Created with"', async ({ page }) => {
    await mockNet(page);
    await fresh(page);
    await tab(page, 'materials');
    await page.getByTestId('material-search').fill('silk');
    const online = page.getByTestId('online-customMaterials');
    await expect(online.locator('[data-online-id]').first()).toBeVisible();
    await online.getByTestId('online-customMaterials-card').filter({ hasText: "Fine, lustrous" }).first().click();
    expect(await finalPrompt(page)).toMatch(/Created with[^.]*\bsilk\b/);
  });

  test('fusion: an online style is added to the custom styles and the fusion; artists never are', async ({ page }) => {
    await mockNet(page);
    await fresh(page);
    await tab(page, 'fusion');
    await page.getByTestId('fusion-search').fill('ukiyo-e');
    await page.getByTestId('online-fusion').locator('[data-online-id="Q185905"]').click();
    const st = await state(page);
    expect(st.customStyles.map((c: any) => c.text)).toContain('Ukiyo-e');
    expect(st.fusion.items.map((x: any) => x.name)).toContain('Ukiyo-e');
    await page.getByTestId('fusion-search').fill('Klimt');
    await expect(page.getByTestId('online-fusion')).toHaveAttribute('data-status', 'empty');
  });

  test('motifs and art direction: results can be added; art direction asks which category', async ({ page }) => {
    await mockNet(page);
    await fresh(page);
    await page.getByTestId('motif-search').fill('silk');
    await page.getByTestId('online-motifs').getByTestId('online-motifs-card').filter({ hasText: "Fine, lustrous" }).first().click();
    expect((await state(page)).customMotifs[0]).toMatchObject({ ref: expect.any(String), src: 'wikipedia' });
    expect(await finalPrompt(page)).toMatch(/Featuring[^.]*silk/);
    await tab(page, 'direction');
    await page.getByTestId('ad-search').fill('silk');
    await page.getByTestId('online-ad').getByTestId('online-ad-card').filter({ hasText: "Fine, lustrous" }).first().click();
    await page.getByTestId('online-ad-target-texture').click();
    const st = await state(page);
    expect(st.adCustom.texture[0]).toMatchObject({ text: 'silk', src: 'wikipedia' });
  });

  test('debounced: typing fast sends one request; "Open web search" opens Google Images in a new tab', async ({ page }) => {
    const seen = await mockNet(page);
    await fresh(page);
    await tab(page, 'styles');
    const box = page.getByTestId('style-search');
    await box.pressSequentially('uki', { delay: 40 });
    await box.pressSequentially('yo-e', { delay: 40 });
    await expect(page.getByTestId('online-customStyles')).toHaveAttribute('data-status', 'ok');
    expect(seen.filter((s) => s.startsWith('wp:'))).toEqual(['wp:ukiyo-e']);
    const link = page.getByTestId('online-customStyles-web');
    await expect(link).toHaveAttribute('target', '_blank');
    await expect(link).toHaveAttribute('rel', /noopener/);
    const href = (await link.getAttribute('href'))!;
    expect(href).toMatch(/^https:\/\/www\.google\.com\/search\?tbm=isch&q=ukiyo-e/);
    expect(await page.getByTestId('style-search').inputValue()).toBe('ukiyo-e');
  });

  test('offline: small message, local results still work; back online resumes', async ({ page, context }) => {
    await mockNet(page);
    await fresh(page);
    await tab(page, 'styles');
    await context.setOffline(true);
    await page.getByTestId('style-search').fill('cubism');
    await expect(page.getByTestId('online-customStyles-msg')).toContainText('offline');
    await expect(page.locator('[data-option-id="style.cubism"]')).toBeVisible();
    await expect(page.getByTestId('online-customStyles-web')).toBeVisible(); // fallback link stays
    await context.setOffline(false);
    await page.getByTestId('style-search').fill('ukiyo-e');
    await expect(page.locator('[data-online-id="Q185905"]')).toBeVisible();
  });

  test('server error shows a message and Retry works', async ({ page }) => {
    let fail = true;
    await mockNet(page);
    await page.route(/en\.wikipedia\.org\/w\/api\.php/, (route) => (fail ? route.fulfill({ status: 503, headers: CORS, body: '{}' }) : route.fallback()));
    await fresh(page);
    await tab(page, 'styles');
    await page.getByTestId('style-search').fill('ukiyo-e');
    await expect(page.getByTestId('online-customStyles-msg')).toContainText('not available');
    fail = false;
    await page.getByTestId('online-customStyles-retry').click();
    await expect(page.locator('[data-online-id="Q185905"]')).toBeVisible();
  });

  test('timeout shows a message', async ({ page }) => {
    test.setTimeout(40_000);
    await mockNet(page, { hang: true });
    await fresh(page);
    await tab(page, 'artists');
    await page.getByTestId('artist-search').fill('Klimt');
    await expect(page.getByTestId('online-customArtists-msg')).toContainText('too long', { timeout: 15_000 });
    await expect(page.locator('[data-option-id="artist.klimt"]')).toBeVisible();
  });

  test('no results message, and a broken thumbnail falls back to the SVG', async ({ page }) => {
    await mockNet(page);
    await page.route(/\.wikimedia\.org\/.*\.(jpg|jpeg|png)/i, (route) => route.fulfill({ status: 404, body: '' }));
    await fresh(page);
    await tab(page, 'artists');
    await page.getByTestId('artist-search').fill('zzqx');
    await expect(page.getByTestId('online-customArtists-empty')).toBeVisible();
    await page.getByTestId('artist-search').fill('Klimt');
    const card = page.locator('[data-online-id="Q34661"]');
    await expect(card).toBeVisible();
    await expect(card.locator('img.thumb-img')).toHaveCount(0, { timeout: 10_000 });
    await expect(card.locator('.thumb-svg svg')).toBeVisible();
  });

  test('colour hex searches never go online; branding says ArtX', async ({ page }) => {
    const seen = await mockNet(page);
    await fresh(page);
    expect(await page.locator('.brand h1').textContent()).toBe('ArtX');
    expect(await page.title()).toContain('ArtX');
    await tab(page, 'colours');
    await page.getByTestId('colour-search').fill('#d4a537');
    await page.waitForTimeout(800);
    expect(seen).toEqual([]);
    expect(await page.locator('body').innerText()).not.toMatch(/kapiltelang/i);
  });
});
