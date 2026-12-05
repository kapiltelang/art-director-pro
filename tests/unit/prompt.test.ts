import { describe, it, expect } from 'vitest';
import { buildPrompt, buildAll } from '../../src/lib/prompt';
import { defaultState } from '../../src/lib/state';
import { sampleState, assertClean } from './helpers';
import { AD_CATEGORIES } from '../../src/data/artDirection';
import { ARTISTS } from '../../src/data/artists';
import { STYLES } from '../../src/data/styles';
import { MATERIALS } from '../../src/data/materials';
import { PALETTES } from '../../src/data/colours';
import { MOTIFS } from '../../src/data/motifs';
import { ALL_PRESETS, applyPreset } from '../../src/data/presets';
import type { Engine } from '../../src/types';

const ENGINES: Engine[] = ['universal', 'midjourney', 'chatgpt', 'grok', 'flux'];

describe('buildPrompt: empty and minimal states', () => {
  it('returns an empty string when nothing is selected (no dangling parameters)', () => {
    for (const e of ENGINES) expect(buildPrompt(defaultState(), e)).toBe('');
  });
  it('subject only produces one clean sentence per engine', () => {
    const s = defaultState();
    s.subject.main = 'a red fox in fresh snow';
    s.prompt.aspect = '4:5';
    const all = buildAll(s);
    expect(all.universal).toBe('A red fox in fresh snow. Framed in a vertical 4:5 portrait format.');
    expect(all.midjourney).toBe('A red fox in fresh snow. --ar 4:5 --v 8.2');
    expect(all.chatgpt).toBe('Create an image of a red fox in fresh snow. Use a vertical 4:5 portrait format.');
    expect(all.grok).toBe('A vertical 4:5 portrait image of a red fox in fresh snow.');
    expect(all.flux).toBe('A red fox in fresh snow. Composed in a vertical 4:5 portrait format.');
    Object.values(all).forEach((p) => assertClean(p));
  });
  it('defaults to a 9:16 reel frame and Midjourney V8.2', () => {
    const s = defaultState();
    s.subject.main = 'a red fox';
    expect(buildPrompt(s, 'midjourney')).toBe('A red fox. --ar 9:16 --v 8.2');
    expect(buildPrompt(s, 'grok')).toBe('A tall vertical 9:16 image of a red fox.');
  });
  it('whitespace-only fields are treated as empty', () => {
    const s = defaultState();
    s.subject.main = '   ';
    s.subject.details = '\n\n';
    s.prompt.additional = '   ';
    s.prompt.negativeText = ' , ,, ';
    for (const e of ENGINES) expect(buildPrompt(s, e)).toBe('');
  });
});

