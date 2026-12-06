import type { AutoTrack, FusionItem, Role, StudioState, Suggestion } from '../types';
import { STYLES, STYLE_INDEX } from '../data/styles';
import { ARTISTS, ARTIST_INDEX } from '../data/artists';
import { MATERIALS, MATERIAL_INDEX } from '../data/materials';
import { PALETTES, PALETTE_INDEX } from '../data/colours';
import { AD_CATEGORIES, AD_OPTION_INDEX } from '../data/artDirection';
import { MOODS } from '../data/promptOptions';
import { MOVES, CAMERAS, PACES, ENDINGS } from '../data/motion';
import { THEMES, POPULAR, STYLE_LINKS, ENGINE_FIT, MOOD_WORDS, type Theme } from '../data/affinity';
import { FUSION_MAX, rolesByWeight, validateFusion, totalWeight } from './fusion';
import { generateSuggestions } from './suggest';
import { hashtagCandidates, selectedHashtags, toHashtag, IG_MAX_TAGS } from './captions';
import { buildPrompt } from './prompt';
import { uid } from './state';

// Local, offline "Suggest" engine. A pure function of (subject text, current picks, engine, re-roll step):
// no randomness, no network, no AI service. Scores come from curated affinity data (src/data/affinity.ts).

export type SuggestKind = 'mood' | 'styles' | 'artists' | 'materials' | 'colours' | 'fusion' | 'direction' | 'motion' | 'captions';
export const ALL_KINDS: SuggestKind[] = ['mood', 'styles', 'artists', 'materials', 'colours', 'fusion', 'direction', 'motion', 'captions'];
export const KIND_NOUN: Record<SuggestKind, string> = { mood: 'mood', styles: 'style', artists: 'artist', materials: 'material', colours: 'palette', fusion: 'fusion', direction: 'Art Direction', motion: 'motion', captions: 'hashtags' };

/** How many picks Suggest tops each list up to. Manual picks count towards it and are never removed. */
export const TARGET: Record<'styles' | 'artists' | 'materials' | 'colours' | 'mood', number> = { styles: 1, artists: 1, materials: 1, colours: 1, mood: 2 };
/** Art Direction categories the engine fills (the rest stay entirely yours). */
export const AD_FILL = ['lighting', 'composition', 'perspective', 'texture'] as const;
/** Fusion influence presets that always sum to 100 (Primary, Secondary, then Accents). */
export const FUSION_WEIGHTS: Record<number, number[]> = { 2: [60, 40], 3: [50, 30, 20], 4: [40, 30, 20, 10], 5: [35, 25, 20, 10, 10] };
export const FUSION_TARGET = 3;

// ───────────────────────── analysis ─────────────────────────

export interface Analysis {
  /** Lower-cased subject + details + setting. */
  text: string;
  /** Short quote of the subject for "why" messages. */
  snippet: string;
  empty: boolean;
  /** True when nothing recognisable was found (so popular picks are used). */
  generic: boolean;
  themes: { theme: Theme; weight: number }[];
  moods: string[];
}

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const hit = (text: string, stem: string) => new RegExp(`(^|[^a-z])${esc(stem)}`, 'i').test(text);

/** Ambient themes (time of day, atmosphere) colour a scene but should not outrank what the subject is actually about. */
const AMBIENT = new Set(['night', 'serene', 'dreamy', 'dark', 'drama', 'tender', 'vintage']);

