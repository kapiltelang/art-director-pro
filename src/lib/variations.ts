import type { StudioState } from '../types';
import { AD_CATEGORIES } from '../data/artDirection';
import { PALETTES } from '../data/colours';
import { MOODS } from '../data/promptOptions';
import { buildPrompt } from './prompt';
import { rng } from '../thumbs/svg';

export interface Variation {
  label: string;
  state: StudioState;
  prompt: string;
}

const pick = <T,>(r: () => number, list: T[], not: T[] = []): T => {
  const pool = list.filter((x) => !not.includes(x));
  return (pool.length ? pool : list)[Math.floor(r() * (pool.length ? pool.length : list.length))];
};

/** Four variations: swap lighting, palette, composition and mood (deterministic for a given seed). */
export function makeVariations(state: StudioState, seed = 'v'): Variation[] {
  const r = rng(seed + state.subject.main);
  const lighting = AD_CATEGORIES.find((c) => c.id === 'lighting')!.options.map((o) => o.id);
  const comp = AD_CATEGORIES.find((c) => c.id === 'composition')!.options.map((o) => o.id);
  const out: Variation[] = [];
  const mk = (label: string, fn: (d: StudioState) => void) => {
    const d = structuredClone(state);
    fn(d);
    out.push({ label, state: d, prompt: buildPrompt(d) });
  };
  mk('New lighting', (d) => { d.artDirection.lighting = [pick(r, lighting, state.artDirection.lighting || [])]; });
  mk('New palette', (d) => { d.colours = [pick(r, PALETTES.map((p) => p.id), state.colours)]; d.customColours = []; });
  mk('New composition', (d) => { d.artDirection.composition = [pick(r, comp, state.artDirection.composition || [])]; });
  mk('New mood', (d) => { d.prompt.moods = [pick(r, MOODS, state.prompt.moods)]; d.prompt.customMood = ''; });
  return out;
}
