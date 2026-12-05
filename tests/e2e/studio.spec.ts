import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { fresh, tab, livePrompt, finalPrompt, thumbSignatures } from './util';
import { assertClean } from '../unit/helpers';

test.describe('visual galleries', () => {
  const tabs: [string, number][] = [['direction', 90], ['artists', 24], ['styles', 30], ['materials', 24], ['colours', 20]];
  for (const [id, min] of tabs) {
    test(`${id}: every card shows its own distinct, rendered thumbnail`, async ({ page }) => {
      await fresh(page);
      await tab(page, id);
      const sigs = await thumbSignatures(page);
      expect(sigs.length).toBeGreaterThanOrEqual(min);
      expect(new Set(sigs).size).toBe(sigs.length);
      // each thumbnail actually renders with a size
      const sizes = await page.$$eval('[data-testid="card"] .thumb svg', (els) => els.map((e) => e.getBoundingClientRect().width));
      expect(sizes.every((w) => w > 60)).toBe(true);
    });
  }

  test('clicking a thumbnail updates shared state in every category', async ({ page }) => {
    await fresh(page);
    const picks: [string, string, RegExp][] = [
      ['direction', 'comp.golden', /golden-ratio spiral/],
      ['direction', 'light.neon', /neon magenta and cyan/],
      ['direction', 'tex.grain', /analogue film grain/],
      ['artists', 'artist.hokusai', /Katsushika Hokusai/],
      ['styles', 'style.artdeco', /Art Deco/],
      ['materials', 'mat.charcoal', /charcoal/],
      ['colours', 'pal.tealorange', /teal-and-orange palette/],
    ];
    for (const [t, id, re] of picks) {
      await tab(page, t);
      const card = page.locator(`[data-testid="card"][data-option-id="${id}"]`);
      await card.scrollIntoViewIfNeeded();
      await expect(card).toHaveAttribute('aria-pressed', 'false');
      await card.click();
      await expect(card).toHaveAttribute('aria-pressed', 'true');
      await expect(card.locator('.check')).toBeVisible();
      expect(await livePrompt(page)).toMatch(re);
    }
    // tab badges reflect counts
    await expect(page.getByTestId('tab-direction').locator('.tab-count')).toHaveText('3');
    await expect(page.getByTestId('tab-artists').locator('.tab-count')).toHaveText('1');
    // deselect removes it from the prompt
    await tab(page, 'colours');
    await page.locator('[data-testid="card"][data-option-id="pal.tealorange"]').click();
    expect(await livePrompt(page)).not.toMatch(/teal-and-orange/);
    // single-select category: composition replaces previous pick
    await tab(page, 'direction');
    await page.locator('[data-option-id="comp.thirds"]').click();
    await expect(page.locator('[data-option-id="comp.golden"]')).toHaveAttribute('aria-pressed', 'false');
    expect(await livePrompt(page)).toMatch(/rule of thirds/);
    expect(await livePrompt(page)).not.toMatch(/golden-ratio/);
  });
});