export function analyse(state: StudioState): Analysis {
  const s = state.subject;
  const motifs = state.customMotifs.map((c) => c.text).join(' ');
  const text = [s.main, s.details, s.setting, motifs].join(' ').replace(/\s+/g, ' ').trim().toLowerCase();
  const empty = !(s.main + s.details + s.setting).trim();
  const moods = new Set<string>(state.prompt.moods);
  for (const [m, words] of Object.entries(MOOD_WORDS)) if (words.split(' ').some((w) => hit(text, w))) moods.add(m);
  let themes = THEMES.map((theme) => ({ theme, weight: Math.min(3, theme.kw.filter((k) => hit(text, k)).length) * (AMBIENT.has(theme.id) ? 0.6 : 1) })).filter((t) => t.weight > 0);
  // Moods lean the scores towards themes that share them (and stand in when no scene word matched).
  if (themes.length) themes = themes.map((t) => ({ ...t, weight: t.weight + 0.4 * t.theme.moods.filter((m) => moods.has(m)).length }));
  else if (moods.size) themes = THEMES.map((theme) => ({ theme, weight: 0.5 * theme.moods.filter((m) => moods.has(m)).length })).filter((t) => t.weight > 0).sort((a, b) => b.weight - a.weight || a.theme.id.localeCompare(b.theme.id)).slice(0, 2);
  themes.sort((a, b) => b.weight - a.weight || a.theme.id.localeCompare(b.theme.id));
  const generic = themes.length === 0;
  if (generic) themes = [{ theme: POPULAR, weight: 1 }];
  const quote = (s.main || s.details || s.setting).trim().replace(/[.!?]+$/, '');
  return { text, snippet: quote.length > 48 ? quote.slice(0, 46).replace(/\s+\S*$/, '') + '…' : quote, empty, generic, themes: themes.slice(0, 4), moods: Array.from(moods) };
}

// ───────────────────────── scoring helpers ─────────────────────────

/** FNV-1a → [0,1): a stable, tiny tie-breaker so equal scores never depend on object order. */
function tie(id: string): number {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) { h ^= id.charCodeAt(i); h = Math.imul(h, 16777619); }
  return ((h >>> 0) % 1000) / 1000;
}
const rankW = (list: string[], id: string) => { const i = list.indexOf(id); return i < 0 ? 0 : Math.max(0.15, 1 - i * 0.14); };
const bare = (id: string) => id.replace(/^(style|artist|mat|pal)\./, '');
const themeScore = (a: Analysis, field: 'styles' | 'artists' | 'materials' | 'palettes' | 'lighting' | 'composition' | 'perspective' | 'texture' | 'moods', id: string) =>
  a.themes.reduce((s, t) => s + t.weight * rankW(t.theme[field], id), 0);

interface Ranked { id: string; score: number }
const sortRanked = (r: Ranked[]) => r.sort((x, y) => y.score - x.score || x.id.localeCompare(y.id));

/** Choose `count` items from a ranked list for re-roll step `v`: step 0 is the best fit, each step moves along the alternatives. */
export function choose<T extends Ranked>(ranked: T[], count: number, v: number): T[] {
  if (!ranked.length || count <= 0) return [];
  const top = ranked[0].score;
  const W = Math.min(ranked.length, Math.max(count * 3, 6));
  let pool = ranked.filter((r) => r.score >= Math.max(top * 0.35, 0.0001)).slice(0, W);
  if (pool.length < Math.min(count * 2, ranked.length)) pool = ranked.slice(0, W);
  const out: T[] = [];
  for (let i = 0; out.length < Math.min(count, pool.length) && i < pool.length * 2; i++) {
    const c = pool[(v * count + i) % pool.length];
    if (!out.includes(c)) out.push(c);
  }
  return out;
}

interface Chosen { styles: string[]; artists: string[]; materials: string[]; palettes: string[] }
const chosenOf = (s: StudioState): Chosen => ({
  styles: [...new Set([...s.styles, ...(s.fusion.finalized ? s.fusion.items.filter((x) => !x.custom).map((x) => x.id) : [])])],
  artists: [...s.artists], materials: [...s.materials], palettes: [...s.colours],
});

function rankStyles(a: Analysis, ch: Chosen, engine: string, exclude: string[]): Ranked[] {
  const fit = ENGINE_FIT[engine] || ENGINE_FIT.universal;
  return sortRanked(STYLES.filter((o) => !exclude.includes(o.id)).map((o) => {
    const k = bare(o.id), link = STYLE_LINKS[k];
    let score = themeScore(a, 'styles', k) * 2;
    if (link) {
      for (const art of ch.artists) score += 1.4 * rankW(link.artists, bare(art));
      for (const m of ch.materials) score += 0.8 * rankW(link.materials, bare(m));
      for (const p of ch.palettes) score += 0.8 * rankW(link.palettes, bare(p));
    }
    if (fit.styles.includes(k)) score += 0.4;
    return { id: o.id, score: score + tie(o.id) * 0.01 };
  }));
}

