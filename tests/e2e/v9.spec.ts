import { test, expect } from '@playwright/test';
import { fresh, tab } from './util';
import { assertClean } from '../unit/helpers';

test.describe('v9: Midjourney parameters', () => {
  test('version list, raw/HD per version, sref + sw, seed, --p, tile', async ({ page }) => {
    await fresh(page);
    await page.getByTestId('subject-main').fill('A glass whale over a sleeping city');
    await tab(page, 'final');
    await page.getByTestId('engine').locator('[data-value="midjourney"]').click();
    const out = () => page.getByTestId('final-prompt').inputValue();
    expect(await page.getByTestId('mj-version').locator('option').allTextContents()).toEqual(['V8.2 (default)', 'V8.1', 'V7', 'Niji 7', 'Niji 8']);
    expect(await out()).toBe('A glass whale over a sleeping city. --ar 9:16 --v 8.2');
    await page.getByTestId('mj-raw').check();
    await page.getByTestId('mj-hd').check();
    await page.getByTestId('mj-sref').fill('1234567 https://example.com/ref.png');
    await page.getByTestId('mj-seed').fill('42abc');
    await page.getByTestId('mj-p').check();
    await page.getByTestId('mj-pcode').fill('m7abc');
    await page.getByTestId('tile-toggle').check();
    expect(await out()).toMatch(/ --ar 9:16 --sref 1234567 https:\/\/example\.com\/ref\.png --p m7abc --seed 42 --raw --hd --tile --v 8\.2$/);
    await page.getByTestId('mj-version').selectOption('7');
    expect(await out()).not.toContain('--hd');
    await expect(page.getByTestId('mj-hd')).toBeDisabled();
    await page.getByTestId('mj-version').selectOption('niji 8');
    const n = await out();
    expect(n).toMatch(/--hd --tile --niji 8$/);
    expect(n).not.toContain('--raw');
    await expect(page.getByTestId('mj-raw')).toBeDisabled();
    assertClean(n);
  });
});

test.describe('v9: Motion tab', () => {
  test('per-engine output: MJ video params, Grok settings + sound, Kling negative box, Runway positive-only', async ({ page }) => {
    await fresh(page);
    await page.getByTestId('subject-main').fill('A lantern festival on a river');
    await tab(page, 'motion');
    await expect(page.getByTestId('motion-empty')).toBeVisible();
    await page.getByTestId('move-lights').click();
    await page.getByTestId('camera-pushin').click();
    await page.getByTestId('ending-hold').click();
    const prompt = () => page.getByTestId('motion-prompt').inputValue();
    // Midjourney video
    await page.getByRole('radio', { name: 'High motion' }).click();
    await page.getByTestId('mjv-loop').check();
    await page.getByTestId('mjv-bs').selectOption('2');
    let p = await prompt();
    expect(p).toMatch(/^Small lights twinkle on one by one\. The camera pushes in slowly\./);
    expect(p).toMatch(/ --motion high --loop --bs 2$/);
    expect(p).not.toContain('lantern festival'); // only the change is described
    // Grok Imagine
    await page.getByTestId('video-engine').locator('[data-value="grok"]').click();
    await page.getByTestId('motion-sound').fill('soft water and distant drums');
    await page.getByTestId('video-duration').selectOption('10');
    await page.getByTestId('video-resolution').selectOption('1080p');
    p = await prompt();
    expect(p).not.toMatch(/--/);
    expect(p).toContain('The soundtrack carries soft water and distant drums.');
    await expect(page.getByTestId('motion-settings')).toContainText('Length: 10s');
    await expect(page.getByTestId('motion-settings')).toContainText('Resolution: 1080p');
    // Kling: separate negative box
    await page.getByTestId('video-engine').locator('[data-value="kling"]').click();
    await page.getByTestId('video-negatives').fill('morphing faces, flicker');
    await expect(page.getByTestId('motion-negbox')).toContainText('morphing faces, flicker');
    expect(await prompt()).not.toContain('morphing');
    // Runway: positive-only phrasing
    await page.getByTestId('video-engine').locator('[data-value="runway"]').click();
    await page.getByTestId('custom-move').fill('no flicker');
    p = await prompt();
    expect(p).not.toMatch(/\bno\b/i);
    expect(p).toContain('steady, even light');
    await expect(page.getByTestId('motion-sound')).toHaveCount(0);
    assertClean(p);
    // 9:16 crop note only when the still is not 9:16
    await tab(page, 'final');
    await page.getByTestId('aspect-16:9').click();
    await tab(page, 'motion');
    expect(await prompt()).toContain('survives a 9:16 crop');
  });
});

