import { test, expect } from '@playwright/test';
import { finalPrompt } from './util';

const V83 = {
  version: 1,
  subject: { main: 'A koi dragon rising from a lotus pond', details: '', setting: '' },
  artDirection: {}, adCustom: {}, artists: [], customArtists: [], styles: ['style.ukiyoe'], customStyles: [],
  materials: [], customMaterials: [], colours: [], customColours: [],
  fusion: { items: [], finalized: false, mode: 'equal' }, suggestions: [],
  prompt: { engine: 'midjourney', aspect: '4:5', moods: [], customMood: '', negatives: [], negativeText: '', additional: '', mj: { version: '7', stylize: 250, chaos: 0, weird: 0, raw: true } },
  ui: { tab: 'final' },
};

test.describe('v9.2: inherited Midjourney V7 is migrated', () => {
  for (const [name, saved] of [['v8.3 state', V83], ['v9.1 state', { ...V83, version: 2 }]] as const) {
    test(`${name} with V7 shows --v 8.2 in the final prompt`, async ({ page }) => {
      await page.goto('/');
      await page.evaluate((s) => { localStorage.clear(); localStorage.setItem('artDirectorPro.state.v1', JSON.stringify(s)); }, saved);
      await page.reload();
      const p = await finalPrompt(page);
      expect(p).toContain('--v 8.2');
      expect(p).not.toMatch(/--v 7\b/);
      expect(JSON.parse((await page.evaluate(() => localStorage.getItem('artDirectorPro.state.v1'))) || '{}').prompt.mj.version).toBe('8.2');
    });
  }
});
