import { describe, expect, it } from 'vitest';
import { THEMES, POPULAR, STYLE_LINKS, ENGINE_FIT } from '../../src/data/affinity';
import { STYLE_INDEX } from '../../src/data/styles';
import { ARTIST_INDEX } from '../../src/data/artists';
import { MATERIAL_INDEX } from '../../src/data/materials';
import { PALETTE_INDEX } from '../../src/data/colours';
import { AD_OPTION_INDEX } from '../../src/data/artDirection';
import { MOODS } from '../../src/data/promptOptions';
import { MOVES, CAMERAS, PACES, ENDINGS } from '../../src/data/motion';
import { analyse, runAutoPrompt, runSuggest, runSuggestAll, ALL_KINDS, type SuggestKind } from '../../src/lib/autoSuggest';
import { applySuggestion } from '../../src/lib/suggest';
import { validateFusion, totalWeight, FUSION_MAX, FUSION_MIN } from '../../src/lib/fusion';
import { buildPrompt } from '../../src/lib/prompt';
import { defaultState, freshSession, mergeState } from '../../src/lib/state';
import { IG_MAX_TAGS, selectedHashtags } from '../../src/lib/captions';
import type { Engine } from '../../src/types';
import { assertClean } from './helpers';

const withSubject = (main: string, details = '') => { const s = defaultState(); s.subject.main = main; s.subject.details = details; return s; };
const SUBJECTS = [
  'A wave at dusk', 'portrait of an old fisherman', 'a snow leopard in the mist', 'Diwali festival lamps at night', 'cyberpunk street in the rain',
  'a serene lotus pond at dawn', 'a dragon over a mountain', 'a knight in a ruined cathedral', 'a tiger in the jungle', 'a spaceship above a neon city',
];
const key = (s: ReturnType<typeof defaultState>) => JSON.stringify({ ...s, suggestions: s.suggestions.map((x) => ({ ...x, id: '' })) });

describe('affinity data integrity', () => {
  const all = [...THEMES, POPULAR];
  it('has 20+ curated themes with unique ids', () => {
    expect(THEMES.length).toBeGreaterThanOrEqual(20);
    expect(new Set(THEMES.map((t) => t.id)).size).toBe(THEMES.length);
  });
  it('every referenced id exists in its catalogue', () => {
    const miss: string[] = [];
    const chk = (ok: boolean, what: string) => { if (!ok) miss.push(what); };
    for (const t of all) {
      t.styles.forEach((id) => chk(!!STYLE_INDEX[`style.${id}`], `${t.id} style ${id}`));
      t.artists.forEach((id) => chk(!!ARTIST_INDEX[`artist.${id}`], `${t.id} artist ${id}`));
      t.materials.forEach((id) => chk(!!MATERIAL_INDEX[`mat.${id}`], `${t.id} material ${id}`));
      t.palettes.forEach((id) => chk(!!PALETTE_INDEX[`pal.${id}`], `${t.id} palette ${id}`));
      for (const f of ['lighting', 'composition', 'perspective', 'texture'] as const) t[f].forEach((id) => chk(AD_OPTION_INDEX[id]?.cat.id === f, `${t.id} ${f} ${id}`));
      t.moods.forEach((m) => chk(MOODS.includes(m), `${t.id} mood ${m}`));
      t.motion.moves.forEach((m) => chk(MOVES.some((x) => x.id === m), `${t.id} move ${m}`));
      t.motion.camera.forEach((m) => chk(CAMERAS.some((x) => x.id === m), `${t.id} camera ${m}`));
      t.motion.pace.forEach((m) => chk(PACES.some((x) => x.id === m), `${t.id} pace ${m}`));
      t.motion.ending.forEach((m) => chk(ENDINGS.some((x) => x.id === m), `${t.id} ending ${m}`));
    }
    for (const [sid, l] of Object.entries(STYLE_LINKS)) {
      chk(!!STYLE_INDEX[`style.${sid}`], `link style ${sid}`);
      l.artists.forEach((id) => chk(!!ARTIST_INDEX[`artist.${id}`], `link ${sid} artist ${id}`));
      l.materials.forEach((id) => chk(!!MATERIAL_INDEX[`mat.${id}`], `link ${sid} material ${id}`));
      l.palettes.forEach((id) => chk(!!PALETTE_INDEX[`pal.${id}`], `link ${sid} palette ${id}`));
      l.lighting.forEach((id) => chk(AD_OPTION_INDEX[id]?.cat.id === 'lighting', `link ${sid} lighting ${id}`));
      l.composition.forEach((id) => chk(AD_OPTION_INDEX[id]?.cat.id === 'composition', `link ${sid} composition ${id}`));
    }
    for (const [eng, f] of Object.entries(ENGINE_FIT)) {
      f.styles.forEach((id) => chk(!!STYLE_INDEX[`style.${id}`], `engine ${eng} style ${id}`));
      f.materials.forEach((id) => chk(!!MATERIAL_INDEX[`mat.${id}`], `engine ${eng} material ${id}`));
      f.palettes.forEach((id) => chk(!!PALETTE_INDEX[`pal.${id}`], `engine ${eng} palette ${id}`));
    }
    expect(miss).toEqual([]);
  });
  it('keeps artists and movements apart: no artist id appears in a style list and vice versa', () => {
    for (const t of all) {
      expect(t.styles.filter((id) => ARTIST_INDEX[`artist.${id}`])).toEqual([]);
      expect(t.artists.filter((id) => STYLE_INDEX[`style.${id}`])).toEqual([]);
    }
  });
});

