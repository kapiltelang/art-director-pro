import type { StudioState } from '../types';
import { STYLE_INDEX } from '../data/styles';
import { validateFusion } from './fusion';
import { buildPrompt, negativeList, positiveRewrites } from './prompt';

export interface Check {
  level: 'warn' | 'tip' | 'ok';
  text: string;
  tab?: string;
}

const CLASHES: [RegExp, RegExp, string][] = [
  [/minimalism/, /baroque|rococo|psychedelic|maximal|balinese|gond/, 'Minimalism fights with highly ornamented styles: pick one direction, or use Fusion to make one an accent.'],
  [/photo|film35|medium|macro|longexp/, /animecel|superflat|watercolorillo/, 'Photographic materials clash with flat cartoon styles.'],
  [/cyberpunk|synthwave|vaporwave/, /renaissance|gongbi|nihonga|byzantine/, 'Retro-futurist and classical devotional styles pull in opposite directions; consider Fusion with clear weights.'],
  [/sumie|minimalism/, /popart|chicha|psychedelic/, 'Quiet ink or minimal styles clash with loud pop palettes.'],
];

const SOUP = /\b(8k|4k|16k|masterpiece|best quality|trending on artstation|ultra detailed|hyper ?realistic|award[- ]winning|octane render|unreal engine)\b/gi;

/** Rule-based prompt checker: keyword soup, clashes, overload, engine-specific gotchas. */
export function checkPrompt(state: StudioState): Check[] {
  const out: Check[] = [];
  const nStyles = state.styles.length + state.customStyles.length;
  const prompt = buildPrompt(state);
  if (!prompt) return [{ level: 'tip', text: 'Add a subject or pick a few thumbnails to start.', tab: 'subject' }];
  if (!state.subject.main.trim()) out.push({ level: 'warn', text: 'No main subject yet: engines guess wildly without one.', tab: 'subject' });
  if (nStyles > 5 && !state.fusion.finalized) out.push({ level: 'warn', text: `${nStyles} styles selected. More than 5 muddies the result; keep 1–3, or weight them in Fusion.`, tab: 'styles' });
  else if (nStyles > 3 && !state.fusion.finalized) out.push({ level: 'tip', text: `${nStyles} styles: consider Fusion so one clearly leads.`, tab: 'fusion' });
  if (state.fusion.items.length && !state.fusion.finalized) out.push({ level: 'tip', text: validateFusion(state.fusion.items).ok ? 'Your fusion is ready but not finalized, so it is not in the prompt yet.' : 'Fusion weights must total 100% before it can be finalized.', tab: 'fusion' });
  const keys = [...state.styles, ...state.materials].map((id) => id.replace(/^(style|mat)\./, '')).join(' ');
  for (const [a, b, msg] of CLASHES) if (a.test(keys) && b.test(keys)) out.push({ level: 'warn', text: msg, tab: 'styles' });
  if (state.colours.length + state.customColours.length > 2) out.push({ level: 'tip', text: 'More than two palettes compete; one strong palette reads better.', tab: 'colours' });
  if (state.colours.includes('pal.monochrome') && state.colours.length > 1) out.push({ level: 'warn', text: 'Monochrome plus another colour palette contradicts itself.', tab: 'colours' });
  const free = [state.subject.main, state.subject.details, state.prompt.additional].join(' ');
  const soup = free.match(SOUP);
  if (soup && soup.length) out.push({ level: 'warn', text: `Keyword soup detected (${Array.from(new Set(soup.map((s) => s.toLowerCase()))).join(', ')}). Modern engines prefer plain descriptive sentences.`, tab: 'subject' });
  const commas = (state.subject.main.match(/,/g) || []).length;
  if (commas > 6) out.push({ level: 'tip', text: 'Your subject is a long comma list; write it as one or two sentences.', tab: 'subject' });
  const words = prompt.split(/\s+/).length;
  if (state.prompt.engine === 'midjourney' && words > 90) out.push({ level: 'tip', text: `${words} words is long for Midjourney; the later words get little weight.` });
  if (words > 260) out.push({ level: 'tip', text: `${words} words: consider trimming Art Direction picks.`, tab: 'direction' });
  if (state.prompt.engine === 'flux') {
    const { dropped } = positiveRewrites(negativeList(state));
    if (dropped.length) out.push({ level: 'tip', text: `Flux ignores negatives, so these were left out: ${dropped.join(', ')}. Describe what you want instead.` });
  }
  if (state.prompt.engine === 'midjourney') {
    if (/niji/.test(state.prompt.mj.version) && state.prompt.mj.raw) out.push({ level: 'tip', text: 'Raw is not added for Niji models.' });
    if (state.prompt.mj.hd && state.prompt.mj.version === '7') out.push({ level: 'tip', text: 'HD mode is for V8.1, V8.2 and Niji 8; it is left out for V7.' });
    if (state.prompt.mj.sref.trim() && !/--sref/.test(prompt)) out.push({ level: 'warn', text: 'The --sref value is not a style code, “random” or an image URL, so it was left out.' });
  }
  const care = state.styles.map((id) => STYLE_INDEX[id]).filter((s) => s?.care);
  if (care.length) out.push({ level: 'tip', text: `${care.map((s) => s!.label).join(', ')}: community-held traditions. The prompt says “in the manner of” and avoids sacred symbols; credit the tradition when you post.` });
  if (!out.some((c) => c.level === 'warn')) out.unshift({ level: 'ok', text: 'Looks clean: no clashes or keyword soup found.' });
  return out;
}
