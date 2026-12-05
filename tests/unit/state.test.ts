import { describe, it, expect } from 'vitest';
import { defaultState, loadState, saveState, mergeState, toPreset, fromPreset, STORAGE_KEY } from '../../src/lib/state';
import { buildPrompt } from '../../src/lib/prompt';
import { sampleState } from './helpers';
import { generateSuggestions } from '../../src/lib/suggest';

class MemStorage {
  m = new Map<string, string>();
  getItem(k: string) { return this.m.get(k) ?? null; }
  setItem(k: string, v: string) { this.m.set(k, v); }
  removeItem(k: string) { this.m.delete(k); }
  clear() { this.m.clear(); }
  key() { return null; }
  get length() { return this.m.size; }
}

describe('persistence', () => {
  it('round-trips the full studio through storage', () => {
    const st = new MemStorage() as unknown as Storage;
    const s = sampleState();
    saveState(s, st);
    const back = loadState(st);
    expect(back).toEqual(s);
    expect(buildPrompt(back)).toBe(buildPrompt(s));
  });
  it('survives corrupt or partial saved data', () => {
    const st = new MemStorage() as unknown as Storage;
    st.setItem(STORAGE_KEY, '{not json');
    expect(loadState(st)).toEqual(defaultState());
    const partial = mergeState({ subject: { main: 'x' }, prompt: { engine: 'grok', mj: { stylize: 300 } }, bogus: 1 });
    expect(partial.subject.main).toBe('x');
    expect(partial.subject.details).toBe('');
    expect(partial.prompt.engine).toBe('grok');
    expect(partial.prompt.mj.stylize).toBe(300);
    expect(partial.prompt.mj.version).toBe('8.2');
    expect(partial.prompt.aspect).toBe('9:16');
    expect(partial.motion.engine).toBe('mj');
    expect((partial as unknown as Record<string, unknown>).bogus).toBeUndefined();
  });
  it('migrates v1 saves: retired Midjourney versions move to V8.2, old fields kept', () => {
    const v1 = { version: 1, subject: { main: 'old' }, prompt: { aspect: '4:5', mj: { version: 'niji 6', stylize: 250, raw: true } } };
    const m = mergeState(v1);
    expect(m.version).toBe(3);
    expect(m.prompt.mj.version).toBe('8.2');
    expect(m.prompt.mj.stylize).toBe(250);
    expect(m.prompt.aspect).toBe('4:5');
    expect(m.motifs).toEqual([]);
    expect(mergeState({ prompt: { mj: { version: '7' } } }).prompt.mj.version).toBe('8.2'); // unversioned → inherited default
    expect(mergeState({ version: 3, prompt: { mj: { version: '7' } } }).prompt.mj.version).toBe('7'); // explicit pick after v9.2
  });
  it('exports and imports presets', () => {
    const s = sampleState();
    const json = JSON.parse(JSON.stringify(toPreset(s)));
    expect(json.app).toBe('ART DIRECTOR PRO');
    const back = fromPreset(json)!;
    expect(buildPrompt(back)).toBe(buildPrompt(s));
    expect(fromPreset({ hello: 1 })).toBeNull();
  });
});

describe('local AI suggestions', () => {
  it('derives pending suggestions from the subject and styles, never auto-approved', () => {
    const s = defaultState();
    s.subject.main = 'A portrait of a queen in a neon city street';
    s.styles = ['style.baroque'];
    const sug = generateSuggestions(s);
    expect(sug.length).toBeGreaterThan(0);
    expect(sug.every((x) => x.status === 'pending')).toBe(true);
    const texts = sug.map((x) => x.text).join(' | ');
    expect(texts).toMatch(/Rembrandt|face|street|city|tenebrist/);
  });
  it('does not repeat existing suggestions', () => {
    const s = defaultState();
    s.subject.main = 'a mountain landscape';
    const first = generateSuggestions(s);
    s.suggestions = first;
    const second = generateSuggestions(s);
    const firstTexts = new Set(first.map((x) => x.text));
    expect(second.some((x) => firstTexts.has(x.text))).toBe(false);
  });
});