describe('analyse', () => {
  it('reads scene words and moods from the subject', () => {
    const a = analyse(withSubject('A calm wave at dusk'));
    expect(a.empty).toBe(false);
    expect(a.generic).toBe(false);
    expect(a.themes.length).toBeGreaterThan(0);
    expect(a.moods).toContain('serene');
  });
  it('flags an empty subject and falls back to popular picks', () => {
    const a = analyse(defaultState());
    expect(a.empty).toBe(true);
    expect(a.generic).toBe(true);
    expect(a.themes[0].theme.id).toBe('popular');
  });
});

describe('runSuggest: per tab', () => {
  const st = (kind: 'styles' | 'artists' | 'materials' | 'colours', s: ReturnType<typeof defaultState>) => s[kind];
  it.each(['styles', 'artists', 'materials', 'colours'] as const)('%s: fills the empty slot with a valid id and explains why', (kind) => {
    const r = runSuggest(withSubject('A wave at dusk'), kind);
    expect(r.changed).toBe(true);
    expect(st(kind, r.next)).toHaveLength(1);
    const idx = { styles: STYLE_INDEX, artists: ARTIST_INDEX, materials: MATERIAL_INDEX, colours: PALETTE_INDEX }[kind];
    expect(idx[st(kind, r.next)[0]]).toBeTruthy();
    expect(r.summary).toContain('A wave at dusk');
  });
  it('does not change the input state (pure)', () => {
    const s = withSubject('A wave at dusk');
    const before = JSON.stringify(s);
    runSuggest(s, 'styles');
    expect(JSON.stringify(s)).toBe(before);
  });
  it('is deterministic: the same input always gives the same picks', () => {
    for (const subj of SUBJECTS) for (const kind of ALL_KINDS) {
      const a = runSuggest(withSubject(subj), kind).next;
      const b = runSuggest(withSubject(subj), kind).next;
      expect(key(a)).toBe(key(b));
    }
  });
  it('a plain second tap with the same subject changes nothing (idempotent)', () => {
    const one = runSuggest(withSubject('A wave at dusk'), 'styles');
    const two = runSuggest(one.next, 'styles');
    expect(two.changed).toBe(false);
    expect(two.next.styles).toEqual(one.next.styles);
  });
  it('Try another cycles through different alternatives', () => {
    let s = runSuggest(withSubject('A wave at dusk'), 'styles').next;
    const seen = [s.styles[0]];
    for (let i = 0; i < 4; i++) { s = runSuggest(s, 'styles', { reroll: true }).next; seen.push(s.styles[0]); expect(s.styles).toHaveLength(1); }
    expect(new Set(seen).size).toBeGreaterThanOrEqual(4);
  });
  it('never replaces manual picks; Try another only swaps the engine\'s own picks', () => {
    const s0 = withSubject('A wave at dusk');
    s0.materials = ['mat.oil'];
    const r = runSuggest(s0, 'materials');
    expect(r.next.materials).toEqual(['mat.oil']);
    expect(r.changed).toBe(false);
    // with extra, one more is added next to the manual pick, then re-rolled without touching it
    const r2 = runSuggest(r.next, 'materials', { reroll: true, extra: true });
    expect(r2.next.materials[0]).toBe('mat.oil');
    expect(r2.next.materials).toHaveLength(2);
    const added = r2.next.materials[1];
    const r3 = runSuggest(r2.next, 'materials', { reroll: true, extra: true });
    expect(r3.next.materials[0]).toBe('mat.oil');
    expect(r3.next.materials).toHaveLength(2);
    expect(r3.next.materials[1]).not.toBe(added);
  });
  it('a manual pick made after the engine\'s own is kept when the subject stays the same', () => {
    let s = runSuggest(withSubject('A wave at dusk'), 'colours').next;
    s.colours = ['pal.neon'];
    s = runSuggest(s, 'colours', { reroll: true }).next;
    expect(s.colours).toContain('pal.neon');
  });
  it('a new subject restarts at the best fit', () => {
    let s = runSuggest(withSubject('A wave at dusk'), 'styles').next;
    s = runSuggest(s, 'styles', { reroll: true }).next;
    const afterReroll = s.styles[0];
    s.subject.main = 'cyberpunk street in the rain';
    const fresh = runSuggest(s, 'styles');
    expect(fresh.next.styles).toHaveLength(1);
    expect(fresh.next.styles[0]).not.toBe(afterReroll);
    expect(fresh.next.styles[0]).toBe(runSuggest(withSubject('cyberpunk street in the rain'), 'styles').next.styles[0]);
  });
  it('different subjects give different styles', () => {
    const picks = SUBJECTS.map((t) => runSuggest(withSubject(t), 'styles').next.styles[0]);
    expect(new Set(picks).size).toBeGreaterThanOrEqual(5);
  });
  it('artists fit the chosen style when one is already picked', () => {
    const s = withSubject('A wave at dusk');
    s.styles = ['style.ukiyoe'];
    const r = runSuggest(s, 'artists').next.artists[0];
    expect(STYLE_LINKS.ukiyoe.artists.map((a) => `artist.${a}`)).toContain(r);
  });
  it('empty subject: popular defaults plus a nudge to add a subject', () => {
    const r = runSuggest(defaultState(), 'styles');
    expect(r.empty).toBe(true);
    expect(r.next.styles).toHaveLength(1);
    expect(POPULAR.styles.map((x) => `style.${x}`)).toContain(r.next.styles[0]);
    expect(r.summary.toLowerCase()).toContain('add a subject');
  });
  it('moods: fills two and keeps manual ones', () => {
    expect(runSuggest(withSubject('A serene lotus pond at dawn'), 'mood').next.prompt.moods).toHaveLength(2);
    const s = withSubject('A serene lotus pond at dawn');
    s.prompt.moods = ['epic', 'eerie'];
    expect(runSuggest(s, 'mood').next.prompt.moods).toEqual(['epic', 'eerie']);
  });
});

