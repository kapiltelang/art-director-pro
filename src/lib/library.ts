import type { StudioState } from '../types';
import { mergeState, migrateMjVersion, uid } from './state';
import { buildPrompt } from './prompt';

/** Bump when stored library items need migrating. 2 = v9.2 (Midjourney V7 default → V8.2). */
export const LIBRARY_VERSION = 2;

export const LIBRARY_KEY = 'artDirectorPro.library.v1';
export const HISTORY_MAX = 60;

export interface HistoryEntry {
  id: string;
  at: number;
  engine: string;
  prompt: string;
  title: string;
  favourite: boolean;
  state: Omit<StudioState, 'ui'>;
}
export interface Project {
  id: string;
  name: string;
  createdAt: number;
  updatedAt: number;
  state: Omit<StudioState, 'ui'>;
}
export interface SeriesBible {
  id: string;
  name: string;
  createdAt: number;
  lock: Pick<StudioState, 'styles' | 'customStyles' | 'artists' | 'customArtists' | 'materials' | 'customMaterials' | 'colours' | 'customColours' | 'fusion' | 'motifs'> & {
    negatives: string[];
    negativeText: string;
    sref: string;
    sw: number;
    seed: string;
    version: string;
    aspect: string;
  };
}
export interface PlannedPost {
  id: string;
  date: string; // YYYY-MM-DD
  account: 'instagram' | 'x';
  note: string;
  prompt: string;
  done: boolean;
}
export interface Library {
  version?: number;
  history: HistoryEntry[];
  projects: Project[];
  series: SeriesBible[];
  planner: PlannedPost[];
  recent: Record<'styles' | 'materials' | 'colours' | 'artists' | 'ad', string[]>;
}

export function emptyLibrary(): Library {
  return { version: LIBRARY_VERSION, history: [], projects: [], series: [], planner: [], recent: { styles: [], materials: [], colours: [], artists: [], ad: [] } };
}

const store = (): Storage | undefined => (typeof localStorage !== 'undefined' ? localStorage : undefined);

export function loadLibrary(storage = store()): Library {
  try {
    const raw = storage?.getItem(LIBRARY_KEY);
    if (!raw) return emptyLibrary();
    const j = JSON.parse(raw);
    const base = emptyLibrary();
    const lib: Library = {
      version: LIBRARY_VERSION,
      history: Array.isArray(j.history) ? j.history : [],
      projects: Array.isArray(j.projects) ? j.projects : [],
      series: Array.isArray(j.series) ? j.series : [],
      planner: Array.isArray(j.planner) ? j.planner : [],
      recent: { ...base.recent, ...(j.recent && typeof j.recent === 'object' ? j.recent : {}) },
    };
    return (typeof j.version === 'number' && j.version >= LIBRARY_VERSION) ? lib : migrateLibrary(lib);
  } catch {
    return emptyLibrary();
  }
}

/** Library items saved before v9.2 carry the old V7 default: move them (and their prompt text) to V8.2. */
export function migrateLibrary(lib: Library): Library {
  const fixState = <T extends { state: Omit<StudioState, 'ui'> }>(item: T): T => {
    const st = mergeState(item.state);
    const { ui: _ui, ...rest } = st;
    return { ...item, state: rest };
  };
  const history = lib.history.map((h) => {
    if (!h || !h.state) return h;
    const before = (h.state as { prompt?: { mj?: { version?: string } } }).prompt?.mj?.version;
    const fixed = fixState(h);
    if (before !== fixed.state.prompt.mj.version && h.engine === 'midjourney') {
      const p = buildPrompt({ ...fixed.state, ui: { tab: 'final' } } as StudioState, 'midjourney');
      return { ...fixed, prompt: p || h.prompt };
    }
    return fixed;
  });
  const projects = lib.projects.map((p) => (p && p.state ? fixState(p) : p));
  const series = lib.series.map((s) => (s && s.lock ? { ...s, lock: { ...s.lock, version: migrateMjVersion(s.lock.version, 2) } } : s));
  const planner = lib.planner.map((p) => (p && typeof p.prompt === 'string' ? { ...p, prompt: p.prompt.replace(/ --v 7(?=\s|$)/g, ' --v 8.2') } : p));
  return { ...lib, version: LIBRARY_VERSION, history, projects, series, planner };
}

export function saveLibrary(lib: Library, storage = store()) {
  try {
    storage?.setItem(LIBRARY_KEY, JSON.stringify(lib));
  } catch {
    // Storage full: drop the oldest non-favourite history and retry once.
    try {
      const trimmed = { ...lib, history: lib.history.filter((h, i) => h.favourite || i < 20) };
      storage?.setItem(LIBRARY_KEY, JSON.stringify(trimmed));
    } catch { /* give up silently */ }
  }
}

