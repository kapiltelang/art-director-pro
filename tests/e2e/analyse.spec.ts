import { test, expect } from '@playwright/test';
import { FEATURES } from '../../src/features';
import { fresh, tab } from './util';
import { assertClean } from '../unit/helpers';

// Real on-device analysis in headless Chromium at the Pixel 7 viewport.
// The deep-analysis test downloads the free CLIP model (~64 MB) + ONNX runtime once; set SKIP_MODEL=1 to skip it offline.

 (FEATURES.imageAnalysis ? test.describe : test.describe.skip)('v9: image input (on-device)', () => {
  test('upload → palette with hex + names → use as palette → pending suggestions → recreated prompt', async ({ page }) => {
    await fresh(page);
    await tab(page, 'analyse');
    const t0 = Date.now();
    await page.getByTestId('analyse-file').setInputFiles('tests/fixtures/wave.jpg');
    await expect(page.getByTestId('swatch-item').first()).toBeVisible();
    const ms = Date.now() - t0;
    console.log(`palette + stats in ${ms} ms`);
    const hexes = await page.getByTestId('swatch-item').evaluateAll((els) => els.map((e) => e.getAttribute('data-hex')));
    expect(hexes.length).toBeGreaterThanOrEqual(4);
    hexes.forEach((h) => expect(h).toMatch(/^#[0-9a-f]{6}$/));
    await expect(page.getByTestId('image-aspect')).toContainText('480×');
    await expect(page.getByTestId('analyse-camera-file')).toHaveAttribute('capture', 'environment');
    // pending only until approved
    const pending = page.getByTestId('image-pending').getByTestId('suggestion');
    expect(await pending.count()).toBeGreaterThanOrEqual(3);
    await tab(page, 'final');
    await expect(page.getByTestId('final-empty')).toBeVisible();
    await tab(page, 'analyse');
    await page.getByTestId('use-palette').click();
    await tab(page, 'final');
    await page.getByTestId('engine').locator('[data-value="flux"]').click();
    const flux = await page.getByTestId('final-prompt').inputValue();
    expect(flux).toContain(hexes[0]!);
    assertClean(flux);
    await tab(page, 'analyse');
    await page.getByTestId('approve-all').click();
    await expect(page.getByTestId('image-pending').getByTestId('suggestion')).toHaveCount(0);
    const rec = (await page.getByTestId('recreated-prompt').textContent()) || '';
    expect(rec.length).toBeGreaterThan(30);
    assertClean(rec);
    // the image is never stored
    const stored = await page.evaluate(() => Object.values(localStorage).join('').length);
    expect(stored).toBeLessThan(200_000);
    expect(await page.evaluate(() => Object.values(localStorage).some((v) => v.includes('data:image')))).toBe(false);
  });

  test('deep analysis with the real CLIP model in the browser (WASM fallback when no WebGPU)', async ({ page }) => {
    test.skip(!!process.env.SKIP_MODEL, 'SKIP_MODEL set');
    test.setTimeout(600_000);
    const hosts = new Set<string>();
    const urls: string[] = [];
    page.on('request', (r) => { try { const u = new URL(r.url()); if (/^https?:$/.test(u.protocol)) { hosts.add(u.host); if (!u.host.startsWith('127.')) urls.push(u.pathname.slice(0, 90)); } } catch { /* ignore */ } });
    await fresh(page);
    const gpu = await page.evaluate(async () => { const g = (navigator as unknown as { gpu?: { requestAdapter: () => Promise<unknown> } }).gpu; return g ? !!(await g.requestAdapter().catch(() => null)) : false; });
    await tab(page, 'analyse');
    await page.getByTestId('analyse-file').setInputFiles('tests/fixtures/wave.jpg');
    await expect(page.getByTestId('deep-analyse')).toContainText('MB once');
    const t0 = Date.now();
    await page.getByTestId('deep-analyse').click();
    await expect(page.getByTestId('vision-progress')).toBeVisible();
    await expect(page.getByTestId('vision-results')).toBeVisible({ timeout: 540_000 });
    const firstMs = Date.now() - t0;
    const info = (await page.getByTestId('vision-results').locator('p').first().textContent()) || '';
    const style = (await page.getByTestId('vision-style').locator('li').first().textContent()) || '';
    const subject = (await page.getByTestId('vision-subject').locator('li').first().textContent()) || '';
    const kind = (await page.getByTestId('vision-kind').locator('li').first().textContent()) || '';
    // second run uses the cached model
    const t1 = Date.now();
    await page.getByTestId('deep-analyse').click();
    await expect(page.getByTestId('deep-analyse')).toBeEnabled({ timeout: 120_000 });
    const warmMs = Date.now() - t1;
    console.log(JSON.stringify({ webgpuAdapter: gpu, info, kind, style, subject, firstRunMs: firstMs, warmRunMs: warmMs, hosts: [...hosts], urls }));
    if (!gpu) expect(info).toContain('WebAssembly');
    expect(style).toMatch(/Ukiyo-e/);
    expect(subject).toMatch(/wave|ocean|sea/i);
    const cats = await page.getByTestId('image-pending').getByTestId('suggestion').evaluateAll((els) => els.map((e) => e.getAttribute('data-category')));
    expect(cats).toEqual(expect.arrayContaining(['subject', 'styles', 'colours', 'aspect']));
    // the user's image is never uploaded: only model/runtime hosts are contacted
    for (const h of hosts) expect(h, h).toMatch(/^(127\.0\.0\.1:\d+|huggingface\.co|.*\.hf\.co|cdn-lfs.*\.huggingface\.co|cdn\.jsdelivr\.net|.*huggingface\.co)$/);
    const posts = urls.length; expect(posts).toBeGreaterThan(0);
    const rec = (await page.getByTestId('recreated-prompt').textContent()) || '';
    expect(rec).toMatch(/Ukiyo-e/);
    assertClean(rec);
  });

  test('optional detailed caption (Florence-2, ~215 MB) when CAPTION=1', async ({ page }) => {
    test.skip(!process.env.CAPTION, 'set CAPTION=1 to run the large caption model test');
    test.setTimeout(900_000);
    await fresh(page);
    await tab(page, 'analyse');
    await page.getByTestId('analyse-file').setInputFiles('tests/fixtures/tiger.jpg');
    const t0 = Date.now();
    await page.getByTestId('caption-btn').click();
    await expect(page.getByTestId('caption-result')).toBeVisible({ timeout: 840_000 });
    const text = (await page.getByTestId('caption-result').textContent()) || '';
    console.log(JSON.stringify({ caption: text, totalMs: Date.now() - t0 }));
    expect(text).toMatch(/tiger/i);
    const subj = page.getByTestId('image-pending').locator('[data-category="subject"]');
    await expect(subj).toHaveCount(1);
    await expect(subj).toContainText(/tiger/i);
    await expect(subj).not.toContainText(/In this image/i);
    // warm second run
    const t1 = Date.now();
    await page.getByTestId('caption-btn').click();
    await expect(page.getByTestId('caption-btn')).toBeEnabled({ timeout: 120_000 });
    console.log(JSON.stringify({ warmCaptionMs: Date.now() - t1 }));
  });
});
