import type { Engine, StudioState } from '../types';
import { AD_CATEGORIES, AD_OPTION_INDEX } from '../data/artDirection';
import { ARTIST_INDEX } from '../data/artists';
import { STYLE_INDEX } from '../data/styles';
import { MATERIAL_INDEX } from '../data/materials';
import { PALETTE_INDEX } from '../data/colours';
import { ASPECTS, ENGINES, MJ_DEFAULT_STYLIZE, MJ_DEFAULT_SW, MJ_VERSIONS, POSITIVE_REWRITES } from '../data/promptOptions';
import { MOTIF_INDEX } from '../data/motifs';
import { validateFusion } from './fusion';
import { cap, cleanFragment, listJoin, lowerLead, richJoin, sentence, splitList, tidy } from './text';

/** Remove any engine parameters a user typed into free text; parameters are controlled by the UI. */
function stripParams(s: string): string {
  return s.replace(/(^|\s)--[a-z]+(\s+(?!--)[^\s,]+)?/gi, ' ').replace(/\s{2,}/g, ' ').trim();
}

const clean = (s: string | undefined | null) => cleanFragment(stripParams(cleanFragment(s)));

function subjectCore(state: StudioState): string {
  const main = clean(state.subject.main);
  const details = clean(state.subject.details);
  const setting = clean(state.subject.setting);
  let core = main;
  if (details) core = core ? `${core}, ${details}` : details;
  if (setting) {
    const prepositional = /^(in|at|on|inside|under|beneath|within|among|amid|above|across|beside|near|by|over|through)\b/i.test(setting);
    const s = prepositional ? lowerLead(setting) : `set in ${lowerLead(setting)}`;
    core = core ? `${core}, ${s}` : `A scene ${s}`;
  }
  return core;
}

function styleSentence(state: StudioState, concise = false): string {
  const f = state.fusion;
  if (f.finalized && validateFusion(f.items).ok) {
    const sorted = [...f.items].sort((a, b) => b.weight - a.weight);
    const fmt = (x: (typeof sorted)[number]) => `${clean(x.name)} at ${x.weight}%`;
    const prim = sorted.filter((x) => x.role === 'primary').map(fmt);
    const sec = sorted.filter((x) => x.role === 'secondary').map(fmt);
    const acc = sorted.filter((x) => x.role === 'accent').map(fmt);
    const parts: string[] = [];
    if (prim.length) parts.push(`${listJoin(prim)} as the dominant style`);
    if (sec.length) parts.push(`${listJoin(sec)} as ${sec.length > 1 ? 'secondary influences' : 'a secondary influence'}`);
    if (acc.length) parts.push(`${listJoin(acc)} as ${acc.length > 1 ? 'subtle accents' : 'a subtle accent'}`);
    const descs = concise ? [] : (sorted.map((x) => STYLE_INDEX[x.id]?.phrase).filter(Boolean) as string[]);
    let s = `A stylistic fusion of ${listJoin(parts)}`;
    if (descs.length) s += `, combining ${richJoin(descs)}`;
    return sentence(s);
  }
  const names: string[] = [];
  const descs: string[] = [];
  for (const id of state.styles) {
    const st = STYLE_INDEX[id];
    if (st) {
      names.push(st.name || st.label);
      descs.push(st.phrase);
    }
  }
  for (const c of state.customStyles) {
    const t = clean(c.text);
    if (t) names.push(t);
  }
  if (!names.length) return '';
  return sentence(`In the style of ${listJoin(names)}${descs.length && !concise ? `, with ${richJoin(descs)}` : ''}`);
}

function artistSentence(state: StudioState, concise = false): string {
  const names: string[] = [];
  const descs: string[] = [];
  for (const id of state.artists) {
    const a = ARTIST_INDEX[id];
    if (a) {
      names.push(a.name || a.label);
      descs.push(a.phrase);
    }
  }
  for (const c of state.customArtists) {
    const t = clean(c.text);
    if (t) names.push(t);
  }
  if (!names.length) return '';
  return sentence(`Inspired by ${listJoin(names)}${descs.length && !concise ? `, evoking ${richJoin(descs)}` : ''}`);
}

function materialSentence(state: StudioState): string {
  const items = [
    ...state.materials.map((id) => MATERIAL_INDEX[id]?.phrase).filter(Boolean),
    ...state.customMaterials.map((c) => clean(c.text)).filter(Boolean),
  ] as string[];
  return items.length ? sentence(`Created with ${richJoin(items)}`) : '';
}

function colourSentence(state: StudioState): string {
  const items = [
    ...state.colours.map((id) => PALETTE_INDEX[id]?.phrase).filter(Boolean),
    ...state.customColours
      .map((c) => clean(c.text))
      .filter(Boolean)
      .map((t) => (/(palette|colou?rs?|tones?|hues?|shades?)\b/i.test(t) ? t : `a palette of ${t}`)),
  ] as string[];
  return items.length ? sentence(`Using ${listJoin(items)}`) : '';
}

const HEX_RE = /^#[0-9a-f]{6}$/i;

