export interface Option {
  id: string;
  label: string;
  /** Natural-language fragment inserted into the prompt. */
  phrase: string;
  /** Inline SVG markup that depicts this option. */
  thumb: string;
  /** Short helper text shown under the card (UI only, never in prompt). */
  hint?: string;
  /** Optional descriptive name used in sentences (artists, styles). */
  name?: string;
  tags?: string[];
  /** Regional pack id (styles, palettes, materials). */
  region?: string;
  /** UI-only respect note for sacred or culturally sensitive traditions. */
  care?: string;
  /** Alt text for the thumbnail (UI only). */
  alt?: string;
  /** AI sample thumbnail (hosted build only); the SVG stays as placeholder and fallback. */
  img?: string;
}

export type Engine = 'universal' | 'midjourney' | 'chatgpt' | 'grok' | 'flux';
export type Role = 'primary' | 'secondary' | 'accent';

export interface CustomEntry {
  id: string;
  text: string;
  /** Hex colours behind a custom palette (used by Flux hex mode). */
  hexes?: string[];
  /** Online entries (v9.4): remote Wikimedia thumbnail, one-line description, source reference. */
  thumb?: string;
  desc?: string;
  ref?: string;
  src?: 'wikipedia';
}

export type SuggestionApply =
  | { kind: 'style' | 'material' | 'palette' | 'artist'; id: string }
  | { kind: 'mood'; value: string }
  | { kind: 'ad'; cat: string; id: string }
  | { kind: 'subject'; value: string }
  | { kind: 'aspect'; value: string }
  | { kind: 'customColour'; value: string; hexes: string[] };

export interface Suggestion {
  id: string;
  category: string;
  text: string;
  reason: string;
  status: 'pending' | 'approved' | 'rejected';
  /** Where it came from: rule engine, image analysis or Describe paste. */
  source?: 'rules' | 'image' | 'describe' | 'auto';
  /** Structured action applied on approval (non Art-Direction suggestions). */
  apply?: SuggestionApply;
}

export interface FusionItem {
  /** Style id from the catalogue, or `custom:<slug>` */
  id: string;
  name: string;
  custom: boolean;
  weight: number;
  role: Role;
}

export type VideoEngine = 'mj' | 'grok' | 'veo' | 'kling' | 'runway' | 'luma' | 'hailuo' | 'seedance';

export interface MotionState {
  engine: VideoEngine;
  moves: string[];
  customMove: string;
  camera: string;
  pace: string;
  ending: string;
  customEnding: string;
  sound: string;
  crop916: boolean;
  negatives: string;
  mjMotion: 'low' | 'high';
  mjRaw: boolean;
  mjLoop: boolean;
  mjEnd: string;
  mjBs: number;
  duration: number;
  resolution: string;
}

export interface MJState {
  version: string;
  stylize: number;
  chaos: number;
  weird: number;
  raw: boolean;
  sref: string;
  sw: number;
  p: boolean;
  pCode: string;
  exp: number;
  seed: string;
  hd: boolean;
}

export interface StudioState {
  version: number;
  subject: { main: string; details: string; setting: string };
  motifs: string[];
  /** Motifs added from online search (v9.4). */
  customMotifs: CustomEntry[];
  artDirection: Record<string, string[]>;
  adCustom: Record<string, CustomEntry[]>;
  suggestions: Suggestion[];
  artists: string[];
  customArtists: CustomEntry[];
  styles: string[];
  customStyles: CustomEntry[];
  materials: string[];
  customMaterials: CustomEntry[];
  colours: string[];
  customColours: CustomEntry[];
  fusion: { items: FusionItem[]; finalized: boolean; mode: 'equal' | 'manual' };
  prompt: {
    engine: Engine;
    aspect: string;
    moods: string[];
    customMood: string;
    negatives: string[];
    negativeText: string;
    additional: string;
    tile: boolean;
    safeZone: boolean;
    chatgptBrief: boolean;
    mj: MJState;
  };
  motion: MotionState;
  social: { hashtags: string[]; customTags: string; igNote: string; xNote: string; disclosure: boolean; credit: boolean };
  seriesId: string;
  ui: { tab: string; auto?: Record<string, AutoTrack> };
}

/** Bookkeeping for the one-tap Suggest buttons: which picks the engine made (so manual picks are never replaced) and the re-roll counter. */
export interface AutoTrack {
  /** Ids (or `field:value` / `cat:id` keys) the suggestion engine added and may replace on "Try another". */
  ids: string[];
  /** Re-roll counter: 0 is the best-fit suggestion, each "Try another" moves one step along the alternatives. */
  n: number;
  /** Subject text the suggestion was made for (a new subject restarts at the best fit). */
  subj?: string;
}
