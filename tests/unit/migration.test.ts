import { describe, it, expect } from 'vitest';
import { loadState, saveState, STORAGE_KEY, STATE_VERSION, mergeState } from '../../src/lib/state';
import { loadLibrary, LIBRARY_KEY, LIBRARY_VERSION, restore, applySeries } from '../../src/lib/library';
import { buildPrompt, buildAll } from '../../src/lib/prompt';
import { defaultState } from '../../src/lib/state';

class Mem { m = new Map<string, string>(); getItem(k: string) { return this.m.get(k) ?? null; } setItem(k: string, v: string) { this.m.set(k, v); } removeItem(k: string) { this.m.delete(k); } clear() { this.m.clear(); } key() { return null; } get length() { return this.m.size; } }

// What v8.3 (state version 1) actually wrote to localStorage: V7 default, old MJ shape, 4:5 aspect.
const V83_STATE = {
  version: 1,
  subject: { main: 'A koi dragon rising from a lotus pond', details: '', setting: '' },
  artDirection: {}, adCustom: {}, artists: [], customArtists: [], styles: ['style.ukiyoe'], customStyles: [],
  materials: [], customMaterials: [], colours: [], customColours: [],
  fusion: { items: [], finalized: false, mode: 'equal' }, suggestions: [],
  prompt: { engine: 'midjourney', aspect: '4:5', moods: [], customMood: '', negatives: [], negativeText: '', additional: '', mj: { version: '7', stylize: 250, chaos: 0, weird: 0, raw: true } },
  ui: { tab: 'final' },
};
// v9.0/9.1 saved the same V7 with state version 2.
const V91_STATE = { ...V83_STATE, version: 2 };

describe('v9.2 migration: inherited Midjourney V7 → V8.2', () => {
  it.each([['v8.3 (state v1)', V83_STATE], ['v9.0/9.1 (state v2)', V91_STATE]])('%s saved state loads as V8.2 and the final prompt ends --v 8.2', (_, saved) => {
    const st = new Mem() as unknown as Storage;
    st.setItem(STORAGE_KEY, JSON.stringify(saved));
    const s = loadState(st);
    expect(s.version).toBe(STATE_VERSION);
    expect(s.prompt.mj.version).toBe('8.2');
    expect(s.prompt.mj.stylize).toBe(250); // other choices kept
    expect(s.prompt.aspect).toBe('4:5');
    const mj = buildPrompt(s, 'midjourney');
    expect(mj).toMatch(/--v 8\.2$/);
    expect(mj).not.toMatch(/--v 7\b/);
    for (const out of Object.values(buildAll(s))) expect(out).not.toMatch(/--v 7\b/);
  });

  it('an explicit V7 choice made after the update survives reloads', () => {
    const st = new Mem() as unknown as Storage;
    const s = defaultState(); s.subject.main = 'x'; s.prompt.mj.version = '7';
    saveState(s, st);
    expect(loadState(st).prompt.mj.version).toBe('7');
    expect(loadState(st).prompt.mj.version).toBe('7');
  });

  it('library items from v9.0/9.1 (history, projects, series, planner) are migrated, prompts rewritten', () => {
    const st = new Mem() as unknown as Storage;
    const { ui: _u, ...snap } = V91_STATE;
    st.setItem(LIBRARY_KEY, JSON.stringify({
      history: [{ id: 'h1', at: 1, engine: 'midjourney', prompt: 'A koi dragon rising from a lotus pond. --ar 4:5 --v 7', title: 'Koi', favourite: true, state: snap }],
      projects: [{ id: 'p1', name: 'Koi', createdAt: 1, updatedAt: 1, state: snap }],
      series: [{ id: 's1', name: 'Ink', createdAt: 1, lock: { styles: [], customStyles: [], artists: [], customArtists: [], materials: [], customMaterials: [], colours: [], customColours: [], fusion: { items: [], finalized: false, mode: 'equal' }, motifs: [], negatives: [], negativeText: '', sref: '', sw: 100, seed: '', version: '7', aspect: '4:5' } }],
      planner: [{ id: 'q1', date: '2026-12-06', account: 'instagram', note: '', prompt: 'koi --ar 4:5 --v 7', done: false }],
      recent: {},
    }));
    const lib = loadLibrary(st);
    expect(lib.version).toBe(LIBRARY_VERSION);
    expect(lib.history[0].state.prompt.mj.version).toBe('8.2');
    expect(lib.history[0].prompt).toMatch(/--v 8\.2$/);
    expect(lib.history[0].favourite).toBe(true);
    expect(lib.projects[0].state.prompt.mj.version).toBe('8.2');
    expect(restore(lib.projects[0].state).prompt.mj.version).toBe('8.2');
    expect(lib.series[0].lock.version).toBe('8.2');
    const d = defaultState(); applySeries(d, lib.series[0]);
    expect(d.prompt.mj.version).toBe('8.2');
    expect(lib.planner[0].prompt).toBe('koi --ar 4:5 --v 8.2');
  });

  it('presets imported from an old JSON export are migrated too', () => {
    expect(mergeState({ version: 1, prompt: { mj: { version: '7' } } }).prompt.mj.version).toBe('8.2');
  });
});
