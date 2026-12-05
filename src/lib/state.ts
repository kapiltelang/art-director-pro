import type { StudioState } from '../types';
import { DEFAULT_ASPECT, MJ_DEFAULT_VERSION, MJ_VERSIONS } from '../data/promptOptions';

export const STORAGE_KEY = 'artDirectorPro.state.v1';
export const STATE_VERSION = 2;

export function defaultState(): StudioState {
  return {
    version: STATE_VERSION,
    subject: { main: '', details: '', setting: '' },
    motifs: [],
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
    ui: { tab: 'subject' },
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
  const st = merge(base, saved) as StudioState;
  // v1 → v2 migration: retired Midjourney versions move to the current default.
  if (!MJ_VERSIONS.some((v) => v.id === st.prompt.mj.version)) st.prompt.mj.version = MJ_DEFAULT_VERSION;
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
