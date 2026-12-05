import type { Engine } from '../types';

export const ENGINES: { id: Engine; label: string; note: string }[] = [
  { id: 'universal', label: 'Universal', note: 'Plain descriptive prose that works in any generator.' },
  { id: 'midjourney', label: 'Midjourney', note: 'Descriptive prompt followed by --ar, --no, --stylize, --v parameters.' },
  { id: 'chatgpt', label: 'ChatGPT Image', note: 'Conversational instruction; aspect and exclusions written as sentences.' },
  { id: 'grok', label: 'Grok Imagine', note: 'Concise natural-language description led by the frame shape.' },
];

export interface Aspect {
  id: string;
  w: number;
  h: number;
  label: string;
  words: string; // used for ChatGPT / Grok / Universal
}

export const ASPECTS: Aspect[] = [
  { id: '1:1', w: 1, h: 1, label: 'Square', words: 'square 1:1' },
  { id: '4:5', w: 4, h: 5, label: 'IG Portrait', words: 'vertical 4:5 portrait' },
  { id: '9:16', w: 9, h: 16, label: 'Reels / Story', words: 'tall vertical 9:16' },
  { id: '2:3', w: 2, h: 3, label: 'Portrait', words: 'vertical 2:3 portrait' },
  { id: '3:2', w: 3, h: 2, label: 'Classic', words: 'horizontal 3:2 landscape' },
  { id: '4:3', w: 4, h: 3, label: 'Standard', words: 'horizontal 4:3' },
  { id: '16:9', w: 16, h: 9, label: 'Widescreen', words: 'wide 16:9 landscape' },
  { id: '21:9', w: 21, h: 9, label: 'Cinematic', words: 'ultra-wide 21:9 cinematic' },
];

export const MOODS = [
  'serene', 'mysterious', 'euphoric', 'melancholic', 'dramatic', 'whimsical', 'ominous', 'nostalgic',
  'romantic', 'epic', 'dreamy', 'energetic', 'contemplative', 'playful', 'eerie', 'majestic',
];

export const NEGATIVE_PRESETS = [
  'text', 'watermark', 'signature', 'logo', 'blurry details', 'low resolution', 'extra fingers', 'distorted anatomy',
  'oversaturated colours', 'frame or border', 'cropped subject', 'duplicate subjects', 'jpeg artefacts', 'plastic skin',
];

export const MJ_VERSIONS = ['7', '6.1', 'niji 6'];
export const MJ_DEFAULT_STYLIZE = 100;