test.describe('multi-style fusion', () => {
  test('2–5 limit, 100% rule, equal and manual weighting, roles and finalize', async ({ page }) => {
    await fresh(page);
    await page.getByTestId('subject-main').fill('A lotus temple floating in clouds');
    await tab(page, 'fusion');
    const card = (id: string) => page.locator(`[data-testid="fusion-card"][data-option-id="${id}"]`);
    const finalize = page.getByTestId('fusion-finalize');

    // catalogue is visual + searchable
    const sigs = await thumbSignatures(page, 'fusion-card');
    expect(new Set(sigs).size).toBe(sigs.length);
    await page.getByTestId('fusion-search').fill('art deco');
    await expect(page.locator('[data-testid="fusion-card"]')).toHaveCount(1);
    await page.getByTestId('fusion-search').fill('');

    await card('style.artdeco').click();
    await expect(page.getByTestId('fusion-total')).toHaveText('100%');
    await expect(finalize).toBeDisabled(); // only one style
    await expect(page.getByTestId('fusion-errors')).toContainText('at least 2');

    await card('style.ukiyoe').click();
    await card('style.mughal').click();
    await expect(page.getByTestId('fusion-number')).toHaveCount(3);
    expect(await page.getByTestId('fusion-number').evaluateAll((els) => els.map((e) => (e as HTMLInputElement).value))).toEqual(['34', '33', '33']);
    await expect(page.getByTestId('fusion-total')).toHaveText('100%');
    await expect(finalize).toBeEnabled();
    // roles auto-assigned
    await expect(page.locator('[data-testid="fusion-row"] .role-tag')).toHaveText(['primary', 'secondary', 'accent']);

    // manual weighting breaks the 100% rule
    await page.getByTestId('fusion-number').first().fill('60');
    await expect(page.getByTestId('fusion-total')).toHaveText('126%');
    await expect(page.getByTestId('fusion-mode')).toHaveText('Manual weighting');
    await expect(finalize).toBeDisabled();
    await expect(page.getByTestId('fusion-errors')).toContainText('exactly 100%');
    // slider also edits weight
    const slider = page.getByTestId('fusion-slider').nth(1);
    await slider.fill('20');
    await page.getByTestId('fusion-number').nth(2).fill('20');
    await expect(page.getByTestId('fusion-total')).toHaveText('100%');
    await expect(finalize).toBeEnabled();

    // equal distribution
    await page.getByTestId('fusion-number').first().fill('5');
    await expect(finalize).toBeDisabled();
    await page.getByTestId('fusion-equal').click();
    await expect(page.getByTestId('fusion-total')).toHaveText('100%');
    await expect(page.getByTestId('fusion-mode')).toHaveText('Equal distribution');

    // role change: make Mughal primary
    await page.locator('[data-testid="fusion-row"]').nth(2).getByRole('radio', { name: 'Primary' }).click();
    await expect(page.locator('[data-testid="fusion-row"] .role-tag')).toHaveText(['secondary', 'secondary', 'primary']);

    // custom style
    await page.getByTestId('fusion-custom').fill('Kerala mural painting');
    await page.getByTestId('fusion-custom-add').click();
    await expect(page.getByTestId('fusion-row')).toHaveCount(4);
    await page.getByTestId('fusion-equal').click();

    // finalize -> prompt
    expect(await livePrompt(page)).not.toMatch(/stylistic fusion/);
    await finalize.click();
    await expect(page.getByTestId('fusion-status')).toBeVisible();
    const lp = await livePrompt(page);
    expect(lp).toMatch(/A stylistic fusion of Mughal Miniature at 25% as the dominant style/);
    expect(lp).toMatch(/Kerala mural painting at 25%/);

    // 5 max: add one more, then the rest are disabled
    await card('style.cubism').click();
    await expect(page.getByTestId('fusion-row')).toHaveCount(5);
    await expect(finalize).toBeEnabled();
    await expect(page.getByTestId('fusion-status')).toHaveCount(0); // change re-opened fusion
    await expect(card('style.baroque')).toBeDisabled();
    expect(await livePrompt(page)).not.toMatch(/stylistic fusion/);

    // removing down to 1 blocks finalize
    for (let i = 0; i < 4; i++) await page.getByTestId('fusion-remove').first().click();
    await expect(page.getByTestId('fusion-row')).toHaveCount(1);
    await expect(finalize).toBeDisabled();
  });

  test('artists never appear in the fusion catalogue', async ({ page }) => {
    await fresh(page);
    await tab(page, 'fusion');
    const ids = await page.$$eval('[data-testid="fusion-card"]', (els) => els.map((e) => e.getAttribute('data-option-id')));
    expect(ids.every((id) => id?.startsWith('style.') || id?.startsWith('custom:'))).toBe(true);
  });

  test('Styles tab sends selections to fusion', async ({ page }) => {
    await fresh(page);
    await tab(page, 'styles');
    await page.locator('[data-option-id="style.cubism"]').click();
    await page.locator('[data-option-id="style.fauvism"]').click();
    await page.getByTestId('send-to-fusion').click();
    await expect(page.getByTestId('panel-fusion')).toBeVisible();
    await expect(page.getByTestId('fusion-row')).toHaveCount(2);
    await expect(page.getByTestId('fusion-total')).toHaveText('100%');
  });
});

