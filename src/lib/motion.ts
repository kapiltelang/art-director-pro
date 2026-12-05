import type { StudioState } from '../types';
import { CAMERAS, ENDINGS, MOVES, PACES, VIDEO_ENGINE_INDEX } from '../data/motion';
import { cap, cleanFragment, listJoin, sentence, splitList, tidy } from './text';

/** Split free text into phrases without stripping "no …" (that would invert the meaning). */
const phrases = (s: string) => {
  const out: string[] = [];
  for (const raw of s.split(/[,;\n]+/)) { const v = cleanFragment(raw); if (v && !out.some((x) => x.toLowerCase() === v.toLowerCase())) out.push(v); }
  return out;
};
const clean = (s: string) => cleanFragment(s.replace(/(^|\s)--[a-z]+(\s+(?!--)[^\s,]+)?/gi, ' '));

/** Turn common negations into positive instructions for engines that ignore "no"/"don't". */
export function positivise(text: string): string {
  return text
    .replace(/\b(no|without|don'?t|do not|never)\s+(camera\s+)?(movement|motion|moving)\b/gi, 'the camera stays still')
    .replace(/\b(no|without)\s+(blur|blurry)\b/gi, 'crisp, sharp detail')
    .replace(/\b(no|without)\s+(morphing|warping|distortion)\b/gi, 'stable, consistent shapes')
    .replace(/\b(no|without)\s+(flicker|flickering)\b/gi, 'steady, even light')
    .replace(/\b(no|without)\s+(text|captions|words)\b/gi, 'clean frames free of lettering')
    .replace(/\b(no|without)\s+(cuts?)\b/gi, 'one continuous shot');
}

export interface MotionOutput {
  prompt: string;
  /** Settings the user picks in the engine's own UI (never pasted into the prompt). */
  settings: string[];
  /** Text for an engine's separate negative box, if it has one. */
  negativeBox: string;
}

function hasContent(state: StudioState) {
  const m = state.motion;
  return m.moves.length > 0 || !!clean(m.customMove) || m.camera !== 'static' || !!m.ending || !!clean(m.customEnding) || !!clean(m.sound);
}

/** Build a video prompt that describes only the change over time, not the still image. */
export function buildMotionPrompt(state: StudioState): MotionOutput {
  const m = state.motion;
  const eng = VIDEO_ENGINE_INDEX[m.engine] || VIDEO_ENGINE_INDEX.mj;
  if (!hasContent(state)) return { prompt: '', settings: [], negativeBox: '' };

  const moves = [...m.moves.map((id) => MOVES.find((x) => x.id === id)?.phrase).filter(Boolean) as string[], ...phrases(clean(m.customMove))];
  const camera = CAMERAS.find((c) => c.id === m.camera)?.phrase || '';
  const pace = PACES.find((p) => p.id === m.pace)?.phrase || '';
  const ending = ENDINGS.find((e) => e.id === m.ending)?.phrase || (clean(m.customEnding) ? `ending ${clean(m.customEnding).replace(/^ending\s+/i, '')}` : '');

  const parts: string[] = [];
  if (moves.length) parts.push(sentence(cap(listJoin(moves))));
  if (camera) parts.push(sentence(cap(camera)));
  if (pace || ending) parts.push(sentence(cap([pace ? `${pace}` : '', ending].filter(Boolean).join(', '))));
  if (m.crop916 && state.prompt.aspect !== '9:16') parts.push('Keep the key action inside the central vertical area so it survives a 9:16 crop.');
  if (eng.audio && clean(m.sound)) parts.push(sentence(`The soundtrack carries ${clean(m.sound).replace(/^(the\s+)?sound(s)?\s+of\s+/i, 'the sound of ')}`));

  let prompt = tidy(parts.join(' '));
  if (eng.positiveOnly) prompt = tidy(positivise(prompt));

  const settings: string[] = [];
  let negativeBox = '';
  if (m.engine === 'mj') {
    const params = [`--motion ${m.mjMotion}`];
    if (m.mjRaw) params.push('--raw');
    if (m.mjLoop) params.push('--loop');
    else if (/^https?:\/\/\S+$/i.test(m.mjEnd.trim())) params.push(`--end ${m.mjEnd.trim()}`);
    if ([1, 2, 4].includes(m.mjBs) && m.mjBs !== 4) params.push(`--bs ${m.mjBs}`);
    prompt = tidy(`${prompt} ${params.join(' ')}`);
    settings.push('Start frame: open your image and choose Animate Manually (in Discord, put the image URL first and add --video).', 'Length: 5s, extendable by 4s up to 21s');
    if (eng.resolutions.includes(m.resolution)) settings.push(`Video resolution: ${m.resolution} (settings panel)`);
  } else {
    settings.push(`Length: ${m.duration}s`, `Resolution: ${m.resolution}`);
    if (state.prompt.aspect) settings.push(`Aspect: ${state.prompt.aspect} (image-to-video follows the start image)`);
    if (eng.audio) settings.push(clean(m.sound) ? 'Audio: on' : 'Audio: on by default; describe sound for better results');
  }
  if (eng.negativeBox) negativeBox = splitList(clean(m.negatives)).join(', ');
  return { prompt, settings, negativeBox };
}