describe('runSuggest: fusion', () => {
  it('builds 3 styles with Primary/Secondary/Accent roles summing to 100% and a valid fusion', () => {
    for (const subj of SUBJECTS) {
      const f = runSuggest(withSubject(subj), 'fusion').next.fusion;
      expect(f.items).toHaveLength(3);
      expect(totalWeight(f.items)).toBe(100);
      expect(f.items.map((i) => i.role)).toEqual(['primary', 'secondary', 'accent']);
      expect(f.finalized).toBe(true);
      expect(validateFusion(f.items).ok).toBe(true);
      expect(f.items.length).toBeGreaterThanOrEqual(FUSION_MIN);
      expect(f.items.length).toBeLessThanOrEqual(FUSION_MAX);
    }
  });
  it('only ever uses styles, never artists, across subjects and re-rolls', () => {
    for (const subj of SUBJECTS) {
      let s = withSubject(subj);
      for (let i = 0; i < 4; i++) {
        s = runSuggest(s, 'fusion', { reroll: i > 0 }).next;
        for (const it of s.fusion.items) { expect(it.id.startsWith('style.')).toBe(true); expect(STYLE_INDEX[it.id]).toBeTruthy(); }
        expect(new Set(s.fusion.items.map((x) => x.id)).size).toBe(s.fusion.items.length);
      }
    }
  });
  it('never touches a fusion the user built', () => {
    const s = withSubject('A wave at dusk');
    s.fusion = { mode: 'custom', finalized: true, items: [{ id: 'style.cubism', name: 'Cubism', custom: false, role: 'primary', weight: 60 }, { id: 'style.baroque', name: 'Baroque', custom: false, role: 'secondary', weight: 40 }] } as never;
    const r = runSuggest(s, 'fusion', { reroll: true });
    expect(r.next.fusion.items.map((i) => i.id)).toEqual(['style.cubism', 'style.baroque']);
    expect(r.changed).toBe(false);
  });
  it('re-rolling gives a different coherent fusion', () => {
    const a = runSuggest(withSubject('A wave at dusk'), 'fusion').next;
    const b = runSuggest(a, 'fusion', { reroll: true }).next;
    expect(b.fusion.items.map((i) => i.id)).not.toEqual(a.fusion.items.map((i) => i.id));
    expect(totalWeight(b.fusion.items)).toBe(100);
  });
  it('seeds from styles already picked on the Styles tab', () => {
    const s = withSubject('A wave at dusk');
    s.styles = ['style.ukiyoe'];
    const f = runSuggest(s, 'fusion').next.fusion;
    expect(f.items[0].id).toBe('style.ukiyoe');
  });
});