test.describe('art direction suggestions', () => {
  test('AI suggestions stay pending until approved', async ({ page }) => {
    await fresh(page);
    await page.getByTestId('subject-main').fill('A portrait of a warrior queen on a mountain');
    await tab(page, 'direction');
    await page.getByTestId('suggest-btn').click();
    const items = page.getByTestId('suggestion');
    await expect(items.first()).toBeVisible();
    const n = await items.count();
    expect(n).toBeGreaterThan(1);
    const texts = await page.locator('[data-testid="suggestion"] .sug-text').allTextContents();
    const low = (x: string) => x.toLowerCase();
    let lp = low(await livePrompt(page));
    for (const t of texts) expect(lp).not.toContain(low(t));
    // approve the first, dismiss the second
    await items.first().getByTestId('approve').click();
    await page.getByTestId('suggestion').first().getByTestId('reject').click();
    lp = low(await livePrompt(page));
    expect(lp).toContain(low(texts[0]));
    expect(lp).not.toContain(low(texts[1]));
    await expect(page.getByTestId('approved-suggestion')).toHaveCount(1);
    // remaining ones are still pending and excluded
    for (const t of texts.slice(2)) expect(lp).not.toContain(low(t));
    // custom entry
    await page.getByTestId('ad-custom-lighting').fill('lit by the glow of a single lantern');
    await page.getByTestId('ad-custom-lighting-add').click();
    expect(low(await livePrompt(page))).toContain('lit by the glow of a single lantern');
  });
});

