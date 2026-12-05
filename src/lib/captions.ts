import type { StudioState } from '../types';
import { STYLE_INDEX } from '../data/styles';
import { MATERIAL_INDEX } from '../data/materials';
import { PALETTE_INDEX } from '../data/colours';
import { MOTIF_INDEX } from '../data/motifs';
import { REGION_INDEX } from '../data/regions';
import { ENGINES } from '../data/promptOptions';
import { cap, cleanFragment, listJoin, splitList } from './text';

export const IG_MAX_TAGS = 5;
export const X_LIMIT = 280;

export interface SocialSettings {
  igHandle: string;
  xHandle: string;
}

/** Hashtag from a phrase: #CamelCase, ASCII letters/digits only. */
export function toHashtag(s: string): string {
  const base = s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9 ]+/gi, ' ').trim();
  if (!base) return '';
  return '#' + base.split(/\s+/).map((w) => w[0].toUpperCase() + w.slice(1)).join('');
}

/** Candidate hashtags derived only from the user's own selections (no network). */
export function hashtagCandidates(state: StudioState): string[] {
  const out: string[] = [];
  const add = (t: string) => { const h = toHashtag(t); if (h && h.length > 2 && !out.some((x) => x.toLowerCase() === h.toLowerCase())) out.push(h); };
  for (const id of state.styles) { const st = STYLE_INDEX[id]; if (st) add(st.label.replace(/-inspired|Inspired/g, '')); }
  for (const f of state.fusion.finalized ? state.fusion.items : []) add(f.name);
  for (const id of state.motifs) { const m = MOTIF_INDEX[id]; if (m) add(m.label); }
  for (const id of state.materials) { const m = MATERIAL_INDEX[id]; if (m) add(m.label); }
  const regions = new Set(state.styles.map((id) => STYLE_INDEX[id]?.region).filter((r): r is string => !!r && r !== 'western' && r !== 'contemporary'));
  for (const r of regions) add(`${REGION_INDEX[r]?.label.split(/[ &]/)[0]} art`);
  for (const id of state.colours) { const p = PALETTE_INDEX[id]; if (p) add(p.label); }
  const engine = ENGINES.find((e) => e.id === state.prompt.engine);
  if (engine && engine.id !== 'universal') add(engine.label.replace(' Image', ''));
  for (const t of ['AI art', 'Digital art', 'Generative art', 'AI artist', 'Art direction']) add(t);
  return out;
}