describe('runSuggest: Art Direction (pending until approved)', () => {
  it('adds pending ideas only; the prompt does not change until approved', () => {
    const s = withSubject('A wave at dusk');
    const before = buildPrompt(s);
    const r = runSuggest(s, 'direction');
    expect(r.pending).toBeGreaterThan(0);
    expect(r.next.suggestions.every((x) => x.status === 'pending')).toBe(true);
    expect(r.next.artDirection).toEqual({});
    expect(buildPrompt(r.next)).toBe(before);
    const ad = r.next.suggestions.flatMap((x) => (x.apply?.kind === 'ad' ? [x.apply] : []));
    expect(ad.length).toBeGreaterThan(0);
    for (const a of ad) expect(AD_OPTION_INDEX[a.id]).toBeTruthy();
  });
  it('approving a structured suggestion adds that option to Art Direction', () => {
    const r = runSuggest(withSubject('A wave at dusk'), 'direction');
    const x = r.next.suggestions.find((y) => y.apply?.kind === 'ad')!;
    const ap = x.apply as { kind: 'ad'; cat: string; id: string };
    const s = structuredClone(r.next);
    applySuggestion(s, s.suggestions.find((y) => y.id === x.id)!);
    expect(s.artDirection[ap.cat]).toContain(ap.id);
  });
  it('skips categories the user already filled', () => {
    const s = withSubject('A wave at dusk');
    s.artDirection = { lighting: ['light.golden'] };
    const r = runSuggest(s, 'direction');
    expect(r.next.suggestions.filter((x) => x.apply?.kind === 'ad' && (x.apply as { cat: string }).cat === 'lighting')).toHaveLength(0);
  });
  it('approveAD puts the picks straight into Art Direction', () => {
    const r = runSuggest(withSubject('A wave at dusk'), 'direction', { approveAD: true });
    expect(Object.keys(r.next.artDirection).length).toBeGreaterThanOrEqual(2);
    expect(r.pending).toBe(0);
  });
});