function rankArtists(a: Analysis, ch: Chosen, exclude: string[]): Ranked[] {
  return sortRanked(ARTISTS.filter((o) => !exclude.includes(o.id)).map((o) => {
    const k = bare(o.id);
    let score = themeScore(a, 'artists', k);
    for (const s of ch.styles) score += 3 * rankW(STYLE_LINKS[bare(s)]?.artists || [], k);
    return { id: o.id, score: score + tie(o.id) * 0.01 };
  }));
}

function regionOf(ids: string[]): string[] { return ids.map((s) => STYLE_INDEX[s]?.region).filter((r): r is string => !!r && r !== 'western' && r !== 'contemporary'); }

function rankMaterials(a: Analysis, ch: Chosen, engine: string, exclude: string[]): Ranked[] {
  const fit = ENGINE_FIT[engine] || ENGINE_FIT.universal;
  const regions = regionOf(ch.styles);
  return sortRanked(MATERIALS.filter((o) => !exclude.includes(o.id)).map((o) => {
    const k = bare(o.id);
    let score = themeScore(a, 'materials', k);
    for (const s of ch.styles) {
      score += 1.6 * rankW(STYLE_LINKS[bare(s)]?.materials || [], k);
      if (bare(s) === k) score += 2;
    }
    if (o.region && regions.includes(o.region)) score += 1.4;
    if (fit.materials.includes(k)) score += 0.4;
    return { id: o.id, score: score + tie(o.id) * 0.01 };
  }));
}

function rankPalettes(a: Analysis, ch: Chosen, engine: string, exclude: string[]): Ranked[] {
  const fit = ENGINE_FIT[engine] || ENGINE_FIT.universal;
  const regions = regionOf(ch.styles);
  return sortRanked(PALETTES.filter((o) => !exclude.includes(o.id)).map((o) => {
    const k = bare(o.id);
    let score = themeScore(a, 'palettes', k);
    for (const s of ch.styles) {
      score += 1.6 * rankW(STYLE_LINKS[bare(s)]?.palettes || [], k);
      if (bare(s) === k) score += 2.5;
    }
    if (o.region && regions.includes(o.region)) score += 1.2;
    if (fit.palettes.includes(k)) score += 0.4;
    return { id: o.id, score: score + tie(o.id) * 0.01 };
  }));
}

function rankAD(a: Analysis, ch: Chosen, cat: (typeof AD_FILL)[number]): Ranked[] {
  const c = AD_CATEGORIES.find((x) => x.id === cat)!;
  const field = cat as 'lighting' | 'composition' | 'perspective' | 'texture';
  return sortRanked(c.options.map((o) => {
    let score = themeScore(a, field, o.id);
    for (const s of ch.styles) {
      const link = STYLE_LINKS[bare(s)];
      if (link && (cat === 'lighting' || cat === 'composition')) score += 1.2 * rankW(link[cat], o.id);
    }
    return { id: o.id, score: score + tie(o.id) * 0.01 };
  }));
}

// ───────────────────────── applying suggestions ─────────────────────────

export interface RunOpts {
  /** "Try another": replace the engine's earlier picks (never manual ones) with the next alternative. */
  reroll?: boolean;
  /** Explicit re-roll step (Suggest all / Auto prompt drive every kind with the same step). */
  step?: number;
  /** Art Direction picks go straight into the prompt (Auto prompt) instead of waiting for approval. */
  approveAD?: boolean;
  /** Finalize the fusion so it replaces the plain styles in the prompt. */
  finalizeFusion?: boolean;
  /** On a re-roll with every slot already manual, add one extra suggested alternative instead of doing nothing. */
  extra?: boolean;
}

export interface KindResult {
  kind: SuggestKind;
  changed: boolean;
  /** Human-readable names of what was added. */
  labels: string[];
  /** A note when nothing changed (everything already yours). */
  note?: string;
  /** Art Direction picks left pending approval. */
  pending?: number;
}