export function parseTags(s: string): string[] {
  return splitList(s.replace(/#/g, ' #').replace(/\s+/g, ',')).map((t) => toHashtag(t.replace(/^#/, ''))).filter(Boolean);
}

/** Final hashtag list, de-duplicated and hard-capped at Instagram's 5. */
export function selectedHashtags(state: StudioState, max = IG_MAX_TAGS): string[] {
  const all = [...state.social.hashtags, ...parseTags(state.social.customTags)];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const t of all) {
    const k = t.toLowerCase();
    if (seen.has(k)) continue;
    seen.add(k);
    out.push(t);
    if (out.length >= max) break;
  }
  return out;
}

/** Toggle a hashtag; refuses to add a sixth (returns false). */
export function toggleHashtag(state: StudioState, tag: string): boolean {
  const list = state.social.hashtags;
  const i = list.findIndex((t) => t.toLowerCase() === tag.toLowerCase());
  if (i >= 0) { list.splice(i, 1); return true; }
  if (selectedHashtags(state).length >= IG_MAX_TAGS) return false;
  list.push(tag);
  return true;
}

/** Weighted length like X: most Latin text counts 1, emoji/CJK and other wide characters count 2, URLs count 23. */
export function xLength(s: string): number {
  let n = 0;
  const withoutUrls = s.replace(/https?:\/\/\S+/g, () => { n += 23; return ''; });
  for (const ch of withoutUrls) {
    const cp = ch.codePointAt(0) || 0;
    n += cp <= 0x10ff || (cp >= 0x2000 && cp <= 0x200d) || (cp >= 0x2010 && cp <= 0x201f) || (cp >= 0x2032 && cp <= 0x2037) ? 1 : 2;
  }
  return n;
}

function subjectLine(state: StudioState): string {
  const main = cleanFragment(state.subject.main);
  const styles = state.fusion.finalized && state.fusion.items.length ? state.fusion.items.map((f) => f.name) : state.styles.map((id) => STYLE_INDEX[id]?.label).filter(Boolean) as string[];
  const st = styles.slice(0, 3).join(' × ');
  if (main && st) return `${cap(main)}, reimagined through ${st}.`;
  if (main) return `${cap(main)}.`;
  if (st) return `A study in ${st}.`;
  return '';
}

function feelLine(state: StudioState): string {
  const moods = state.prompt.moods.slice(0, 2);
  const pal = state.colours.map((id) => PALETTE_INDEX[id]?.label).filter(Boolean).slice(0, 1) as string[];
  if (!moods.length && !pal.length) return '';
  return cap(`${moods.length ? listJoin(moods) : ''}${moods.length && pal.length ? ', in ' : pal.length ? 'In ' : ''}${pal.length ? `${pal[0]} tones` : ''}.`);
}

function careLine(state: StudioState): string {
  const careful = state.styles.map((id) => STYLE_INDEX[id]).filter((s) => s?.care).map((s) => s!.label.replace(/-inspired| Inspired/g, ''));
  if (!careful.length) return '';
  return `Visual language inspired by ${listJoin(careful.slice(0, 2))}, with respect and gratitude to the artists and communities who carry these traditions.`;
}

function disclosure(state: StudioState): string {
  const eng = ENGINES.find((e) => e.id === state.prompt.engine);
  const tool = eng && eng.id !== 'universal' ? ` with ${eng.label}` : '';
  return `AI-generated${tool} · art direction and curation by me.`;
}

export function buildInstagram(state: StudioState, settings: SocialSettings): string {
  const lines = [subjectLine(state), feelLine(state), cleanFragment(state.social.igNote), careLine(state)].filter(Boolean);
  lines.push('Which detail caught your eye first? 👇');
  if (state.social.disclosure) lines.push(disclosure(state));
  if (state.social.credit && settings.igHandle.trim()) lines.push(`Follow ${normaliseHandle(settings.igHandle)} for more.`);
  const tags = selectedHashtags(state);
  return [lines.join('\n'), tags.join(' ')].filter(Boolean).join('\n\n');
}

export function normaliseHandle(h: string): string {
  const t = h.trim().replace(/^@+/, '');
  return t ? `@${t}` : '';
}

/** X post auto-fitted to 280 weighted characters: drops the least important pieces first. */
export function buildX(state: StudioState, settings: SocialSettings): string {
  const tags = selectedHashtags(state, 2);
  const pieces = {
    subject: subjectLine(state),
    note: cleanFragment(state.social.xNote),
    feel: feelLine(state),
    disclosure: state.social.disclosure ? '#AIart' : '',
    handle: state.social.credit && settings.xHandle.trim() ? normaliseHandle(settings.xHandle) : '',
  };
  const compose = (p: typeof pieces, t: string[]) => {
    const tagLine = [...(p.disclosure ? [p.disclosure] : []), ...t.filter((x) => x.toLowerCase() !== '#aiart')].join(' ');
    return [p.subject, p.note, p.feel, [p.handle, tagLine].filter(Boolean).join(' ')].filter(Boolean).join('\n\n');
  };
  let text = compose(pieces, tags);
  const order: (keyof typeof pieces)[] = ['feel', 'handle'];
  let t = [...tags];
  while (xLength(text) > X_LIMIT && t.length) { t = t.slice(0, -1); text = compose(pieces, t); }
  for (const k of order) { if (xLength(text) <= X_LIMIT) break; pieces[k] = ''; text = compose(pieces, t); }
  if (xLength(text) > X_LIMIT) {
    // Trim the longest free-text piece with an ellipsis until it fits.
    while (xLength(text) > X_LIMIT) {
      const key: 'note' | 'subject' = pieces.note.length > pieces.subject.length ? 'note' : 'subject';
      if (pieces[key].length <= 12) break;
      pieces[key] = pieces[key].slice(0, -12).replace(/[\s,.;:…]+$/, '') + '…';
      text = compose(pieces, t);
    }
    if (xLength(text) > X_LIMIT) { pieces.note = ''; text = compose(pieces, t); }
  }
  return text;
}