test.describe('v9: captions', () => {
  test('Instagram hashtag limit of 5, AI disclosure, X counter ≤ 280', async ({ page }) => {
    await fresh(page);
    await page.getByTestId('subject-main').fill('A koi dragon rising from a lotus pond');
    await tab(page, 'styles');
    await page.locator('[data-option-id="style.ukiyoe"]').click();
    await tab(page, 'social');
    const tags = page.getByTestId('hashtag');
    expect(await tags.count()).toBeGreaterThan(6);
    for (let i = 0; i < 5; i++) await tags.nth(i).click();
    await tags.nth(5).click();
    await expect(page.getByTestId('toast')).toHaveText('Instagram limit: 5 hashtags');
    await expect(page.locator('[data-testid="hashtag"][aria-pressed="true"]')).toHaveCount(5);
    const ig = (await page.getByTestId('ig-caption').textContent()) || '';
    expect(ig.match(/#\w+/g)).toHaveLength(5);
    expect(ig).toContain('AI-generated');
    expect(ig).not.toMatch(/Follow @/); // public app: no handle until the user sets one
    await page.getByTestId('ig-handle').fill('artxoninsta');
    await expect(page.getByTestId('ig-caption')).toContainText('Follow @artxoninsta for more.');
    await page.getByTestId('custom-tags').fill('#extra1 #extra2');
    await expect(page.getByTestId('tag-overflow')).toBeVisible();
    await page.getByTestId('x-note').fill('a very long note '.repeat(30));
    const [used, limit] = ((await page.getByTestId('x-counter').textContent()) || '').split('/').map(Number);
    expect(limit).toBe(280);
    expect(used).toBeLessThanOrEqual(280);
  });
});

test.describe('v9: library persistence', () => {
  test('history auto-saves, favourites and projects survive a reload; reset is non-destructive', async ({ page }) => {
    await fresh(page);
    await page.getByTestId('subject-main').fill('A heron standing in still water');
    await tab(page, 'final');
    await page.getByTestId('project-name').fill('Herons');
    await page.getByTestId('save-project').click();
    await tab(page, 'library');
    await expect(page.getByTestId('history-item').first()).toBeVisible({ timeout: 10_000 }); // auto-history after ~4s
    await page.getByTestId('fav-btn').first().click();
    await page.reload();
    await tab(page, 'library');
    await expect(page.getByTestId('history-item').first()).toContainText('A heron standing in still water');
    await expect(page.getByTestId('fav-btn').first()).toHaveAttribute('aria-pressed', 'true');
    await page.getByTestId('lib-view').locator('[data-value="favourites"]').click();
    await expect(page.getByTestId('history-item')).toHaveCount(1);
    await page.getByTestId('lib-view').locator('[data-value="projects"]').click();
    await expect(page.getByTestId('project-item')).toContainText('Herons');
    await page.getByTestId('project-dup').first().click();
    await expect(page.getByTestId('project-item')).toHaveCount(2);
    // reset keeps the library
    await tab(page, 'final');
    page.once('dialog', (d) => d.accept());
    await page.getByTestId('reset-btn').click();
    await tab(page, 'final');
    await expect(page.getByTestId('final-empty')).toBeVisible();
    await tab(page, 'library');
    await page.getByTestId('lib-view').locator('[data-value="projects"]').click();
    await expect(page.getByTestId('project-item')).toHaveCount(2);
    await page.getByTestId('project-open').last().click();
    await tab(page, 'subject');
    await expect(page.getByTestId('subject-main')).toHaveValue('A heron standing in still water');
  });
});

test.describe('v9: presets, regions and settings', () => {
  test('festival preset, region filter, care badge, Hindi labels and large text persist', async ({ page }) => {
    await fresh(page);
    await page.getByTestId('festival-lunarnewyear').click();
    await tab(page, 'final');
    const p = await page.getByTestId('final-prompt').inputValue();
    expect(p.length).toBeGreaterThan(40);
    assertClean(p);
    await tab(page, 'styles');
    await page.getByTestId('style-region-japan').click();
    const ids = await page.locator('[data-testid="card"]').evaluateAll((els) => els.map((e) => e.getAttribute('data-option-id')));
    expect(ids).toContain('style.ukiyoe');
    expect(ids).not.toContain('style.mughal');
    await page.getByTestId('style-region-oceania').click();
    await expect(page.locator('[data-option-id="style.aboriginaldot"] .care')).toBeVisible();
    await page.getByTestId('settings-btn').click();
    await page.getByTestId('lang').locator('[data-value="hi"]').click();
    await page.getByTestId('large-text').check();
    await page.reload();
    await expect(page.getByTestId('tab-subject')).toContainText('विषय');
    expect(await page.evaluate(() => document.documentElement.classList.contains('large-text'))).toBe(true);
  });
});

test.describe('v9.1: Analyse Image is hidden', () => {
  test('no Analyse tab, and using the app never contacts model or CDN hosts', async ({ page }) => {
    const hosts = new Set<string>();
    const assets: string[] = [];
    page.on('request', (r) => {
      try {
        const u = new URL(r.url());
        if (/^https?:$/.test(u.protocol)) hosts.add(u.host);
        if (u.pathname.includes('/assets/')) assets.push(u.pathname);
      } catch { /* ignore */ }
    });
    await fresh(page);
    await expect(page.getByTestId('tab-analyse')).toHaveCount(0);
    await expect(page.getByTestId('panel-analyse')).toHaveCount(0);
    expect(await page.locator('.brand p').textContent()).toMatch(/v9\.1/);
    await tab(page, 'styles');
    await tab(page, 'final');
    await tab(page, 'motion');
    await tab(page, 'library');
    const external = [...hosts].filter((h) => !/^127\.0\.0\.1:\d+$/.test(h));
    expect(external).toEqual([]);
    expect(assets.join(' ')).not.toMatch(/transformers|embeds\.gen/i);
  });
});
