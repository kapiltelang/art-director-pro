import { describe, it, expect } from 'vitest';
import { addHistory, applySeries, duplicateProject, emptyLibrary, HISTORY_MAX, loadLibrary, makeSeries, pushRecent, saveLibrary, saveProject, toggleFavourite, LIBRARY_KEY } from '../../src/lib/library';
import { defaultState, loadState, saveState, STORAGE_KEY } from '../../src/lib/state';
import { loadSettings, saveSettings, defaultSettings, SETTINGS_KEY } from '../../src/lib/settings';
import { buildPrompt } from '../../src/lib/prompt';

class MemStorage { m = new Map<string, string>(); getItem(k: string) { return this.m.get(k) ?? null; } setItem(k: string, v: string) { this.m.set(k, String(v)); } removeItem(k: string) { this.m.delete(k); } clear() { this.m.clear(); } key() { return null; } get length() { return this.m.size; } }
const mk = (main: string) => { const s = defaultState(); s.subject.main = main; return s; };

describe('history', () => {
  it('adds entries newest-first and skips an exact repeat', () => {
    let lib = emptyLibrary();
    const a = mk('a fox');
    lib = addHistory(lib, a, buildPrompt(a, 'universal'), 1);
    lib = addHistory(lib, a, buildPrompt(a, 'universal'), 2);
    expect(lib.history).toHaveLength(1);
    const b = mk('a heron');
    lib = addHistory(lib, b, buildPrompt(b, 'universal'), 3);
    expect(lib.history.map((h) => h.title)).toEqual(['A heron', 'A fox']);
    expect(addHistory(lib, b, '   ').history).toHaveLength(2);
  });
  it(`caps at ${HISTORY_MAX} but never evicts favourites`, () => {
    let lib = emptyLibrary();
    lib = addHistory(lib, mk('first'), 'first prompt', 0);
    lib = toggleFavourite(lib, lib.history[0].id);
    for (let i = 0; i < HISTORY_MAX + 10; i++) lib = addHistory(lib, mk(`n${i}`), `prompt ${i}`, i + 1);
    expect(lib.history).toHaveLength(HISTORY_MAX);
    expect(lib.history.some((h) => h.prompt === 'first prompt' && h.favourite)).toBe(true);
  });
  it('history, favourites, projects and settings survive a reload (localStorage round-trip)', () => {
    const st = new MemStorage() as unknown as Storage;
    let lib = addHistory(emptyLibrary(), mk('a lantern'), 'A lantern.', 5);
    lib = toggleFavourite(lib, lib.history[0].id);
    lib = saveProject(lib, 'Lantern series', mk('a lantern'), 6);
    lib = pushRecent(lib, 'styles', 'style.ukiyoe');
    saveLibrary(lib, st);
    expect(st.getItem(LIBRARY_KEY)).toBeTruthy();
    const back = loadLibrary(st);
    expect(back.history[0].favourite).toBe(true);
    expect(back.history[0].state.subject.main).toBe('a lantern');
    expect(back.projects[0].name).toBe('Lantern series');
    expect(back.recent.styles).toEqual(['style.ukiyoe']);
    st.setItem(LIBRARY_KEY, '{broken');
    expect(loadLibrary(st)).toEqual(emptyLibrary());
    saveSettings({ ...defaultSettings(), lang: 'hi', largeText: true, igHandle: '@artxoninsta' }, st);
    expect(st.getItem(SETTINGS_KEY)).toBeTruthy();
    expect(loadSettings(st)).toMatchObject({ lang: 'hi', largeText: true, igHandle: '@artxoninsta' });
    const s = mk('kept'); saveState(s, st);
    expect(st.getItem(STORAGE_KEY)).toBeTruthy();
    expect(loadState(st).subject.main).toBe('kept');
  });
});

describe('projects and series', () => {
  it('saveProject upserts by name; duplicate gets a unique name', () => {
    let lib = saveProject(emptyLibrary(), 'Koi', mk('koi'), 1);
    lib = saveProject(lib, 'koi', mk('koi v2'), 2);
    expect(lib.projects).toHaveLength(1);
    expect(lib.projects[0].state.subject.main).toBe('koi v2');
    lib = duplicateProject(lib, lib.projects[0].id, 3);
    lib = duplicateProject(lib, lib.projects[1].id, 4);
    expect(lib.projects.map((p) => p.name).sort()).toEqual(['Koi', 'Koi copy', 'Koi copy 2']);
  });
  it('a series bible locks the look and keeps the new subject', () => {
    const s = mk('a heron');
    s.styles = ['style.sumie']; s.colours = ['pal.wabisabi']; s.prompt.mj.sref = '777'; s.prompt.aspect = '4:5';
    const bible = makeSeries('Ink birds', s, 1);
    const next = mk('a crane');
    applySeries(next, bible);
    expect(next.subject.main).toBe('a crane');
    expect(next.styles).toEqual(['style.sumie']);
    expect(next.prompt.mj.sref).toBe('777');
    expect(next.prompt.aspect).toBe('4:5');
    expect(next.seriesId).toBe(bible.id);
  });
});