const track = (s: StudioState, k: string): AutoTrack | undefined => s.ui.auto?.[k];
function setTrack(s: StudioState, k: string, t: AutoTrack) { s.ui.auto = { ...(s.ui.auto || {}), [k]: t }; }

interface Plan { stale: boolean; replaceAuto: boolean; n: number }
function plan(tr: AutoTrack | undefined, subj: string, o: RunOpts): Plan {
  const stale = !!tr && tr.subj !== subj;
  const replaceAuto = !!o.reroll || stale;
  const n = o.step !== undefined ? o.step : o.reroll ? (tr && !stale ? tr.n + 1 : 0) : 0;
  return { stale, replaceAuto, n };
}

type ListKind = 'styles' | 'artists' | 'materials' | 'colours';
const LIST: Record<ListKind, { custom: 'customStyles' | 'customArtists' | 'customMaterials' | 'customColours'; label: (id: string) => string }> = {
  styles: { custom: 'customStyles', label: (id) => STYLE_INDEX[id]?.label || id },
  artists: { custom: 'customArtists', label: (id) => ARTIST_INDEX[id]?.label || id },
  materials: { custom: 'customMaterials', label: (id) => MATERIAL_INDEX[id]?.label || id },
  colours: { custom: 'customColours', label: (id) => `${PALETTE_INDEX[id]?.label || id} palette` },
};

function runList(d: StudioState, kind: ListKind, a: Analysis, o: RunOpts): KindResult {
  const tr = track(d, kind);
  const { replaceAuto, n } = plan(tr, a.text, o);
  const list = d[kind];
  const kept = (tr?.ids || []).filter((id) => list.includes(id));
  if (replaceAuto) d[kind] = list.filter((id) => !kept.includes(id));
  const have = d[kind];
  const manual = have.length + d[LIST[kind].custom].length;
  let want = Math.max(0, TARGET[kind as 'styles'] - manual);
  if (want === 0 && o.reroll && o.extra !== false) want = 1;
  const ch = chosenOf(d);
  const engine = d.prompt.engine;
  const exclude = have;
  const ranked = kind === 'styles' ? rankStyles(a, ch, engine, exclude) : kind === 'artists' ? rankArtists(a, ch, exclude) : kind === 'materials' ? rankMaterials(a, ch, engine, exclude) : rankPalettes(a, ch, engine, exclude);
  const picks = choose(ranked, want, n);
  d[kind] = [...have, ...picks.map((p) => p.id)];
  const ids = [...(replaceAuto ? [] : kept), ...picks.map((p) => p.id)];
  setTrack(d, kind, { ids, n, subj: a.text });
  if (!picks.length) return { kind, changed: replaceAuto && kept.length > 0, labels: [], note: manual > 0 ? `Your ${KIND_NOUN[kind]} picks are already set; they were left untouched.` : undefined };
  return { kind, changed: true, labels: picks.map((p) => LIST[kind].label(p.id)) };
}

function runMood(d: StudioState, a: Analysis, o: RunOpts): KindResult {
  const tr = track(d, 'mood');
  const { replaceAuto, n } = plan(tr, a.text, o);
  const kept = (tr?.ids || []).filter((m) => d.prompt.moods.includes(m));
  if (replaceAuto) d.prompt.moods = d.prompt.moods.filter((m) => !kept.includes(m));
  const manual = d.prompt.moods.length + (d.prompt.customMood.trim() ? 1 : 0);
  let want = Math.max(0, TARGET.mood - manual);
  if (want === 0 && o.reroll && o.extra !== false) want = 1;
  const ranked = sortRanked(MOODS.filter((m) => !d.prompt.moods.includes(m)).map((m) => ({
    id: m,
    score: themeScore(a, 'moods', m) + (a.moods.includes(m) ? 2 : 0) + tie(m) * 0.01,
  })));
  const picks = choose(ranked, want, n);
  d.prompt.moods = [...d.prompt.moods, ...picks.map((p) => p.id)];
  setTrack(d, 'mood', { ids: [...(replaceAuto ? [] : kept), ...picks.map((p) => p.id)], n, subj: a.text });
  return picks.length ? { kind: 'mood', changed: true, labels: picks.map((p) => p.id) } : { kind: 'mood', changed: replaceAuto && kept.length > 0, labels: [], note: manual > 0 ? 'Your mood is already set; it was left untouched.' : undefined };
}