describe('runSuggest: motion and captions', () => {
  it('motion fills only empty slots and respects manual edits', () => {
    const r = runSuggest(withSubject('A wave at dusk'), 'motion').next.motion;
    expect(r.moves.length).toBeGreaterThan(0);
    expect(r.moves.length).toBeLessThanOrEqual(2);
    expect(r.ending).toBeTruthy();
    const s = withSubject('A wave at dusk');
    s.motion.moves = ['blink'];
    s.motion.camera = 'orbit';
    const m = runSuggest(s, 'motion').next.motion;
    expect(m.moves).toEqual(['blink']);
    expect(m.camera).toBe('orbit');
  });
  it('captions top hashtags up to the Instagram cap and never over it', () => {
    const s = runSuggest(withSubject('A wave at dusk'), 'captions').next;
    expect(selectedHashtags(s).length).toBeGreaterThan(0);
    expect(selectedHashtags(s).length).toBeLessThanOrEqual(IG_MAX_TAGS);
    const again = runSuggest(runSuggest(s, 'captions').next, 'captions', { reroll: true }).next;
    expect(selectedHashtags(again).length).toBeLessThanOrEqual(IG_MAX_TAGS);
  });
});

describe('runSuggestAll', () => {
  it('fills every tab and keeps the fusion un-finalized so Styles keep driving the prompt', () => {
    const r = runSuggestAll(withSubject('A wave at dusk'));
    const n = r.next;
    expect(n.styles.length).toBeGreaterThan(0);
    expect(n.artists.length).toBeGreaterThan(0);
    expect(n.materials.length).toBeGreaterThan(0);
    expect(n.colours.length).toBeGreaterThan(0);
    expect(n.prompt.moods.length).toBeGreaterThan(0);
    expect(n.fusion.items.length).toBe(3);
    expect(n.fusion.finalized).toBe(false);
    expect(n.suggestions.some((x) => x.apply?.kind === 'ad')).toBe(true);
    expect(r.summary).toContain('A wave at dusk');
    expect(buildPrompt(n)).toContain('A wave at dusk');
  });
  it('is deterministic and idempotent without reroll', () => {
    const a = runSuggestAll(withSubject('A wave at dusk')).next;
    const b = runSuggestAll(withSubject('A wave at dusk')).next;
    expect(key(a)).toBe(key(b));
    const again = runSuggestAll(a);
    expect(again.next.styles).toEqual(a.styles);
    expect(again.next.artists).toEqual(a.artists);
    expect(again.changed).toBe(false);
    expect(again.next.suggestions.length).toBe(a.suggestions.length);
  });
  it('re-roll gives a different set each time', () => {
    let s = runSuggestAll(withSubject('A wave at dusk')).next;
    const sigs = new Set<string>([JSON.stringify([s.styles, s.artists, s.materials, s.colours])]);
    for (let i = 0; i < 3; i++) { s = runSuggestAll(s, { reroll: true }).next; sigs.add(JSON.stringify([s.styles, s.artists, s.materials, s.colours])); }
    expect(sigs.size).toBe(4);
  });
  it('a locked manual pick survives every re-roll', () => {
    let s = withSubject('A wave at dusk');
    s.styles = ['style.cubism'];
    s.artists = ['artist.klimt'];
    for (let i = 0; i < 4; i++) { s = runSuggestAll(s, { reroll: true }).next; expect(s.styles).toContain('style.cubism'); expect(s.artists).toContain('artist.klimt'); }
  });
  it('empty subject uses popular defaults', () => {
    const r = runSuggestAll(defaultState());
    expect(r.empty).toBe(true);
    expect(r.next.styles.length).toBeGreaterThan(0);
  });
  it('artist ids never leak into styles or fusion; style ids never into artists', () => {
    for (const subj of SUBJECTS) {
      let s = withSubject(subj);
      for (let i = 0; i < 3; i++) {
        s = runSuggestAll(s, { reroll: i > 0 }).next;
        expect(s.styles.every((x) => x.startsWith('style.'))).toBe(true);
        expect(s.artists.every((x) => x.startsWith('artist.'))).toBe(true);
        expect(s.fusion.items.every((x) => x.id.startsWith('style.'))).toBe(true);
      }
    }
  });
});

