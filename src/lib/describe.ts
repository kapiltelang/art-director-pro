import type { Suggestion } from '../types';
import { STYLES } from '../data/styles';
import { ARTISTS } from '../data/artists';
import { MATERIALS } from '../data/materials';
import { PALETTES } from '../data/colours';
import { AD_CATEGORIES } from '../data/artDirection';
import { ASPECTS, MOODS } from '../data/promptOptions';
import { uid } from './state';

export interface DescribeResult {
  prompts: string[];
  subject: string;
  aspect: string;
  suggestions: Suggestion[];
}

const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ');

/** Split Midjourney /describe output (numbered 1–4, emoji numbers or blank lines) into individual prompts. */
export function splitDescribe(text: string): string[] {
  const t = text.replace(/\r/g, '').replace(/[1-4]\uFE0F?\u20E3/g, '\n§').replace(/^\s*[1-4][.)]\s+/gm, '§');
  const parts = t.includes('§') ? t.split('§') : t.split(/\n\s*\n/);
  return parts.map((p) => p.replace(/\s+/g, ' ').trim()).filter((p) => p.length > 8);
}

const sug = (category: string, text: string, reason: string, apply: Suggestion['apply']): Suggestion => ({ id: uid('desc'), category, text, reason, status: 'pending', source: 'describe', apply });

/** Map /describe text onto the studio as pending suggestions (nothing changes until approved). */
export function mapDescribe(text: string): DescribeResult {
  const prompts = splitDescribe(text);
  const joined = norm(prompts.join(' '));
  const first = prompts[0] || '';
  const ar = first.match(/--ar\s+(\d+:\d+)/) || text.match(/--ar\s+(\d+:\d+)/);
  const aspect = ar && ASPECTS.some((a) => a.id === ar[1]) ? ar[1] : '';
  const subject = first.replace(/--\w+(\s+[^\s-][^\s]*)?/g, '').split(/,|\bin the style of\b|\binspired by\b/i)[0].trim().replace(/\.$/, '');
  const out: Suggestion[] = [];
  const seen = new Set<string>();
  const add = (s: Suggestion) => { const k = s.text.toLowerCase(); if (!seen.has(k)) { seen.add(k); out.push(s); } };

  if (subject) add(sug('subject', subject, 'Opening phrase of the first /describe prompt', { kind: 'subject', value: subject }));
  for (const a of ARTISTS) {
    const name = norm(a.name || a.label);
    const last = name.split(' ').pop() || name;
    if (joined.includes(name) || (last.length > 4 && new RegExp(`\\b${last}\\b`).test(joined))) add(sug('artists', a.label, 'Named in /describe', { kind: 'artist', id: a.id }));
  }
  for (const st of STYLES) {
    const l = norm(st.label.replace(/-inspired| inspired/i, ''));
    const words = [l, ...(st.tags || []).filter((t) => t.length > 5 && !/^(western|contemporary)$/.test(t)).map(norm)];
    if (words.some((w) => w.length > 3 && new RegExp(`\\b${w}\\b`).test(joined))) add(sug('styles', st.label, 'Style keywords found in /describe', { kind: 'style', id: st.id }));
  }
  for (const m of MATERIALS) {
    const l = norm(m.label);
    if (new RegExp(`\\b${l}\\b`).test(joined)) add(sug('materials', m.label, 'Medium mentioned in /describe', { kind: 'material', id: m.id }));
  }
  const colourWords = ['teal', 'orange', 'gold', 'pastel', 'neon', 'monochrome', 'sepia', 'jewel', 'earth', 'ocean', 'sunset', 'pink', 'black and white'];
  for (const p of PALETTES) {
    const l = norm(p.label);
    if (joined.includes(l) || colourWords.some((c) => l.includes(c) && joined.includes(c) && joined.includes(l.split(' ')[0]))) add(sug('colours', p.label, 'Colour words in /describe', { kind: 'palette', id: p.id }));
  }
  for (const mood of MOODS) if (new RegExp(`\\b${mood}\\b`).test(joined)) add(sug('mood', mood, 'Mood word in /describe', { kind: 'mood', value: mood }));
  const light = AD_CATEGORIES.find((c) => c.id === 'lighting')!;
  const LIGHT_KEYS: Record<string, string[]> = { 'light.golden': ['golden hour', 'warm sunlight'], 'light.chiaroscuro': ['chiaroscuro', 'dramatic shadows'], 'light.neon': ['neon'], 'light.volumetric': ['volumetric', 'god rays', 'light rays'], 'light.moon': ['moonlight', 'moonlit'], 'light.candle': ['candlelight', 'candle lit'], 'light.soft': ['soft light', 'diffused'], 'light.rim': ['rim light', 'backlit', 'backlighting'], 'light.silhouette': ['silhouette'] };
  for (const o of light.options) if ((LIGHT_KEYS[o.id] || []).some((k) => joined.includes(k))) add(sug('lighting', o.label, 'Lighting described in /describe', { kind: 'ad', cat: 'lighting', id: o.id }));
  if (aspect) add(sug('aspect', aspect, 'Aspect ratio from /describe', { kind: 'aspect', value: aspect }));
  return { prompts, subject, aspect, suggestions: out };
}