function runFusion(d: StudioState, a: Analysis, o: RunOpts): KindResult {
  const tr = track(d, 'fusion');
  const { replaceAuto, n } = plan(tr, a.text, o);
  const f = d.fusion;
  const sig = (items: FusionItem[]) => `sig:${items.map((x) => `${x.id}@${x.weight}@${x.role}`).join(',')}`;
  // Only an untouched engine fusion counts as "ours": any manual edit of items, weights or roles makes it yours.
  const isAuto = f.items.length > 0 && (tr?.ids || []).includes(sig(f.items));
  if (f.items.length > 0 && !isAuto) {
    return { kind: 'fusion', changed: false, labels: [], note: 'Your fusion is already set; clear it on the Fusion tab to get a fresh suggestion.' };
  }
  if (isAuto && !replaceAuto && f.items.length >= 2) return { kind: 'fusion', changed: false, labels: [], note: 'A suggested fusion is already in place. Tap Try another for a different blend.' };
  // Seeds: styles the user already picked in the Styles tab (they lead the blend), otherwise the best fit.
  const seeds = d.styles.slice(0, 2);
  const ch = chosenOf({ ...d, fusion: { ...f, finalized: false } } as StudioState);
  ch.styles = [...new Set([...ch.styles, ...seeds])];
  const ranked = rankStyles(a, ch, d.prompt.engine, seeds);
  const rest = choose(ranked, Math.max(0, FUSION_TARGET - seeds.length), n);
  const ids = [...seeds, ...rest.map((r) => r.id)].slice(0, FUSION_MAX);
  const w = FUSION_WEIGHTS[ids.length] || FUSION_WEIGHTS[2];
  let items: FusionItem[] = ids.map((id, i) => ({ id, name: STYLE_INDEX[id]?.label || id, custom: false, weight: w[i], role: (i === 0 ? 'primary' : i === 1 ? 'secondary' : 'accent') as Role }));
  items = rolesByWeight(items);
  d.fusion = { items, mode: 'manual', finalized: !!o.finalizeFusion && validateFusion(items).ok };
  setTrack(d, 'fusion', { ids: [sig(d.fusion.items)], n, subj: a.text });
  return { kind: 'fusion', changed: true, labels: [`Fusion ${items.map((x) => `${x.name} ${x.weight}%`).join(' · ')}`] };
}