/** Flux: tie exact hex values to parts of the scene. Falls back to words when no hex palette is chosen. */
function hexColourSentence(state: StudioState): string {
  const hexes: string[] = [];
  for (const c of state.customColours) for (const h of c.hexes || []) if (HEX_RE.test(h)) hexes.push(h.toLowerCase());
  for (const id of state.colours) for (const h of PALETTE_INDEX[id]?.colors || []) hexes.push(h.toLowerCase());
  const uniq = Array.from(new Set(hexes)).slice(0, 5);
  if (uniq.length < 2) return colourSentence(state);
  const [bg, bg2, subj, acc, acc2] = uniq;
  const parts = [`the background is dominated by ${bg}${bg2 && uniq.length > 3 ? ` and ${bg2}` : ''}`];
  const subject = uniq.length > 3 ? subj : bg2;
  parts.push(`the main subject is rendered in ${subject}`);
  const accents = (uniq.length > 3 ? [acc, acc2] : [subj]).filter(Boolean);
  if (accents.length) parts.push(`with accents of ${listJoin(accents)}`);
  return sentence(cap(parts.join(', ')));
}

function motifSentence(state: StudioState): string {
  const items = [
    ...state.motifs.map((id) => MOTIF_INDEX[id]?.phrase).filter(Boolean),
    ...state.customMotifs.map((c) => clean(c.text)).filter(Boolean),
  ] as string[];
  return items.length ? sentence(`Featuring ${richJoin(items)}`) : '';
}

/** All active phrases for one Art Direction category: chosen options, custom entries, approved suggestions. */
export function adPhrases(state: StudioState, catId: string): string[] {
  const out: string[] = [];
  for (const id of state.artDirection[catId] || []) {
    const hit = AD_OPTION_INDEX[id];
    if (hit) out.push(hit.opt.phrase);
  }
  for (const c of state.adCustom[catId] || []) {
    const t = clean(c.text);
    if (t) out.push(t);
  }
  for (const s of state.suggestions) if (s.status === 'approved' && s.category === catId && !s.apply) {
    const t = clean(s.text);
    if (t) out.push(t);
  }
  return out;
}

function adGroupSentence(state: StudioState, group: 'structure' | 'narrative' | 'surface'): string {
  const parts = AD_CATEGORIES.filter((c) => c.group === group).flatMap((c) => adPhrases(state, c.id));
  return parts.length ? sentence(parts.map((p, i) => (i ? p.replace(/[.]$/, '') : p.replace(/[.]$/, ''))).join(', ')) : '';
}

function constraintSentences(state: StudioState): string[] {
  return adPhrases(state, 'constraints').map((p) => sentence(p));
}

function moodSentence(state: StudioState): string {
  const moods = [...state.prompt.moods, ...splitList(stripParams(state.prompt.customMood))];
  const uniq = Array.from(new Set(moods.map((m) => m.toLowerCase())));
  return uniq.length ? sentence(`The mood is ${listJoin(uniq)}`) : '';
}