test.describe('shared state, persistence and output', () => {
  test('selections across tabs feed one prompt and survive reload', async ({ page }) => {
    await fresh(page);
    await page.getByTestId('subject-main').fill('A snow leopard on a Himalayan ridge');
    await page.getByTestId('subject-setting').fill('at blue hour');
    await tab(page, 'artists');
    await page.locator('[data-option-id="artist.adams"]').click();
    await tab(page, 'materials');
    await page.locator('[data-option-id="mat.film35"]').click();
    await tab(page, 'direction');
    await page.locator('[data-option-id="persp.low"]').click();
    await tab(page, 'final');
    await page.getByTestId('aspect-9:16').click();
    await page.getByTestId('mood-majestic').click();
    await page.getByTestId('neg-watermark').click();
    const before = await finalPrompt(page);
    for (const s of ['snow leopard', 'at blue hour', 'Ansel Adams', '35mm film', "worm's-eye", 'majestic', '9:16', 'watermark']) expect(before).toContain(s);

    await page.reload();
    await expect(page.getByTestId('panel-final')).toBeVisible(); // tab restored
    expect(await page.getByTestId('final-prompt').inputValue()).toBe(before);
    await tab(page, 'artists');
    await expect(page.locator('[data-option-id="artist.adams"]')).toHaveAttribute('aria-pressed', 'true');
    await tab(page, 'subject');
    await expect(page.getByTestId('subject-main')).toHaveValue('A snow leopard on a Himalayan ridge');
  });

  test('clean prompt output for every engine', async ({ page }) => {
    await fresh(page);
    await page.getByTestId('subject-main').fill('Subject: a koi dragon rising from a lotus pond');
    await page.getByTestId('subject-details').fill('   ');
    await tab(page, 'styles');
    await page.locator('[data-option-id="style.ukiyoe"]').click();
    await page.getByTestId('custom-style').fill('Style: Kerala mural');
    await page.getByTestId('custom-style-add').click();
    await tab(page, 'colours');
    await page.locator('[data-option-id="pal.jewel"]').click();
    await page.getByTestId('add-custom-palette').click();
    await tab(page, 'direction');
    await page.locator('[data-option-id="flow.spiral"]').click();
    await page.locator('[data-option-id="cons.safezone"]').click();
    await tab(page, 'final');
    await page.getByTestId('aspect-9:16').click();
    await page.getByTestId('neg-text').click();
    await page.getByTestId('negative-text').fill('no blurry, , cropped');
    await page.getByTestId('additional').fill('Additional instructions: ripples glow gold --ar 1:1');

    const out: Record<string, string> = {};
    for (const e of ['universal', 'midjourney', 'chatgpt', 'grok', 'flux']) {
      await page.getByTestId('engine').locator(`[data-value="${e}"]`).click();
      out[e] = await page.getByTestId('final-prompt').inputValue();
      assertClean(out[e]);
      expect(out[e]).toContain('koi dragon');
      expect(out[e]).toContain('Kerala mural');
      expect(out[e]).not.toMatch(/Subject|Additional instructions|Style:/);
    }
    expect(out.midjourney).toMatch(/ --ar 9:16 --v 8.2 --no text, blurry, cropped$/);
    expect(out.midjourney.match(/--ar/g)).toHaveLength(1);
    for (const e of ['universal', 'chatgpt', 'grok']) {
      expect(out[e]).not.toMatch(/--/);
      expect(out[e]).toContain('Avoid text, blurry and cropped.');
      expect(out[e]).toContain('9:16');
    }
    expect(out.chatgpt.startsWith('Create an image of a koi dragon')).toBe(true);
    expect(out.grok.startsWith('A tall vertical 9:16 image of a koi dragon')).toBe(true);
    // Flux 2: no negatives at all, rewritten as positives
    expect(out.flux).not.toMatch(/--|Avoid/);
    expect(out.flux).toContain('Rendered with clean surfaces free of lettering, crisp, sharply resolved details and the whole subject comfortably inside the frame.');

    // Midjourney params panel
    await page.getByTestId('engine').locator('[data-value="midjourney"]').click();
    await page.getByTestId('mj-stylize').fill('400');
    await page.getByTestId('mj-raw').check();
    const mj = await page.getByTestId('final-prompt').inputValue();
    expect(mj).toContain('--stylize 400');
    expect(mj).toContain('--raw');
    expect(mj).not.toContain('--style raw');
  });

  test('copy, .txt download, preset export/import and reset', async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await fresh(page);
    await page.getByTestId('subject-main').fill('A paper crane made of starlight');
    await tab(page, 'colours');
    await page.locator('[data-option-id="pal.nordic"]').click();
    const prompt = await finalPrompt(page);
    expect(prompt.length).toBeGreaterThan(20);

    await page.getByTestId('final-copy').click();
    await expect(page.getByTestId('toast')).toHaveText(/copied$/);
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(prompt);

    const [txt] = await Promise.all([page.waitForEvent('download'), page.getByTestId('download-txt').click()]);
    expect(txt.suggestedFilename()).toMatch(/^art-director-prompt-universal-.*\.txt$/);
    expect(readFileSync(await txt.path(), 'utf8').trim()).toBe(prompt);

    const [json] = await Promise.all([page.waitForEvent('download'), page.getByTestId('export-json').click()]);
    const presetPath = await json.path();
    const preset = JSON.parse(readFileSync(presetPath, 'utf8'));
    expect(preset.app).toBe('ART DIRECTOR PRO');
    expect(preset.state.subject.main).toBe('A paper crane made of starlight');

    page.once('dialog', (d) => d.accept());
    await page.getByTestId('reset-btn').click();
    await tab(page, 'final');
    await expect(page.getByTestId('final-empty')).toBeVisible();

    await page.getByTestId('import-file').setInputFiles(presetPath);
    await expect(page.getByTestId('final-prompt')).toHaveValue(prompt);
  });
});
