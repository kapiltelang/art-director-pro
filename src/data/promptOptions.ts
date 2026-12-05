import type { Engine } from '../types';

export const ENGINES: { id: Engine; label: string; note: string }[] = [
  { id: 'universal', label: 'Universal', note: 'Plain descriptive prose that works in any generator.' },
  { id: 'midjourney', label: 'Midjourney', note: 'Compact prompt followed by Midjourney parameters (--ar, --raw, --sref, --no …).' },
  { id: 'chatgpt', label: 'ChatGPT Image', note: 'Conversational instruction; optional structured brief of short paragraphs.' },
  { id: 'grok', label: 'Grok Imagine', note: 'Concise natural-language description led by the frame shape.' },
  { id: 'flux', label: 'Flux 2', note: 'Positive phrasing only (negatives are rewritten or dropped) and hex colours tied to parts of the scene.' },
];

export interface Aspect {
  id: string;
  w: number;
  h: number;
  label: string;
  words: string; // used for ChatGPT / Grok / Universal / Flux
}

export const ASPECTS: Aspect[] = [
  { id: '9:16', w: 9, h: 16, label: 'Reel / Story', words: 'tall vertical 9:16' },
  { id: '4:5', w: 4, h: 5, label: 'Feed portrait', words: 'vertical 4:5 portrait' },
  { id: '1:1', w: 1, h: 1, label: 'Square', words: 'square 1:1' },
  { id: '2:3', w: 2, h: 3, label: 'Portrait', words: 'vertical 2:3 portrait' },
  { id: '3:2', w: 3, h: 2, label: 'Classic', words: 'horizontal 3:2 landscape' },
  { id: '4:3', w: 4, h: 3, label: 'Standard', words: 'horizontal 4:3' },
  { id: '16:9', w: 16, h: 9, label: 'Widescreen', words: 'wide 16:9 landscape' },
  { id: '21:9', w: 21, h: 9, label: 'Cinematic', words: 'ultra-wide 21:9 cinematic' },
];
export const DEFAULT_ASPECT = '9:16';

export const MOODS = [
  'serene', 'mysterious', 'euphoric', 'melancholic', 'dramatic', 'whimsical', 'ominous', 'nostalgic',
  'romantic', 'epic', 'dreamy', 'energetic', 'contemplative', 'playful', 'eerie', 'majestic',
  'festive', 'sacred', 'tender', 'triumphant',
];

export const NEGATIVE_PRESETS = [
  'text', 'watermark', 'signature', 'logo', 'blurry details', 'low resolution', 'extra fingers', 'distorted anatomy',
  'oversaturated colours', 'frame or border', 'cropped subject', 'duplicate subjects', 'jpeg artefacts', 'plastic skin',
];

/** Flux and other negation-blind engines: rewrite common negatives as positive instructions. Unknown ones are dropped. */
export const POSITIVE_REWRITES: Record<string, string> = {
  text: 'clean surfaces free of lettering',
  watermark: 'a clean, unmarked image',
  signature: 'a clean, unmarked image',
  logo: 'unbranded surfaces',
  'blurry details': 'crisp, sharply resolved details',
  'low resolution': 'high-resolution fine detail',
  'extra fingers': 'anatomically correct hands with five fingers each',
  'distorted anatomy': 'natural, accurate anatomy',
  'oversaturated colours': 'balanced, natural colour saturation',
  'frame or border': 'a full-bleed composition that runs edge to edge',
  'cropped subject': 'the whole subject comfortably inside the frame',
  'duplicate subjects': 'a single instance of the main subject',
  'jpeg artefacts': 'clean, artefact-free rendering',
  'plastic skin': 'natural skin texture with visible pores',
  // common free-text spellings
  blurry: 'crisp, sharply resolved details',
  blur: 'crisp, sharply resolved details',
  cropped: 'the whole subject comfortably inside the frame',
  lettering: 'clean surfaces free of lettering',
  words: 'clean surfaces free of lettering',
  logos: 'unbranded surfaces',
  'bad anatomy': 'natural, accurate anatomy',
  'deformed hands': 'anatomically correct hands with five fingers each',
  'extra limbs': 'natural, accurate anatomy',
  noise: 'clean, artefact-free rendering',
  oversaturated: 'balanced, natural colour saturation',
  border: 'a full-bleed composition that runs edge to edge',
  frame: 'a full-bleed composition that runs edge to edge',
};

/** Midjourney versions offered (verified Dec 2026: V8.2 is the default model). */
export const MJ_VERSIONS: { id: string; label: string; niji: boolean; hd: boolean }[] = [
  { id: '8.2', label: 'V8.2 (default)', niji: false, hd: true },
  { id: '8.1', label: 'V8.1', niji: false, hd: true },
  { id: '7', label: 'V7', niji: false, hd: false },
  { id: 'niji 7', label: 'Niji 7', niji: true, hd: false },
  { id: 'niji 8', label: 'Niji 8', niji: true, hd: true },
];
export const MJ_DEFAULT_VERSION = '8.2';
export const MJ_DEFAULT_STYLIZE = 100;
export const MJ_DEFAULT_SW = 100;