describe('buildPrompt: full sample selection', () => {
  const s = sampleState();
  const all = buildAll(s);
  it.each(ENGINES)('%s output is clean (no labels, headings, empty fields)', (e) => {
    assertClean(all[e]);
  });
  it('ChatGPT structured brief is label-free paragraphs', () => {
    const t = sampleState();
    t.prompt.chatgptBrief = true;
    const b = buildPrompt(t, 'chatgpt');
    const paras = b.split('\n\n');
    expect(paras.length).toBeGreaterThanOrEqual(4);
    paras.forEach((p) => assertClean(p));
    expect(paras[0].startsWith('Create an image of a Kathakali dancer')).toBe(true);
    expect(b).toContain('Avoid text, watermark and extra fingers.');
  });
  it('includes every selection in natural language', () => {
    const u = all.universal;
    expect(u).toContain('Kathakali dancer');
    expect(u).toContain('set in an abandoned temple courtyard at dawn');
    expect(u).toContain('Raja Ravi Varma');
    expect(u).toContain('Gustav Klimt');
    expect(u).toContain('rich, buttery oil paint');
    expect(u).toContain('royal Rajasthani palette');
    expect(u).toContain('rule of thirds');
    expect(u).toContain('golden-hour sunlight');
    expect(u).toContain('Keep the image free of text, lettering and logos.');
    expect(u).toContain('The mood is majestic and dreamy.');
    expect(u).toContain('Marigold petals hang suspended in the air.');
  });
  it('uses finalized fusion with weights and roles instead of individual styles', () => {
    expect(all.universal).toMatch(/A stylistic fusion of Mughal Miniature at 34% as the dominant style, Art Nouveau at 33% as a secondary influence and Baroque at 33% as a subtle accent/);
  });
  it('Midjourney: parameters at the end, --no for negatives, no "Avoid" sentence', () => {
    const mj = all.midjourney;
    expect(mj).toMatch(/ --ar 4:5 --v 8.2 --no text, watermark, extra fingers$/);
    expect(mj).not.toMatch(/Avoid/);
    expect(mj).not.toMatch(/Framed in/);
  });
  it('Flux: positive rewrites instead of negatives and hex values tied to parts of the scene', () => {
    const f = all.flux;
    expect(f).not.toMatch(/--\w|Avoid|\bno\b/);
    expect(f).toContain('Rendered with clean surfaces free of lettering, a clean, unmarked image and anatomically correct hands with five fingers each.');
    expect(f).toMatch(/The background is dominated by #1a237e and #e65100, the main subject is rendered in #ec407a, with accents of #ffb300 and #fff3e0\./);
  });
  it('ChatGPT / Grok / Universal: no -- parameters, negatives as an Avoid sentence, aspect in words', () => {
    for (const e of ['chatgpt', 'grok', 'universal'] as Engine[]) {
      expect(all[e]).not.toMatch(/--\w/);
      expect(all[e]).toContain('Avoid text, watermark and extra fingers.');
      expect(all[e]).toMatch(/4:5/);
    }
    expect(all.chatgpt.startsWith('Create an image of a Kathakali dancer')).toBe(true);
    expect(all.grok.startsWith('A vertical 4:5 portrait image of a Kathakali dancer')).toBe(true);
  });
  it('Midjourney stays compact (names without long descriptors); other engines keep descriptors with unambiguous separators', () => {
    expect(all.midjourney).toContain('Inspired by Raja Ravi Varma and Gustav Klimt.');
    expect(all.midjourney).not.toContain('crimson-and-gold drapery');
    expect(all.universal).toContain('crimson-and-gold drapery');
    expect(all.universal).toMatch(/ornate gilded borders; flowing organic linework/);
    expect(all.midjourney.length).toBeLessThan(all.universal.length);
  });
  it('MJ optional params appear only when changed', () => {
    const t = sampleState();
    t.prompt.mj = { ...t.prompt.mj, version: 'niji 7', stylize: 400, chaos: 15, weird: 0, raw: true };
    const mj = buildPrompt(t, 'midjourney');
    expect(mj).toContain('--stylize 400 --chaos 15 --niji 7');
    expect(mj).not.toContain('--raw'); // raw is not added for niji
    expect(mj).not.toContain('--weird');
    t.prompt.mj = { ...t.prompt.mj, version: '7', stylize: 100, chaos: 0, weird: 250, raw: true };
    expect(buildPrompt(t, 'midjourney')).toContain('--ar 4:5 --weird 250 --raw --v 7');
  });
});

describe('buildPrompt: guards against label and parameter leakage from user text', () => {
  it('strips label prefixes typed by the user', () => {
    const s = defaultState();
    s.subject.main = 'Subject: a glass whale';
    s.subject.setting = 'Setting: above a sleeping city';
    s.prompt.customMood = 'Mood: eerie';
    s.prompt.additional = 'Additional instructions: add faint stars';
    s.customStyles = [{ id: 'x', text: 'Style: Kerala mural' }];
    for (const e of ENGINES) {
      const p = buildPrompt(s, e);
      assertClean(p);
      expect(p).toContain('glass whale');
      expect(p).toContain('Kerala mural');
    }
  });
  it('keeps words that merely start with a label word (e.g. "Fusion-powered")', () => {
    const s = defaultState();
    s.subject.main = 'Fusion-powered robot monk';
    expect(buildPrompt(s, 'universal').startsWith('Fusion-powered robot monk.')).toBe(true);
  });
  it('removes engine parameters typed into free text for every engine', () => {
    const s = defaultState();
    s.subject.main = 'a paper crane';
    s.prompt.additional = 'make it glow --ar 16:9 --v 5';
    expect(buildPrompt(s, 'chatgpt')).not.toMatch(/--/);
    expect(buildPrompt(s, 'midjourney').match(/--ar/g)?.length).toBe(1);
  });
  it('dedupes negatives and strips leading "no"', () => {
    const s = defaultState();
    s.subject.main = 'a teapot';
    s.prompt.negatives = ['text'];
    s.prompt.negativeText = 'no text, blurry,  , Blurry';
    expect(buildPrompt(s, 'universal')).toContain('Avoid text and blurry.');
    expect(buildPrompt(s, 'midjourney')).toContain('--no text, blurry');
  });
});

describe('suggestions only feed the prompt once approved', () => {
  it('pending and rejected suggestions are excluded, approved included', () => {
    const s = defaultState();
    s.subject.main = 'a tiger';
    s.suggestions = [
      { id: '1', category: 'lighting', text: 'with pending moonbeam', reason: '', status: 'pending' },
      { id: '2', category: 'lighting', text: 'with rejected neon', reason: '', status: 'rejected' },
      { id: '3', category: 'focal', text: "with the tiger's eyes as the sharpest point", reason: '', status: 'approved' },
    ];
    const p = buildPrompt(s, 'universal');
    expect(p).not.toContain('pending moonbeam');
    expect(p).not.toContain('rejected neon');
    expect(p).toContain("tiger's eyes");
  });
});

describe('every single option produces a clean prompt on every engine', () => {
  const cases: [string, (s: ReturnType<typeof defaultState>) => void][] = [];
  for (const c of AD_CATEGORIES) for (const o of c.options) cases.push([o.id, (s) => { s.artDirection[c.id] = [o.id]; }]);
  for (const o of ARTISTS) cases.push([o.id, (s) => { s.artists = [o.id]; }]);
  for (const o of STYLES) cases.push([o.id, (s) => { s.styles = [o.id]; }]);
  for (const o of MATERIALS) cases.push([o.id, (s) => { s.materials = [o.id]; }]);
  for (const o of PALETTES) cases.push([o.id, (s) => { s.colours = [o.id]; }]);
  for (const o of MOTIFS) cases.push([o.id, (s) => { s.motifs = [o.id]; }]);
  for (const p of ALL_PRESETS) cases.push([p.id, (s) => { applyPreset(s, p); }]);
  it(`checks ${cases.length} options × ${ENGINES.length} engines`, () => {
    let n = 0;
    for (const [id, apply] of cases) {
      for (const withSubject of [true, false]) {
        const s = defaultState();
        if (withSubject) s.subject.main = 'a lighthouse';
        apply(s);
        for (const e of ENGINES) {
          const p = buildPrompt(s, e);
          expect(p.length, id).toBeGreaterThan(0);
          assertClean(p);
          n++;
        }
      }
    }
    expect(n).toBe(cases.length * 2 * ENGINES.length);
  });
});
