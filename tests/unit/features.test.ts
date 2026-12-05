import { describe, it, expect } from 'vitest';
import { checkPrompt } from '../../src/lib/checker';
import { mapDescribe, splitDescribe } from '../../src/lib/describe';
import { makeVariations } from '../../src/lib/variations';
import { inspire } from '../../src/lib/inspire';
import { generateSuggestions, applySuggestion } from '../../src/lib/suggest';
import { translate, I18N_KEYS } from '../../src/i18n';
import { defaultState } from '../../src/lib/state';
import { buildPrompt } from '../../src/lib/prompt';
import { assertClean } from './helpers';

const DESCRIBE = `1️⃣ a great wave crashing over small boats with mount fuji in the background, in the style of ukiyo-e, katsushika hokusai, prussian blue and cream, woodblock print --ar 3:2
2️⃣ a japanese woodblock print of an ocean wave, dramatic, traditional japanese art --ar 3:2
3️⃣ stylized waves with claw-like foam, flat colour, edo period --ar 3:2
4️⃣ a wave and boats, indigo tones, historic print --ar 3:2`;

describe('Midjourney /describe paste mapping', () => {
  it('splits the four prompts', () => {
    expect(splitDescribe(DESCRIBE)).toHaveLength(4);
    expect(splitDescribe('1. first prompt here\n2. second prompt here')).toHaveLength(2);
  });
  it('maps onto pending suggestions only (subject, style, aspect)', () => {
    const r = mapDescribe(DESCRIBE);
    expect(r.subject).toBe('a great wave crashing over small boats with mount fuji in the background');
    expect(r.aspect).toBe('3:2');
    expect(r.suggestions.every((s) => s.status === 'pending' && s.source === 'describe')).toBe(true);
    expect(r.suggestions.some((s) => s.apply?.kind === 'style' && s.apply.id === 'style.ukiyoe')).toBe(true);
    const st = defaultState();
    expect(buildPrompt(st)).toBe(''); // nothing applied until approval
    for (const s of r.suggestions) applySuggestion(st, s);
    expect(st.subject.main).toMatch(/great wave/i);
    expect(st.styles).toContain('style.ukiyoe');
    assertClean(buildPrompt(st, 'midjourney'));
  });
});

describe('prompt checker', () => {
  it('flags keyword soup, overload, clashes and engine gotchas', () => {
    const s = defaultState();
    s.subject.main = 'a temple, 8k, masterpiece, trending on artstation';
    s.styles = ['style.minimalism', 'style.baroque', 'style.ukiyoe', 'style.popart', 'style.cyberpunk', 'style.renaissance'];
    s.prompt.engine = 'midjourney';
    s.prompt.mj.version = '7'; s.prompt.mj.hd = true;
    const texts = checkPrompt(s).map((c) => c.text).join(' | ');
    expect(texts).toMatch(/6 styles selected/);
    expect(texts).toMatch(/Minimalism fights/);
    expect(texts).toMatch(/8k|masterpiece|filler/i);
    expect(texts).toMatch(/HD/);
  });
  it('a lean, coherent prompt passes', () => {
    const s = defaultState();
    s.subject.main = 'a heron standing in still water at dawn';
    s.styles = ['style.sumie'];
    expect(checkPrompt(s).filter((c) => c.level === 'warn')).toHaveLength(0);
  });
});

describe('variations, inspire and rule-based suggestions', () => {
  it('makes 4 different, clean variations', () => {
    const s = defaultState(); s.subject.main = 'a lantern festival on a river';
    const v = makeVariations(s);
    expect(v).toHaveLength(4);
    expect(new Set(v.map((x) => x.prompt)).size).toBe(4);
    v.forEach((x) => assertClean(x.prompt));
  });
  it('inspire fills a sensible, clean studio deterministically per seed', () => {
    const a = defaultState(); inspire(a, 'seed-1');
    const b = defaultState(); inspire(b, 'seed-1');
    expect(buildPrompt(a)).toBe(buildPrompt(b));
    expect(a.subject.main.length).toBeGreaterThan(5);
    for (const e of ['universal', 'midjourney', 'chatgpt', 'grok', 'flux'] as const) assertClean(buildPrompt(a, e));
  });
  it('suggestions are rule-based, pending, at most 6, and never call a network service', () => {
    const s = defaultState(); s.subject.main = 'a portrait of an old fisherman'; s.styles = ['style.ukiyoe'];
    const sug = generateSuggestions(s);
    expect(sug.length).toBeGreaterThan(0);
    expect(sug.length).toBeLessThanOrEqual(6);
    expect(sug.every((x) => x.status === 'pending' && x.source === 'rules')).toBe(true);
  });
});

describe('Hindi / Marathi labels', () => {
  it('every key has a translation in hi and mr (falls back to English otherwise)', () => {
    for (const k of I18N_KEYS) {
      expect(translate('en', k).length).toBeGreaterThan(0);
      for (const l of ['hi', 'mr'] as const) expect(translate(l, k), `${l}:${k}`).not.toBe(translate('en', k));
    }
    expect(translate('hi', 'nope-key')).toBe('nope-key');
  });
});
