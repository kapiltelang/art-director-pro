import type { StudioState, CustomEntry, AutoTrack } from '../types';
import { sanitizeEntry } from './onlineSearch';
import { DEFAULT_ASPECT, MJ_DEFAULT_VERSION, MJ_VERSIONS } from '../data/promptOptions';

export const STORAGE_KEY = 'artDirectorPro.state.v1';
export const STATE_VERSION = 3;

/**
 * Midjourney versions that were app defaults before v9.2 (v8.3 defaulted to V7 and V9.0/9.1 carried it forward).
 * Saved states older than STATE_VERSION 3 cannot tell "picked V7" from "inherited V7", so they move to V8.2.
 * From STATE_VERSION 3 on, an explicit V7 choice is kept.
 */
export const LEGACY_DEFAULT_MJ = ['7', '6', '6.1', 'niji 6', '5.2'];

export function migrateMjVersion(version: unknown, savedStateVersion: unknown): string {
  const v = typeof version === 'string' ? version : '';
  const old = typeof savedStateVersion !== 'number' || savedStateVersion < 3;
  if (!MJ_VERSIONS.some((x) => x.id === v)) return MJ_DEFAULT_VERSION;
  if (old && LEGACY_DEFAULT_MJ.includes(v)) return MJ_DEFAULT_VERSION;
  return v;
}

export function defaultState(): StudioState {
  return {
    version: STATE_VERSION,
    subject: { main: '', details: '', setting: '' },
    motifs: [],
    customMotifs: [],
    artDirection: {},
    adCustom: {},
    suggestions: [],
    artists: [],
    customArtists: [],
    styles: [],
    customStyles: [],
    materials: [],
    customMaterials: [],
    colours: [],
    customColours: [],
    fusion: { items: [], finalized: false, mode: 'equal' },
    prompt: {
      engine: 'universal',
      aspect: DEFAULT_ASPECT,
      moods: [],
      customMood: '',
      negatives: [],
      negativeText: '',
      additional: '',
      tile: false,
      safeZone: false,
      chatgptBrief: false,
      mj: { version: MJ_DEFAULT_VERSION, stylize: 100, chaos: 0, weird: 0, raw: false, sref: '', sw: 100, p: false, pCode: '', exp: 0, seed: '', hd: false },
    },
    motion: {
      engine: 'mj', moves: [], customMove: '', camera: 'static', pace: 'slow', ending: '', customEnding: '', sound: '', crop916: true, negatives: '',
      mjMotion: 'low', mjRaw: false, mjLoop: false, mjEnd: '', mjBs: 4, duration: 6, resolution: '720p',
    },
    social: { hashtags: [], customTags: '', igNote: '', xNote: '', disclosure: true, credit: true },
    seriesId: '',
    ui: { tab: 'subject', auto: {} },
  };
}

/** A clean studio for "New session": engine, aspect, Midjourney settings and video engine carry over; every pick and all subject text start empty. */
export function freshSession(prev: StudioState): StudioState {
  const fresh = defaultState();
  return {
    ...fresh,
    prompt: { ...fresh.prompt, engine: prev.prompt.engine, aspect: prev.prompt.aspect, chatgptBrief: prev.prompt.chatgptBrief, mj: structuredClone(prev.prompt.mj) },
    motion: { ...fresh.motion, engine: prev.motion.engine },
    ui: { tab: 'subject', auto: {} },
  };
}

function isObj(v: unknown): v is Record<string, unknown> {
  return !!v && typeof v === 'object' && !Array.isArray(v);
}

/** Merge a (possibly partial / older) saved object onto defaults, keeping only known keys with matching types. */
export function mergeState(saved: unknown): StudioState {
  const base = defaultState();
  const merge = (b: unknown, s: unknown): unknown => {
    if (s === undefined || s === null) return b;
    if (Array.isArray(b)) return Array.isArray(s) ? s : b;
    if (isObj(b)) {
      if (!isObj(s)) return b;
      const out: Record<string, unknown> = { ...b };
      // records with dynamic keys (artDirection / adCustom) start empty in defaults: copy all keys
      const dynamic = Object.keys(b).length === 0;
      for (const k of dynamic ? Object.keys(s) : Object.keys(b)) out[k] = dynamic ? s[k] : merge(b[k], s[k]);
      return out;
    }
    return typeof s === typeof b ? s : b;
  };
  const savedVersion = isObj(saved) ? saved.version : undefined;
  const st = merge(base, saved) as StudioState;
  // v1/v2 → v3: retired or inherited old-default Midjourney versions move to V8.2.
  st.prompt.mj.version = migrateMjVersion(st.prompt.mj.version, savedVersion);
  // v9.4: online custom entries keep only safe fields (https Wikimedia thumbnail, short text); new customMotifs list defaults to [].
  for (const k of ['customArtists', 'customStyles', 'customMaterials', 'customColours', 'customMotifs'] as const) {
    st[k] = (Array.isArray(st[k]) ? st[k] : []).map(sanitizeEntry).filter((x): x is CustomEntry => !!x);
  }
  st.adCustom = Object.fromEntries(Object.entries(st.adCustom || {}).map(([c, l]) => [c, (Array.isArray(l) ? l : []).map(sanitizeEntry).filter((x): x is CustomEntry => !!x)]));
  // v9.5: suggestion bookkeeping keeps only well-formed entries (string ids, small counter).
  const auto: Record<string, AutoTrack> = {};
  for (const [k, v] of Object.entries(st.ui?.auto || {})) {
    if (!isObj(v) || !Array.isArray(v.ids)) continue;
    auto[k] = { ids: v.ids.filter((x): x is string => typeof x === 'string').slice(0, 40), n: Number.isFinite(v.n) ? Math.max(0, Math.min(999, Math.floor(v.n as number))) : 0, subj: typeof v.subj === 'string' ? v.subj.slice(0, 200) : undefined };
  }
  st.ui = { ...st.ui, auto };
  st.version = STATE_VERSION;
  return st;
}

export function loadState(storage: Storage | undefined = typeof localStorage !== 'undefined' ? localStorage : undefined): StudioState {
  try {
    const raw = storage?.getItem(STORAGE_KEY);
    return raw ? mergeState(JSON.parse(raw)) : defaultState();
  } catch {
    return defaultState();
  }
}

export function saveState(state: StudioState, storage: Storage | undefined = typeof localStorage !== 'undefined' ? localStorage : undefined) {
  try {
    storage?.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    /* storage full or blocked: ignore */
  }
}

export function uid(prefix = 'id'): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

/** Export a preset (everything except UI position). */
export function toPreset(state: StudioState) {
  const { ui: _ui, ...rest } = state;
  return { app: 'ART DIRECTOR PRO', format: 'preset', version: STATE_VERSION, exportedAt: new Date().toISOString(), state: rest };
}

export function fromPreset(json: unknown): StudioState | null {
  if (!isObj(json)) return null;
  const inner = isObj(json.state) ? json.state : json;
  if (!isObj(inner) || !('subject' in inner || 'prompt' in inner)) return null;
  return mergeState(inner);
}
