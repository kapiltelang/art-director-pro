import type { StudioState } from '../types';
import { STYLES } from '../data/styles';
import { PALETTES } from '../data/colours';
import { MATERIALS } from '../data/materials';
import { AD_CATEGORIES } from '../data/artDirection';
import { MOODS } from '../data/promptOptions';
import { rng } from '../thumbs/svg';

export const SUBJECTS = [
  ['A lighthouse keeper reading by lamplight', 'on a storm-battered island'],
  ['A fox curled asleep in fresh snow', 'beneath birch trees at dawn'],
  ['A street musician playing a battered violin', 'in a rain-washed old town square'],
  ['A giant koi swimming through clouds', 'above a sleeping mountain village'],
  ['A grandmother braiding a child’s hair', 'on a sunlit porch'],
  ['A floating market at sunrise', 'on a misty river'],
  ['A cyclist carrying a basket of flowers', 'down a steep coastal lane'],
  ['An astronaut tending a tiny greenhouse', 'on the surface of the moon'],
  ['A whale breaching beside a fishing boat', 'under a pastel evening sky'],
  ['A night train crossing a high viaduct', 'over a forested valley'],
  ['A dancer suspended mid-leap', 'in an empty concert hall'],
  ['A cat watching rain from a café window', 'in a narrow city street'],
  ['A herd of horses running along the surf', 'on a wild beach'],
  ['A tea seller pouring a long stream of tea', 'at a busy railway platform'],
  ['A child launching a paper boat', 'into a monsoon puddle'],
  ['A desert caravan resting by an oasis', 'under a sky full of stars'],
  ['A beekeeper surrounded by golden bees', 'in a lavender field'],
  ['An old bookshop overflowing with books', 'on a snowy evening'],
] as const;

/** Random but sensible starting point, from every region of the catalogue. */
export function inspire(d: StudioState, seed = String(Date.now())) {
  const r = rng(seed);
  const pick = <T,>(l: readonly T[]) => l[Math.floor(r() * l.length)];
  const [main, setting] = pick(SUBJECTS);
  d.subject = { main, details: '', setting };
  d.styles = [pick(STYLES).id];
  d.customStyles = [];
  d.colours = [pick(PALETTES).id];
  d.customColours = [];
  d.materials = [pick(MATERIALS).id];
  d.customMaterials = [];
  d.artists = [];
  d.motifs = [];
  d.customMotifs = [];
  d.fusion = { items: [], finalized: false, mode: 'equal' };
  const cat = (id: string) => AD_CATEGORIES.find((c) => c.id === id)!.options;
  d.artDirection = { lighting: [pick(cat('lighting')).id], composition: [pick(cat('composition')).id] };
  d.adCustom = {};
  d.prompt.moods = [pick(MOODS)];
}

/** A random-but-pleasant subject for "Surprise me" (seeded so tests can pin it). */
export function surpriseSubject(seed = String(Date.now())): { main: string; setting: string } {
  const r = rng(seed);
  const [main, setting] = SUBJECTS[Math.floor(r() * SUBJECTS.length)];
  return { main, setting };
}
