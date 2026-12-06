import { test, expect, type Page } from '@playwright/test';
import { fresh, tab, finalPrompt } from './util';

const state = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('artDirectorPro.state.v1') || '{}'));
const history = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('artDirectorPro.library.v1') || '{"history":[]}').history as { prompt: string }[]);
const toastText = (page: Page) => page.getByTestId('toast-text').textContent();
async function subject(page: Page, text: string) {
  await tab(page, 'subject');
  await page.getByTestId('subject-main').fill(text);
}

test.describe('v9.5: Suggest on every tab', () => {
  test.beforeEach(async ({ page }) => { await fresh(page); await subject(page, 'A wave at dusk'); });

  test('Art Direction: Suggest adds pending ideas, nothing reaches the prompt until approved', async ({ page }) => {
    await tab(page, 'direction');
    const before = await page.getByTestId('live-prompt').textContent();
    await page.getByTestId('suggest-btn').click();
    await expect(page.getByTestId('suggestion').first()).toBeVisible();
    expect(await page.getByTestId('suggestion').count()).toBeGreaterThan(3);
    expect((await toastText(page)) || '').toContain('A wave at dusk');
    expect(await page.getByTestId('live-prompt').textContent()).toBe(before);
    await page.getByTestId('approve-all').click();
    await expect(page.getByTestId('suggestion')).toHaveCount(0);
    const s = await state(page);
    expect(Object.keys(s.artDirection).length).toBeGreaterThan(1);
  });

  for (const [id, key, label] of [['artists', 'artists', 'artist.'], ['styles', 'styles', 'style.'], ['materials', 'materials', 'mat.'], ['colours', 'colours', 'pal.']] as const) {
    test(`${id}: Suggest picks one fitting option, explains why, Try another swaps it`, async ({ page }) => {
      await tab(page, id);
      await page.getByTestId(`suggest-${id}`).click();
      await expect(page.getByTestId('toast')).toHaveClass(/show/);
      expect((await toastText(page)) || '').toContain('A wave at dusk');
      const first = (await state(page))[key];
      expect(first).toHaveLength(1);
      expect(first[0].startsWith(label)).toBe(true);
      await expect(page.getByTestId(`suggest-${id}-again`)).toBeEnabled();
      await page.getByTestId(`suggest-${id}-again`).click();
      const second = (await state(page))[key];
      expect(second).toHaveLength(1);
      expect(second[0]).not.toBe(first[0]);
    });
  }

  test('a manual pick is never replaced', async ({ page }) => {
    await tab(page, 'styles');
    await page.getByTestId('card').first().click();
    const mine = (await state(page)).styles;
    expect(mine).toHaveLength(1);
    await page.getByTestId('suggest-styles').click();
    expect((await state(page)).styles).toEqual(mine);
    await expect(page.getByTestId('toast')).toHaveClass(/show/);
  });

  test('Fusion: Suggest builds 3 styles at 100% with roles, and finalizes', async ({ page }) => {
    await tab(page, 'fusion');
    await page.getByTestId('suggest-fusion').click();
    await expect(page.getByTestId('fusion-row')).toHaveCount(3);
    await expect(page.getByTestId('fusion-total')).toHaveText('100%');
    const ids = await page.getByTestId('fusion-row').evaluateAll((els) => els.map((e) => e.getAttribute('data-id') || ''));
    expect(ids.every((i) => i.startsWith('style.'))).toBe(true);
    expect((await state(page)).fusion.finalized).toBe(true);
  });

  test('Motion and Captions: Suggest fills the empty slots', async ({ page }) => {
    await tab(page, 'motion');
    await page.getByTestId('suggest-motion').click();
    const m = (await state(page)).motion;
    expect(m.moves.length).toBeGreaterThan(0);
    expect(m.ending).toBeTruthy();
    await expect(page.getByTestId('motion-prompt')).not.toBeEmpty();
    await tab(page, 'social');
    await page.getByTestId('suggest-captions').click();
    const tags = (await state(page)).social.hashtags as string[];
    expect(tags.length).toBeGreaterThan(0);
    expect(tags.length).toBeLessThanOrEqual(5);
  });

  test('Suggest all (Subject tab) fills every tab; Try another changes the set; Undo restores', async ({ page }) => {
    await page.getByTestId('suggest-all').click();
    let s = await state(page);
    expect(s.styles.length && s.artists.length && s.materials.length && s.colours.length).toBeTruthy();
    expect(s.fusion.items).toHaveLength(3);
    expect(s.fusion.finalized).toBe(false);
    expect(s.suggestions.some((x: { apply?: { kind: string } }) => x.apply?.kind === 'ad')).toBe(true);
    const setA = JSON.stringify([s.styles, s.artists, s.materials, s.colours]);
    await page.getByTestId('suggest-all-again').click();
    s = await state(page);
    expect(JSON.stringify([s.styles, s.artists, s.materials, s.colours])).not.toBe(setA);
    await page.getByTestId('toast-action').click();
    expect((await toastText(page)) || '').toContain('Undone');
    s = await state(page);
    expect(JSON.stringify([s.styles, s.artists, s.materials, s.colours])).toBe(setA);
  });

  test('Undo after a tab Suggest removes the pick', async ({ page }) => {
    await tab(page, 'styles');
    await page.getByTestId('suggest-styles').click();
    expect((await state(page)).styles).toHaveLength(1);
    await page.getByTestId('toast-action').click();
    expect((await state(page)).styles).toHaveLength(0);
  });

  test('Suggest all is also on the Final tab', async ({ page }) => {
    await tab(page, 'final');
    await page.getByTestId('final-suggest-all').click();
    expect((await state(page)).styles.length).toBeGreaterThan(0);
    expect(await finalPrompt(page)).toContain('A wave at dusk');
  });
});

