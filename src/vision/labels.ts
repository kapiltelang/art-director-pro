// Zero-shot label set for the on-device vision model, built from the app's own catalogue.
import { STYLES } from '../data/styles';
import { MATERIALS } from '../data/materials';
import { AD_CATEGORIES } from '../data/artDirection';
import { MOODS } from '../data/promptOptions';

export type VisionCat = 'kind' | 'style' | 'medium' | 'lighting' | 'mood' | 'composition' | 'subject';

export interface VisionLabel {
  cat: VisionCat;
  /** Catalogue id (style./mat./light./comp.) or a plain value. */
  id: string;
  label: string;
  prompts: string[];
}

export const VISION_MODEL = 'Xenova/clip-vit-base-patch32';
export const VISION_DTYPE = 'q4';

const KINDS: [string, string, string[]][] = [
  ['photo', 'Photograph', ['a photograph', 'a real photo taken with a camera']],
  ['painting', 'Traditional painting', ['a traditional painting', 'a hand-painted artwork on canvas or paper']],
  ['digital', 'Digital painting', ['a digital painting', 'digital concept art']],
  ['render', '3D render', ['a 3D render', 'a computer-generated 3D image']],
  ['anime', 'Anime / cartoon', ['an anime illustration', 'a cartoon drawing']],
  ['drawing', 'Drawing / sketch', ['a pencil or ink drawing', 'a sketch']],
  ['graphic', 'Graphic design / poster', ['a graphic design poster', 'flat vector graphic art']],
  ['pattern', 'Pattern / textile', ['a decorative repeating pattern', 'a textile design']],
];

const SUBJECTS: string[] = [
  'a portrait of a woman', 'a portrait of a man', 'a child', 'an elderly person', 'a group of people', 'a crowd at a festival', 'a dancer', 'a musician',
  'a cat', 'a dog', 'a tiger', 'a lion', 'a horse', 'an elephant', 'a bird', 'a peacock', 'an owl', 'fish', 'a dragon', 'a mythical creature', 'a butterfly',
  'flowers', 'a single flower', 'a tree', 'a forest', 'mountains', 'the ocean and waves', 'a lake', 'a river', 'a desert', 'a beach', 'a waterfall', 'snow and winter',
  'a field of grass', 'a garden', 'the night sky with stars', 'the moon', 'a sunset', 'clouds', 'a cityscape', 'a street', 'a building', 'a temple or palace', 'a bridge',
  'an interior room', 'a still life with fruit', 'food on a table', 'a car', 'a train', 'a boat', 'an aircraft', 'a robot', 'an astronaut', 'a spaceship', 'a futuristic city',
  'abstract shapes', 'geometric pattern', 'a human brain', 'a skull', 'a mask', 'a book', 'a musical instrument', 'jewellery', 'a bottle or product', 'a house', 'a village',
  'a market', 'boats on water', 'a lantern', 'fireworks',
];

function build(): VisionLabel[] {
  const out: VisionLabel[] = [];
  for (const [id, label, prompts] of KINDS) out.push({ cat: 'kind', id, label, prompts });
  for (const s of STYLES) {
    const name = (s.name || s.label).replace(/-inspired/i, '').trim();
    out.push({ cat: 'style', id: s.id, label: s.label, prompts: [`an artwork in the style of ${name}`, `a ${name} image`, `an image with ${s.phrase}`] });
  }
  for (const m of MATERIALS) out.push({ cat: 'medium', id: m.id, label: m.label, prompts: [`an image made with ${m.label.toLowerCase()}`, `an image in ${m.phrase}`] });
  const light = AD_CATEGORIES.find((c) => c.id === 'lighting')!.options;
  for (const o of light) out.push({ cat: 'lighting', id: o.id, label: o.label, prompts: [`an image ${o.phrase}`, `${o.label.toLowerCase()} lighting`] });
  const comp = AD_CATEGORIES.find((c) => c.id === 'composition')!.options;
  for (const o of comp) out.push({ cat: 'composition', id: o.id, label: o.label, prompts: [`an image ${o.phrase}`] });
  for (const m of MOODS) out.push({ cat: 'mood', id: m, label: m, prompts: [`a ${m} image`, `an artwork with a ${m} mood`] });
  for (const s of SUBJECTS) out.push({ cat: 'subject', id: s, label: s.replace(/^(a|an|the)\s+/, ''), prompts: [`a photo of ${s}`, `a painting of ${s}`, `an image of ${s}`] });
  return out;
}

export const VISION_LABELS: VisionLabel[] = build();