function runDirection(d: StudioState, a: Analysis, o: RunOpts): KindResult {
  const tr = track(d, 'direction');
  const { replaceAuto, n } = plan(tr, a.text, o);
  const labels: string[] = [];
  const ch = chosenOf(d);
  const autoKeys = tr?.ids || [];
  if (o.approveAD) {
    // Auto prompt: engine picks go straight in; earlier engine picks are replaced, the user's own never are.
    if (replaceAuto) {
      for (const key of autoKeys) {
        const [cat, id] = key.split(':');
        if (d.artDirection[cat]) d.artDirection[cat] = d.artDirection[cat].filter((x) => x !== id);
      }
      d.suggestions = d.suggestions.filter((s) => s.source !== 'auto');
    }
    const keys = replaceAuto ? [] : autoKeys.filter((k) => (d.artDirection[k.split(':')[0]] || []).includes(k.split(':')[1]));
    for (const cat of AD_FILL) {
      if ((d.artDirection[cat] || []).length || (d.adCustom[cat] || []).length) continue;
      const pick = choose(rankAD(a, ch, cat), 1, n)[0];
      if (!pick) continue;
      d.artDirection[cat] = [pick.id];
      keys.push(`${cat}:${pick.id}`);
      labels.push(AD_OPTION_INDEX[pick.id]?.opt.label || pick.id);
    }
    // plus up to two approved finishing sentences from the rule engine (auto-approved for this action)
    const texts = generateSuggestions(d, 2, n);
    for (const t of texts) { d.suggestions.push({ ...t, status: 'approved', source: 'auto' }); labels.push(t.text.replace(/^with\s+/i, '')); }
    setTrack(d, 'direction', { ids: keys, n, subj: a.text });
    return { kind: 'direction', changed: labels.length > 0, labels };
  }
  // Suggest button: everything is added as a pending suggestion; nothing reaches the prompt until approved.
  const isEngine = (s: Suggestion) => s.status === 'pending' && s.source === 'rules';
  if (replaceAuto) d.suggestions = d.suggestions.filter((s) => !isEngine(s));
  else if (d.suggestions.some(isEngine)) {
    const waiting = d.suggestions.filter(isEngine).length;
    return { kind: 'direction', changed: false, labels: [], pending: 0, note: `${waiting} Art Direction idea${waiting === 1 ? '' : 's'} already wait for your approval. Approve or dismiss them, or tap Try another for different ones.` };
  }
  const texts = generateSuggestions(d, 6, n);
  const pending: Suggestion[] = [...texts];
  for (const cat of AD_FILL) {
    if ((d.artDirection[cat] || []).length || (d.adCustom[cat] || []).length) continue;
    if (d.suggestions.some((s) => s.status === 'pending' && s.apply?.kind === 'ad' && s.apply.cat === cat)) continue;
    const pick = choose(rankAD(a, ch, cat), 1, n)[0];
    const opt = pick && AD_OPTION_INDEX[pick.id]?.opt;
    if (!pick || !opt) continue;
    pending.push({ id: uid('sug'), category: cat, text: opt.phrase, reason: `${opt.label}: ${a.generic ? 'a widely loved choice' : 'fits your subject'}${ch.styles.length ? ' and your chosen style' : ''}.`, status: 'pending', source: 'rules', apply: { kind: 'ad', cat, id: pick.id } });
  }
  d.suggestions = [...d.suggestions.filter((s) => s.status !== 'rejected'), ...pending];
  setTrack(d, 'direction', { ids: [], n, subj: a.text });
  return { kind: 'direction', changed: pending.length > 0, labels: pending.flatMap((p) => (p.apply?.kind === 'ad' ? [AD_OPTION_INDEX[p.apply.id]?.opt.label || p.text] : [])), pending: pending.length };
}

function pick1(ranked: Ranked[], v: number): string | undefined { return choose(ranked, 1, v)[0]?.id; }

const MOTION_DEFAULTS = { camera: 'static', pace: 'slow', ending: '' };
function runMotion(d: StudioState, a: Analysis, o: RunOpts): KindResult {
  const tr = track(d, 'motion');
  const { replaceAuto, n } = plan(tr, a.text, o);
  const m = d.motion;
  // The engine remembers `field=value`; a field is still "ours" only while it holds that exact value (a manual change makes it yours).
  const prev = Object.fromEntries((tr?.ids || []).map((x) => { const i = x.indexOf('='); return [x.slice(0, i), x.slice(i + 1)]; }));
  const cur: Record<string, string> = { moves: m.moves.join(','), camera: m.camera, pace: m.pace, ending: m.ending };
  const ours = (f: string) => prev[f] !== undefined && prev[f] === cur[f];
  const free = (f: string, isDefault: boolean) => (isDefault && !ours(f)) || (ours(f) && replaceAuto);
  const rank = (ids: string[], key: keyof Theme['motion']) => sortRanked(ids.map((id) => ({ id, score: a.themes.reduce((s, t) => s + t.weight * rankW(t.theme.motion[key], id), 0) + tie(id) * 0.01 })));
  const labels: string[] = [];
  const mine: string[] = [];
  if (free('moves', m.moves.length === 0 && !m.customMove.trim())) {
    const picks = choose(rank(MOVES.map((x) => x.id), 'moves'), 2, n).map((p) => p.id);
    m.moves = picks; mine.push(`moves=${picks.join(',')}`);
    labels.push(...picks.map((id) => MOVES.find((x) => x.id === id)!.label));
  } else if (ours('moves')) mine.push(`moves=${prev.moves}`);
  if (free('camera', m.camera === MOTION_DEFAULTS.camera)) { const c = pick1(rank(CAMERAS.map((x) => x.id), 'camera'), n); if (c) { m.camera = c; mine.push(`camera=${c}`); labels.push(CAMERAS.find((x) => x.id === c)!.label); } } else if (ours('camera')) mine.push(`camera=${prev.camera}`);
  if (free('pace', m.pace === MOTION_DEFAULTS.pace || m.pace === '')) { const p = pick1(rank(PACES.map((x) => x.id), 'pace'), n); if (p) { m.pace = p; mine.push(`pace=${p}`); labels.push(PACES.find((x) => x.id === p)!.label); } } else if (ours('pace')) mine.push(`pace=${prev.pace}`);
  if (free('ending', m.ending === '' && !m.customEnding.trim())) { const e = pick1(rank(ENDINGS.map((x) => x.id), 'ending'), n); if (e) { m.ending = e; mine.push(`ending=${e}`); labels.push(ENDINGS.find((x) => x.id === e)!.label); } } else if (ours('ending')) mine.push(`ending=${prev.ending}`);
  setTrack(d, 'motion', { ids: mine, n, subj: a.text });
  return labels.length ? { kind: 'motion', changed: true, labels } : { kind: 'motion', changed: false, labels: [], note: 'Your motion choices are already set; they were left untouched.' };
}

