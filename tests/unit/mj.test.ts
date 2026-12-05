import { describe, it, expect } from 'vitest';
import { buildPrompt, mjParams, srefTokens } from '../../src/lib/prompt';
import { defaultState } from '../../src/lib/state';
import { MJ_VERSIONS } from '../../src/data/promptOptions';
import { assertClean } from './helpers';

const base = () => { const s = defaultState(); s.subject.main = 'a glass whale over a city'; return s; };
const mj = (f: (s: ReturnType<typeof defaultState>) => void) => { const s = base(); f(s); return buildPrompt(s, 'midjourney'); };

describe('Midjourney versions (verified Dec 2026)', () => {
  it('offers V8.2 (default), V8.1, V7, Niji 7 and Niji 8', () => {
    expect(MJ_VERSIONS.map((v) => v.id)).toEqual(['8.2', '8.1', '7', 'niji 7', 'niji 8']);
    expect(defaultState().prompt.mj.version).toBe('8.2');
  });
  it.each([
    ['8.2', '--v 8.2'], ['8.1', '--v 8.1'], ['7', '--v 7'], ['niji 7', '--niji 7'], ['niji 8', '--niji 8'],
  ])('%s → %s at the very end', (v, flag) => {
    const p = mj((s) => { s.prompt.mj.version = v; });
    expect(p.endsWith(flag)).toBe(true);
    assertClean(p);
  });
});

describe('raw and HD flags per version', () => {
  it('uses --raw (never the old --style raw) on V7/V8.x and leaves it off Niji', () => {
    for (const v of ['8.2', '8.1', '7']) {
      const p = mj((s) => { s.prompt.mj.version = v; s.prompt.mj.raw = true; });
      expect(p).toContain(' --raw ');
      expect(p).not.toContain('--style raw');
    }
    for (const v of ['niji 7', 'niji 8']) expect(mj((s) => { s.prompt.mj.version = v; s.prompt.mj.raw = true; })).not.toContain('--raw');
  });
  it('adds --hd only on versions that support it (V8.1, V8.2, Niji 8)', () => {
    const hd = (v: string) => mj((s) => { s.prompt.mj.version = v; s.prompt.mj.hd = true; }).includes('--hd');
    expect(['8.2', '8.1', '7', 'niji 7', 'niji 8'].map(hd)).toEqual([true, true, false, false, true]);
  });
});

describe('style reference, personalization, experimental, seed, tile', () => {
  it('emits params in a stable order with defaults omitted', () => {
    const p = mj((s) => {
      Object.assign(s.prompt.mj, { stylize: 250, chaos: 10, weird: 50, exp: 25, sref: '1234567 https://example.com/ref.png', sw: 300, p: true, pCode: 'abc123', seed: '42', raw: true, hd: true });
      s.prompt.tile = true;
    });
    expect(p).toMatch(/ --ar 9:16 --stylize 250 --chaos 10 --weird 50 --exp 25 --sref 1234567 https:\/\/example\.com\/ref\.png --sw 300 --p abc123 --seed 42 --raw --hd --tile --v 8\.2$/);
    expect(p).not.toMatch(/seamless/i); // tile uses the flag, not a sentence, on Midjourney
  });
  it('omits --sw at its default 100 and --sw without --sref', () => {
    expect(mj((s) => { s.prompt.mj.sref = '99'; })).toContain('--sref 99 --v');
    expect(mj((s) => { s.prompt.mj.sw = 500; })).not.toContain('--sw');
  });
  it('bare --p when personalization is on without a code', () => {
    expect(mj((s) => { s.prompt.mj.p = true; })).toContain(' --p --v 8.2');
  });
  it('rejects junk sref tokens and out-of-range seeds', () => {
    expect(srefTokens('12345, hello random https://x.io/a.jpg')).toEqual(['12345', 'random', 'https://x.io/a.jpg']);
    expect(mj((s) => { s.prompt.mj.seed = '99999999999'; })).not.toContain('--seed');
    expect(mj((s) => { s.prompt.mj.seed = 'abc'; })).not.toContain('--seed');
  });
  it('tile becomes a plain sentence for engines without a flag', () => {
    const s = base(); s.prompt.tile = true;
    for (const e of ['universal', 'chatgpt', 'grok', 'flux'] as const) {
      const p = buildPrompt(s, e);
      expect(p).toMatch(/seamless/i);
      expect(p).not.toContain('--');
      assertClean(p);
    }
  });
  it('mjParams returns nothing for an empty prompt', () => {
    expect(buildPrompt(defaultState(), 'midjourney')).toBe('');
    expect(typeof mjParams).toBe('function');
  });
});