export function snapshot(state: StudioState): Omit<StudioState, 'ui'> {
  const { ui: _ui, ...rest } = structuredClone(state);
  return rest;
}

export function restore(snap: Omit<StudioState, 'ui'>, tab = 'final'): StudioState {
  return { ...mergeState(structuredClone(snap)), ui: { tab } };
}

export function titleFor(state: StudioState): string {
  const t = state.subject.main.trim() || state.subject.setting.trim();
  const c = t ? t[0].toUpperCase() + t.slice(1) : '';
  return c ? (c.length > 60 ? `${c.slice(0, 57)}…` : c) : 'Untitled prompt';
}

/** Add a prompt to history unless it repeats the newest entry. Favourites are never evicted. */
export function addHistory(lib: Library, state: StudioState, prompt: string, now = Date.now()): Library {
  if (!prompt.trim()) return lib;
  if (lib.history[0]?.prompt === prompt) return lib;
  const entry: HistoryEntry = { id: uid('h'), at: now, engine: state.prompt.engine, prompt, title: titleFor(state), favourite: false, state: snapshot(state) };
  let history = [entry, ...lib.history];
  if (history.length > HISTORY_MAX) {
    const favs = history.filter((h) => h.favourite);
    const rest = history.filter((h) => !h.favourite).slice(0, Math.max(0, HISTORY_MAX - favs.length));
    history = history.filter((h) => h.favourite || rest.includes(h));
  }
  return { ...lib, history };
}

export function toggleFavourite(lib: Library, id: string): Library {
  return { ...lib, history: lib.history.map((h) => (h.id === id ? { ...h, favourite: !h.favourite } : h)) };
}

export function saveProject(lib: Library, name: string, state: StudioState, now = Date.now()): Library {
  const n = name.trim() || titleFor(state);
  const existing = lib.projects.find((p) => p.name.toLowerCase() === n.toLowerCase());
  if (existing) return { ...lib, projects: lib.projects.map((p) => (p.id === existing.id ? { ...p, updatedAt: now, state: snapshot(state) } : p)) };
  return { ...lib, projects: [{ id: uid('p'), name: n, createdAt: now, updatedAt: now, state: snapshot(state) }, ...lib.projects] };
}

export function duplicateProject(lib: Library, id: string, now = Date.now()): Library {
  const p = lib.projects.find((x) => x.id === id);
  if (!p) return lib;
  let name = `${p.name} copy`;
  for (let i = 2; lib.projects.some((x) => x.name === name); i++) name = `${p.name} copy ${i}`;
  return { ...lib, projects: [{ ...structuredClone(p), id: uid('p'), name, createdAt: now, updatedAt: now }, ...lib.projects] };
}

export function makeSeries(name: string, s: StudioState, now = Date.now()): SeriesBible {
  const c = structuredClone(s);
  return {
    id: uid('series'),
    name: name.trim() || 'My series',
    createdAt: now,
    lock: {
      styles: c.styles, customStyles: c.customStyles, artists: c.artists, customArtists: c.customArtists, materials: c.materials, customMaterials: c.customMaterials,
      colours: c.colours, customColours: c.customColours, fusion: c.fusion, motifs: c.motifs,
      negatives: c.prompt.negatives, negativeText: c.prompt.negativeText, sref: c.prompt.mj.sref, sw: c.prompt.mj.sw, seed: c.prompt.mj.seed, version: c.prompt.mj.version, aspect: c.prompt.aspect,
    },
  };
}

/** Apply a series bible: locks the look, keeps the current subject and scene. */
export function applySeries(d: StudioState, b: SeriesBible) {
  const l = structuredClone(b.lock);
  d.styles = l.styles; d.customStyles = l.customStyles; d.artists = l.artists; d.customArtists = l.customArtists;
  d.materials = l.materials; d.customMaterials = l.customMaterials; d.colours = l.colours; d.customColours = l.customColours;
  d.fusion = l.fusion; d.motifs = l.motifs || [];
  d.prompt.negatives = l.negatives; d.prompt.negativeText = l.negativeText;
  d.prompt.mj.sref = l.sref; d.prompt.mj.sw = l.sw; d.prompt.mj.seed = l.seed; d.prompt.mj.version = l.version; d.prompt.aspect = l.aspect;
  d.seriesId = b.id;
}

export function pushRecent(lib: Library, kind: keyof Library['recent'], id: string, max = 8): Library {
  const list = [id, ...lib.recent[kind].filter((x) => x !== id)].slice(0, max);
  return { ...lib, recent: { ...lib.recent, [kind]: list } };
}