export function themeTags(a: Analysis): string[] {
  return a.themes.flatMap((t) => t.theme.tags).map((t) => toHashtag(t)).filter(Boolean);
}

function runCaptions(d: StudioState, a: Analysis, o: RunOpts): KindResult {
  const tr = track(d, 'captions');
  const { replaceAuto, n } = plan(tr, a.text, o);
  const lc = (x: string) => x.toLowerCase();
  const kept = (tr?.ids || []).filter((t) => d.social.hashtags.some((h) => lc(h) === lc(t)));
  if (replaceAuto) d.social.hashtags = d.social.hashtags.filter((h) => !kept.some((k) => lc(k) === lc(h)));
  const manual = selectedHashtags(d).length;
  const want = Math.max(0, IG_MAX_TAGS - manual); // Instagram caps at 5: never exceed it
  const have = new Set(selectedHashtags(d).map(lc));
  const cands = [...themeTags(a), ...hashtagCandidates(d)].filter((t, i, arr) => !have.has(lc(t)) && arr.findIndex((x) => lc(x) === lc(t)) === i);
  const ranked = cands.map((id, i) => ({ id, score: 1 - i * 0.04 }));
  const picks = choose(ranked, want, n).map((p) => p.id);
  d.social.hashtags = [...d.social.hashtags, ...picks];
  setTrack(d, 'captions', { ids: [...(replaceAuto ? [] : kept), ...picks], n, subj: a.text });
  return picks.length ? { kind: 'captions', changed: true, labels: picks } : { kind: 'captions', changed: replaceAuto && kept.length > 0, labels: [], note: manual >= IG_MAX_TAGS ? 'Instagram allows 5 hashtags and you already have 5.' : undefined };
}

// ───────────────────────── public API ─────────────────────────

export interface SuggestOutcome {
  next: StudioState;
  results: KindResult[];
  changed: boolean;
  empty: boolean;
  /** One-line toast: what was picked and why. */
  summary: string;
  /** Art Direction picks waiting for approval. */
  pending: number;
  step: number;
}

function runKind(d: StudioState, kind: SuggestKind, a: Analysis, o: RunOpts): KindResult {
  switch (kind) {
    case 'mood': return runMood(d, a, o);
    case 'fusion': return runFusion(d, a, o);
    case 'direction': return runDirection(d, a, o);
    case 'motion': return runMotion(d, a, o);
    case 'captions': return runCaptions(d, a, o);
    default: return runList(d, kind, a, o);
  }
}

