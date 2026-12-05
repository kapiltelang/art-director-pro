// Turn on-device analysis (pixel stats + optional zero-shot vision + optional caption) into
// pending suggestions and a recreated prompt. Nothing is applied until the user approves.
import type { StudioState, Suggestion } from '../types';
import type { ImageAnalysis } from './imageStats';
import type { Scored } from '../vision/score';
import type { VisionCat } from '../vision/labels';
import { AD_OPTION_INDEX } from '../data/artDirection';
import { PALETTE_INDEX } from '../data/colours';
import { paletteSentenceFromHex } from './colorNames';
import { defaultState, uid } from './state';
import { applySuggestion } from './suggest';
import { buildPrompt } from './prompt';
import { cap } from './text';

const s = (category: string, text: string, reason: string, apply: Suggestion['apply']): Suggestion => ({ id: uid('img'), category, text, reason, status: 'pending', source: 'image', apply });
const pct = (x: number) => `${Math.round(x * 100)}%`;

export interface AnalysisBundle {
  stats: ImageAnalysis;
  vision?: Record<VisionCat, Scored[]>;
  caption?: string;
}

/** Minimum confidence to propose a vision label (softmax within its category). */
export const MIN_CONF: Record<VisionCat, number> = { kind: 0.4, style: 0.2, medium: 0.2, lighting: 0.3, mood: 0.25, composition: 0.35, subject: 0.25 };

/** First sentence of a Florence-2 caption without its stock opener ("In this image we can see …"). */
export function captionSubject(caption: string): string {
  const first = caption.trim().split(/(?<=[.!?])\s+/)[0] || '';
  return first
    .replace(/^(in )?(this|the) (image|picture|photo)( we| i)? (can )?(also )?(see|shows?|is|depicts)\s+/i, '')
    .replace(/^(we|i) can (also )?see\s+/i, '')
    .replace(/^(there (is|are))\s+/i, '')
    .replace(/[.!?]+$/, '')
    .trim();
}

export function analysisSuggestions(b: AnalysisBundle): Suggestion[] {
  const out: Suggestion[] = [];
  const { stats, vision, caption } = b;
  const isPhoto = !!vision && vision.kind[0]?.id === 'photo' && vision.kind[0].score > 0.5;

  // Subject: caption beats CLIP's coarse subject.
  const capSubject = caption ? captionSubject(caption) : '';
  if (capSubject) out.push(s('subject', capSubject, 'Caption from the on-device Florence-2 model', { kind: 'subject', value: cap(capSubject) }));
  if (!capSubject && vision) {
    const top = vision.subject.filter((x) => x.score >= MIN_CONF.subject).slice(0, 2);
    if (top.length) out.push(s('subject', cap(top.map((t) => t.label).join(' with ')), `Zero-shot subject match (${top.map((t) => pct(t.score)).join(', ')})`, { kind: 'subject', value: cap(top[0].label) }));
  }
  if (vision && !isPhoto) {
    for (const st of vision.style.filter((x) => x.score >= MIN_CONF.style).slice(0, 2)) out.push(s('styles', st.label, `Looks like ${st.label} (${pct(st.score)} confidence)`, { kind: 'style', id: st.id }));
  }
  if (vision) {
    for (const m of vision.medium.filter((x) => x.score >= MIN_CONF.medium).slice(0, isPhoto ? 1 : 2)) out.push(s('materials', m.label, `Medium match (${pct(m.score)})`, { kind: 'material', id: m.id }));
    const l = vision.lighting[0];
    if (l && l.score >= MIN_CONF.lighting && AD_OPTION_INDEX[l.id]) out.push(s('lighting', l.label, `Lighting match (${pct(l.score)})`, { kind: 'ad', cat: 'lighting', id: l.id }));
    for (const m of vision.mood.filter((x) => x.score >= MIN_CONF.mood).slice(0, 2)) out.push(s('mood', m.label, `Mood match (${pct(m.score)})`, { kind: 'mood', value: m.id }));
  }
  // Palette from pixels (always available, no model needed).
  const hexes = stats.palette.slice(0, 5).map((p) => p.hex);
  if (hexes.length) out.push(s('colours', paletteSentenceFromHex(hexes), `Dominant colours measured from the pixels (${hexes.join(' ')})`, { kind: 'customColour', value: paletteSentenceFromHex(hexes), hexes }));
  const near = PALETTE_INDEX[stats.nearestPalette];
  if (near) out.push(s('colours', `Closest preset: ${near.label}`, 'Nearest catalogue palette to the measured colours', { kind: 'palette', id: near.id }));
  // Composition from pixel geometry.
  for (const c of stats.composition) if (AD_OPTION_INDEX[c]) out.push(s('composition', AD_OPTION_INDEX[c].opt.label, `Visual weight centre at ${pct(stats.centroid.x)} across, ${pct(stats.centroid.y)} down`, { kind: 'ad', cat: 'composition', id: c }));
  // Lighting hints from tone when the model is not loaded.
  if (!vision) {
    if (stats.brightness < 0.3 && stats.contrast > 0.45) out.push(s('lighting', 'Chiaroscuro', 'Dark image with strong contrast', { kind: 'ad', cat: 'lighting', id: 'light.chiaroscuro' }));
    else if (stats.warmth > 0.2 && stats.brightness > 0.45) out.push(s('lighting', 'Golden Hour', 'Warm, bright tones', { kind: 'ad', cat: 'lighting', id: 'light.golden' }));
    else if (stats.warmth < -0.15) out.push(s('lighting', 'Blue Hour', 'Cool overall colour temperature', { kind: 'ad', cat: 'lighting', id: 'light.blue' }));
    else if (stats.contrast < 0.25) out.push(s('lighting', 'Soft Diffused', 'Low contrast, gentle tones', { kind: 'ad', cat: 'lighting', id: 'light.soft' }));
  }
  out.push(s('aspect', stats.aspect, `Image is ${stats.width}×${stats.height}`, { kind: 'aspect', value: stats.aspect }));
  // Dedupe by text.
  const seen = new Set<string>();
  return out.filter((x) => { const k = `${x.category}|${x.text.toLowerCase()}`; if (seen.has(k)) return false; seen.add(k); return true; });
}

/** A prompt that recreates the analysed image, built only from the suggestions (all of them approved). */
export function recreatePrompt(b: AnalysisBundle, engine: StudioState['prompt']['engine']): string {
  const st = defaultState();
  st.prompt.engine = engine;
  for (const sg of analysisSuggestions(b)) if (!sg.text.startsWith('Closest preset')) applySuggestion(st, sg);
  return buildPrompt(st, engine);
}