function negatives(state: StudioState): string[] {
  const seen = new Set<string>();
  return [...state.prompt.negatives, ...splitList(stripParams(state.prompt.negativeText))].filter((n) => {
    const k = n.toLowerCase();
    if (!n || seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

/** Positive rewrites for negation-blind engines; unknown negatives are dropped (reported in the UI). */
export function positiveRewrites(neg: string[]): { kept: string[]; dropped: string[] } {
  const kept: string[] = [];
  const dropped: string[] = [];
  for (const n of neg) {
    const r = POSITIVE_REWRITES[n.toLowerCase()];
    if (r) { if (!kept.includes(r)) kept.push(r); } else dropped.push(n);
  }
  return { kept, dropped };
}

export function negativeList(state: StudioState): string[] {
  return negatives(state);
}

function additionalSentence(state: StudioState): string {
  const t = tidy(stripParams(state.prompt.additional || '').replace(/[\r\n]+/g, '. '));
  const c = cleanFragment(t);
  return c ? sentence(c) : '';
}

export function aspectWords(id: string): string {
  return ASPECTS.find((a) => a.id === id)?.words || 'square 1:1';
}

/** Keep only valid --sref values: numeric style codes, "random" or http(s) image URLs. */
export function srefTokens(raw: string): string[] {
  return raw.split(/[\s,]+/).map((t) => t.trim()).filter((t) => /^\d{1,12}$/.test(t) || /^random$/i.test(t) || /^https?:\/\/\S+$/i.test(t));
}

export function mjParams(state: StudioState, neg: string[]): string {
  const { mj, aspect, tile } = state.prompt;
  const ver = MJ_VERSIONS.find((v) => v.id === mj.version) || MJ_VERSIONS[0];
  const p: string[] = [];
  if (aspect) p.push(`--ar ${aspect}`);
  if (mj.stylize !== MJ_DEFAULT_STYLIZE) p.push(`--stylize ${mj.stylize}`);
  if (mj.chaos > 0) p.push(`--chaos ${mj.chaos}`);
  if (mj.weird > 0) p.push(`--weird ${mj.weird}`);
  if (mj.exp > 0) p.push(`--exp ${mj.exp}`);
  const sref = srefTokens(mj.sref);
  if (sref.length) {
    p.push(`--sref ${sref.join(' ')}`);
    if (mj.sw !== MJ_DEFAULT_SW) p.push(`--sw ${mj.sw}`);
  }
  if (mj.p) {
    const code = mj.pCode.trim().split(/[\s,]+/).filter((c) => /^[a-z0-9]{1,24}$/i.test(c));
    p.push(code.length ? `--p ${code.join(' ')}` : '--p');
  }
  const seed = mj.seed.trim();
  if (/^\d{1,10}$/.test(seed) && Number(seed) <= 4294967295) p.push(`--seed ${seed}`);
  if (mj.raw && !ver.niji) p.push('--raw');
  if (mj.hd && ver.hd) p.push('--hd');
  if (tile) p.push('--tile');
  p.push(ver.niji ? `--niji ${ver.id.replace(/\D+/g, '')}` : `--v ${ver.id}`);
  if (neg.length) p.push(`--no ${neg.join(', ')}`);
  return p.join(' ');
}

function tileSentence(state: StudioState) {
  return state.prompt.tile ? 'Designed as a seamless repeating tile pattern that continues across every edge.' : '';
}

function safeZoneSentence(state: StudioState) {
  return state.prompt.safeZone ? 'Keep the main subject within the central area of the frame, leaving calm space at the top and bottom.' : '';
}

/** Build the final prompt. Output contains only natural-language instructions plus engine parameters. */
export function buildPrompt(state: StudioState, engine: Engine = state.prompt.engine): string {
  const core = subjectCore(state);
  // Midjourney responds best to compact prompts: style and artist names without long descriptors.
  const concise = engine === 'midjourney';
  const style = styleSentence(state, concise);
  const artist = artistSentence(state, concise);
  const material = materialSentence(state);
  const colour = engine === 'flux' ? hexColourSentence(state) : colourSentence(state);
  const motif = motifSentence(state);
  const structure = adGroupSentence(state, 'structure');
  const narrative = adGroupSentence(state, 'narrative');
  const surface = adGroupSentence(state, 'surface');
  const mood = moodSentence(state);
  const cons = constraintSentences(state);
  const extra = additionalSentence(state);
  const tile = tileSentence(state);
  const safe = safeZoneSentence(state);
  const body = [style, artist, material, colour, motif, structure, narrative, surface, mood, ...cons, tile, safe, extra].filter(Boolean);

  if (!core && !body.length) return '';

  const neg = negatives(state);
  const words = aspectWords(state.prompt.aspect);

  if (engine === 'chatgpt' && state.prompt.chatgptBrief) {
    // Structured brief: short label-free paragraphs, one idea each.
    const paras = [
      [core ? `Create an image of ${lowerLead(core)}.` : 'Create an image.', sentence(`Use a ${words} format`)],
      [style, artist, material],
      [colour, surface, motif],
      [structure, narrative, mood],
      [...cons, tile, safe, extra, neg.length ? sentence(`Avoid ${listJoin(neg)}`) : ''],
    ].map((p) => tidy(p.filter(Boolean).join(' '))).filter(Boolean);
    return paras.join('\n\n');
  }

  let lead = '';
  const tail: string[] = [];

  switch (engine) {
    case 'chatgpt':
      lead = core ? `Create an image of ${lowerLead(core)}.` : 'Create an image.';
      tail.push(sentence(`Use a ${words} format`));
      if (neg.length) tail.push(sentence(`Avoid ${listJoin(neg)}`));
      break;
    case 'grok':
      lead = core ? `A ${words} image of ${lowerLead(core)}.` : `A ${words} image.`;
      if (neg.length) tail.push(sentence(`Avoid ${listJoin(neg)}`));
      break;
    case 'flux': {
      lead = core ? sentence(cap(core)) : '';
      tail.push(sentence(`Composed in a ${words} format`));
      const { kept } = positiveRewrites(neg);
      if (kept.length) tail.push(sentence(`Rendered with ${listJoin(kept)}`));
      break;
    }
    case 'midjourney':
      lead = core ? sentence(cap(core)) : '';
      break;
    default:
      lead = core ? sentence(cap(core)) : '';
      tail.push(sentence(`Framed in a ${words} format`));
      if (neg.length) tail.push(sentence(`Avoid ${listJoin(neg)}`));
  }

  let out = tidy([lead, ...body, ...tail].filter(Boolean).join(' '));
  if (engine === 'midjourney') {
    // MJ handles tiling with --tile, so drop the tile sentence there.
    if (tile) out = tidy(out.replace(tile, ''));
    out = tidy(`${out} ${mjParams(state, neg)}`);
  }
  return out;
}

export function buildAll(state: StudioState): Record<Engine, string> {
  return Object.fromEntries(ENGINES.map((e) => [e.id, buildPrompt(state, e.id)])) as Record<Engine, string>;
}