describe('runAutoPrompt', () => {
  it('asks for a subject when it is empty and changes nothing', () => {
    const s = defaultState();
    const r = runAutoPrompt(s);
    expect(r.needsSubject).toBe(true);
    expect(r.changed).toBe(false);
    expect(r.next).toEqual(s);
  });
  it('builds a finished prompt, auto-approves Art Direction and jumps to Final', () => {
    const r = runAutoPrompt(withSubject('A wave at dusk'));
    expect(r.needsSubject).toBe(false);
    expect(r.variation).toBe(1);
    expect(r.next.ui.tab).toBe('final');
    expect(r.prompt).toBe(buildPrompt(r.next));
    expect(r.prompt).toContain('A wave at dusk');
    expect(r.prompt.length).toBeGreaterThan(200);
    expect(Object.keys(r.next.artDirection).length).toBeGreaterThanOrEqual(2);
    expect(r.next.suggestions.filter((x) => x.status === 'pending' && x.apply)).toHaveLength(0);
    expect(r.summary).toContain('Auto prompt #1');
  });
  it('every tap is a different coherent variation, and the first one returns after the subject changes', () => {
    let s = withSubject('A wave at dusk');
    const prompts: string[] = [];
    for (let i = 0; i < 4; i++) {
      const r = runAutoPrompt(s);
      expect(r.variation).toBe(i + 1);
      prompts.push(r.prompt);
      s = r.next;
    }
    expect(new Set(prompts).size).toBe(4);
    s.subject.main = 'portrait of an old fisherman';
    const r = runAutoPrompt(s);
    expect(r.variation).toBe(1);
    expect(r.prompt).toContain('old fisherman');
  });
  it('is deterministic', () => {
    expect(runAutoPrompt(withSubject('A wave at dusk')).prompt).toBe(runAutoPrompt(withSubject('A wave at dusk')).prompt);
  });
  it('keeps manual picks in every variation', () => {
    let s = withSubject('A wave at dusk');
    s.styles = ['style.cubism'];
    for (let i = 0; i < 3; i++) { const r = runAutoPrompt(s); s = r.next; expect(r.prompt).toContain('Cubism'); }
  });
  it.each(['universal', 'midjourney', 'chatgpt', 'flux', 'grok'] as Engine[])('%s: the prompt is clean natural language', (engine) => {
    const s = withSubject('A wave at dusk');
    s.prompt.engine = engine;
    for (let i = 0; i < 3; i++) {
      const r = runAutoPrompt(s);
      assertClean(r.prompt);
      Object.assign(s, r.next);
    }
  });
});

describe('New session helper', () => {
  it('clears picks and text but keeps engine, aspect and Midjourney settings', () => {
    const s = runAutoPrompt(withSubject('A wave at dusk')).next;
    s.prompt.engine = 'midjourney';
    s.prompt.aspect = '9:16';
    s.prompt.mj.stylize = 650;
    s.motion.engine = 'veo';
    const f = freshSession(s);
    expect(f.subject.main).toBe('');
    expect(f.styles).toEqual([]);
    expect(f.artists).toEqual([]);
    expect(f.artDirection).toEqual({});
    expect(f.suggestions).toEqual([]);
    expect(f.fusion.items).toEqual([]);
    expect(f.ui.tab).toBe('subject');
    expect(f.ui.auto).toEqual({});
    expect(f.prompt.engine).toBe('midjourney');
    expect(f.prompt.aspect).toBe('9:16');
    expect(f.prompt.mj.stylize).toBe(650);
    expect(f.motion.engine).toBe('veo');
    expect(buildPrompt(f)).toBe('');
  });
});

describe('state sanitising for ui.auto', () => {
  it('keeps valid trackers and drops junk', () => {
    const m = mergeState({ ui: { tab: 'final', auto: { styles: { ids: ['style.a', 3], n: 2, subj: 'x' }, bad: 'no', worse: { ids: 'z', n: 'q' } } } });
    expect(m.ui.auto?.styles?.ids).toEqual(['style.a']);
    expect(m.ui.auto?.styles?.n).toBe(2);
    expect(m.ui.auto?.bad).toBeUndefined();
  });
  it('old saved states without ui.auto still load', () => {
    expect(mergeState({ ui: { tab: 'styles' } }).ui.auto).toEqual({});
  });
});

it('covers every kind', () => {
  const kinds: SuggestKind[] = ['mood', 'styles', 'artists', 'materials', 'colours', 'fusion', 'direction', 'motion', 'captions'];
  expect(ALL_KINDS).toEqual(kinds);
});