test.describe('v9.5: empty subject', () => {
  test('Suggest uses popular defaults and asks for a subject', async ({ page }) => {
    await fresh(page);
    await tab(page, 'styles');
    await page.getByTestId('suggest-styles').click();
    expect((await state(page)).styles).toHaveLength(1);
    expect(((await toastText(page)) || '').toLowerCase()).toContain('add a subject');
  });
  test('quick-start chips show only while the subject is empty', async ({ page }) => {
    await fresh(page);
    await expect(page.getByTestId('quickstart')).toBeVisible();
    await subject(page, 'x');
    await expect(page.getByTestId('quickstart')).toHaveCount(0);
  });
});

test.describe('v9.5: New session', () => {
  test('button is on every tab; saves the prompt to History, clears picks, keeps the engine, Undo restores', async ({ page }) => {
    await fresh(page);
    await subject(page, 'A wave at dusk');
    await page.getByTestId('suggest-all').click();
    await tab(page, 'final');
    await page.getByTestId('engine').locator('[data-value="midjourney"]').click();
    const engine = (await state(page)).prompt.engine;
    const before = await finalPrompt(page);
    expect(before.length).toBeGreaterThan(50);
    for (const id of ['styles', 'motion', 'library']) { await tab(page, id); await expect(page.getByTestId('new-session')).toBeVisible(); }
    await page.getByTestId('new-session').click();
    await expect(page.getByTestId('panel-subject')).toBeVisible();
    await expect(page.getByTestId('subject-main')).toHaveValue('');
    const s = await state(page);
    expect(s.styles).toEqual([]);
    expect(s.artists).toEqual([]);
    expect(s.prompt.engine).toBe(engine);
    expect(((await toastText(page)) || '')).toContain('History');
    expect((await history(page))[0].prompt).toBe(before);
    await page.getByTestId('toast-action').click();
    await tab(page, 'subject');
    await expect(page.getByTestId('subject-main')).toHaveValue('A wave at dusk');
    expect((await state(page)).styles.length).toBeGreaterThan(0);
  });
  test('with nothing to save it just starts fresh without adding History', async ({ page }) => {
    await fresh(page);
    await page.getByTestId('new-session').click();
    expect(await history(page)).toHaveLength(0);
  });
});

test.describe('v9.5: ⚡ Auto prompt', () => {
  test('sits beside the subject input and builds a prompt, jumps to Final with Copy ready', async ({ page }) => {
    await fresh(page);
    await subject(page, 'A lone fisherman at dawn on a misty lake');
    const box = await page.getByTestId('subject-main').boundingBox();
    const btn = await page.getByTestId('auto-prompt').boundingBox();
    expect(btn!.x).toBeGreaterThan(box!.x + box!.width - 4);
    expect(Math.abs(btn!.y - box!.y)).toBeLessThan(12);
    await page.getByTestId('auto-prompt').click();
    await expect(page.getByTestId('panel-final')).toBeVisible();
    await expect(page.getByTestId('auto-bar')).toBeVisible();
    await expect(page.getByTestId('auto-copy')).toBeEnabled();
    const p = await page.getByTestId('final-prompt').inputValue();
    expect(p).toContain('fisherman');
    expect(p).toMatch(/style/i);
    const s = await state(page);
    expect(s.suggestions.filter((x: { status: string; apply?: unknown }) => x.status === 'pending' && x.apply)).toHaveLength(0);
    expect(Object.keys(s.artDirection).length).toBeGreaterThan(1);
  });

  test('each tap is a new coherent variation and each result is saved to History', async ({ page }) => {
    await fresh(page);
    await subject(page, 'A lone fisherman at dawn on a misty lake');
    await page.getByTestId('auto-prompt').click();
    const seen = [await page.getByTestId('final-prompt').inputValue()];
    for (let i = 0; i < 2; i++) {
      await page.getByTestId('auto-again').click();
      seen.push(await page.getByTestId('final-prompt').inputValue());
    }
    expect(new Set(seen).size).toBe(3);
    // Same behaviour from the Subject tab button
    await tab(page, 'subject');
    await page.getByTestId('auto-prompt').click();
    seen.push(await page.getByTestId('final-prompt').inputValue());
    expect(new Set(seen).size).toBe(4);
    const h = (await history(page)).map((x) => x.prompt);
    for (const p of seen) expect(h).toContain(p);
  });

  test('empty subject shows a gentle hint; Surprise me fills a subject and builds a prompt', async ({ page }) => {
    await fresh(page);
    await page.getByTestId('auto-prompt').click();
    await expect(page.getByTestId('auto-hint')).toBeVisible();
    await expect(page.getByTestId('panel-subject')).toBeVisible();
    await page.getByTestId('auto-surprise').click();
    await expect(page.getByTestId('panel-final')).toBeVisible();
    expect(((await state(page)).subject.main as string).length).toBeGreaterThan(3);
    expect((await page.getByTestId('final-prompt').inputValue()).length).toBeGreaterThan(100);
  });

  test('works for every engine and never leaks labels', async ({ page }) => {
    await fresh(page);
    await subject(page, 'A tiger in the jungle at night');
    for (const e of ['midjourney', 'chatgpt', 'flux', 'grok', 'universal']) {
      await tab(page, 'final');
      await page.getByTestId('engine').locator(`[data-value="${e}"]`).click();
      await tab(page, 'subject');
      await page.getByTestId('auto-prompt').click();
      const p = await page.getByTestId('final-prompt').inputValue();
      expect(p).toContain('tiger');
      expect(p).not.toMatch(/^(Subject|Style|Artists?|Lighting|Mood|Palette)\s*:/m);
    }
  });
});
