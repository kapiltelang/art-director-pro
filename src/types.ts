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
}

export type Engine = 'universal' | 'midjourney' | 'chatgpt' | 'grok';
export type Role = 'primary' | 'secondary' | 'accent';

export interface CustomEntry {
  id: string;
  text: string;
}

export interface Suggestion {
  id: string;
  category: string;
  text: string;
  reason: string;
  status: 'pending' | 'approved' | 'rejected';
}

export interface FusionItem {
  /** Style id from the catalogue, or `custom:<slug>` */
  id: string;
  name: string;
  custom: boolean;
  weight: number;
  role: Role;
}

export interface StudioState {
  version: number;
  subject: { main: string; details: string; setting: string };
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
    mj: { version: string; stylize: number; chaos: number; weird: number; raw: boolean };
  };
  ui: { tab: string };
}