export function explain(a: Analysis, labels: string[]): string {
  const what = labels.join(' + ');
  if (a.empty) return `${what} — popular picks. Add a subject for a tailored match.`;
  if (a.generic) return `${what} — popular picks for “${a.snippet}”.`;
  return `${what} — fits “${a.snippet}”.`;
}

/** Suggest for one tab. Fills only empty slots; manual picks are never removed. Pure: returns a new state. */
export function runSuggest(state: StudioState, kind: SuggestKind, o: RunOpts = {}): SuggestOutcome {
  const next = structuredClone(state);
  next.ui.auto = next.ui.auto || {};
  const a = analyse(next);
  const r = runKind(next, kind, a, { finalizeFusion: true, ...o });
  const labels = r.labels;
  let summary: string;
  if (kind === 'direction' && r.pending) summary = `${r.pending} Art Direction ideas wait for your approval${labels.length ? ` (${labels.slice(0, 3).join(' + ')})` : ''}. ${a.empty ? 'Add a subject for a tailored match.' : `Chosen to fit “${a.snippet}”.`}`;
  else summary = labels.length ? explain(a, labels) : r.note || `Nothing new to add for ${KIND_NOUN[kind]}.`;
  return { next, results: [r], changed: r.changed, empty: a.empty, summary, pending: r.pending || 0, step: track(next, kind)?.n || 0 };
}

export interface AllOpts extends RunOpts { kinds?: SuggestKind[] }

/** Suggest for every tab in one pass; each choice sees the earlier ones so the whole set stays coherent. */
export function runSuggestAll(state: StudioState, o: AllOpts = {}): SuggestOutcome {
  const next = structuredClone(state);
  next.ui.auto = next.ui.auto || {};
  const a = analyse(next);
  const allTr = track(next, 'all');
  const { n } = plan(allTr, a.text, o);
  const results: KindResult[] = [];
  const kinds = o.kinds || ALL_KINDS;
  for (const kind of kinds) results.push(runKind(next, kind, a, { ...o, step: n, extra: false, finalizeFusion: false }));
  setTrack(next, 'all', { ids: [], n, subj: a.text });
  const changed = results.some((r) => r.changed);
  const pending = results.reduce((s, r) => s + (r.pending || 0), 0);
  const headline = results.filter((r) => ['styles', 'artists', 'materials', 'colours'].includes(r.kind)).flatMap((r) => r.labels);
  let summary = headline.length ? explain(a, headline) : changed ? 'Suggestions added.' : 'Everything is already filled. Tap Try another for a different set.';
  if (pending) summary += ` ${pending} Art Direction ideas wait for approval.`;
  return { next, results, changed, empty: a.empty, summary, pending, step: n };
}

export interface AutoPromptOutcome extends SuggestOutcome {
  /** The finished prompt for the current engine. */
  prompt: string;
  needsSubject: boolean;
  variation: number;
}

/**
 * ⚡ Auto prompt: everything the engine would suggest, Art Direction included (auto-approved), then the final prompt.
 * Every call moves to the next coherent variation for the same subject; manual picks are never replaced.
 */
export function runAutoPrompt(state: StudioState): AutoPromptOutcome {
  const a0 = analyse(state);
  if (a0.empty) return { next: state, results: [], changed: false, empty: true, summary: '', pending: 0, step: 0, prompt: buildPrompt(state), needsSubject: true, variation: 0 };
  const tr = state.ui.auto?.autoprompt;
  const stale = !tr || tr.subj !== a0.text;
  const step = stale ? 0 : tr.n + 1;
  const out = runSuggestAll(state, { reroll: true, step, approveAD: true });
  setTrack(out.next, 'autoprompt', { ids: [], n: step, subj: a0.text });
  out.next.ui.tab = 'final';
  const prompt = buildPrompt(out.next);
  const headline = out.results.filter((r) => ['styles', 'artists', 'materials', 'colours'].includes(r.kind)).flatMap((r) => r.labels);
  const summary = `⚡ Auto prompt #${step + 1}: ${headline.length ? explain(a0, headline) : 'built from your own picks.'}`;
  return { ...out, summary, next: out.next, prompt, needsSubject: false, variation: step + 1 };
}

// Handy for tests and the UI.
export { totalWeight };
