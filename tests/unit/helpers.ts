import { defaultState } from '../../src/lib/state';
import type { StudioState } from '../../src/types';
import { addFusionItem, distributeEqually, finalizeFusion } from '../../src/lib/fusion';

export function sampleState(): StudioState {
  const s = defaultState();
  s.subject.main = 'A Kathakali dancer mid-spin';
  s.subject.details = 'silk skirts flaring, eyes closed';
  s.subject.setting = 'an abandoned temple courtyard at dawn';
  s.artDirection = {
    composition: ['comp.thirds'],
    focal: ['focal.light'],
    perspective: ['persp.low'],
    storytelling: ['story.before'],
    lighting: ['light.golden', 'light.volumetric'],
    texture: ['tex.impasto'],
    finish: ['finish.gold'],
    constraints: ['cons.notext'],
  };
  s.artists = ['artist.raviverma', 'artist.klimt'];
  s.materials = ['mat.oil', 'mat.canvas'];
  s.colours = ['pal.rajasthan'];
  let f = s.fusion;
  f = addFusionItem(f, { id: 'style.mughal', name: 'Mughal Miniature', custom: false });
  f = addFusionItem(f, { id: 'style.artnouveau', name: 'Art Nouveau', custom: false });
  f = addFusionItem(f, { id: 'style.baroque', name: 'Baroque', custom: false });
  f = distributeEqually(f);
  s.fusion = finalizeFusion(f);
  s.prompt.moods = ['majestic', 'dreamy'];
  s.prompt.negatives = ['text', 'watermark', 'extra fingers'];
  s.prompt.additional = 'Marigold petals hang suspended in the air';
  s.prompt.aspect = '4:5';
  return s;
}

const LABELS = [
  'Subject', 'Details', 'Setting', 'Art Direction', 'Artists?', 'Styles?', 'Materials?', 'Colou?rs?', 'Palette', 'Fusion', 'Multi-Style Fusion',
  'Final Prompt', 'Composition', 'Focal Point', 'Visual Flow', 'Spatial Design', 'Perspective', 'Storytelling', 'Style Integration',
  'Creative Intention', 'Lighting', 'Texture', 'Finish', 'Constraints', 'Mood', 'Negative( prompt)?', 'Aspect( ratio)?', 'Additional instructions', 'Engine', 'Primary', 'Secondary', 'Accent',
];
export const LABEL_RE = new RegExp(`(^|[\\s.,;])(${LABELS.join('|')})\\s*:`, 'i');

/** Throws a descriptive error if the prompt contains UI artefacts. */
export function assertClean(prompt: string) {
  const problems: string[] = [];
  if (LABEL_RE.test(prompt)) problems.push(`label found: ${prompt.match(LABEL_RE)?.[0]}`);
  if (/\b(undefined|null|NaN|\[object Object\])\b/.test(prompt)) problems.push('undefined/null artefact');
  if (/,\s*,|,\s*\.|\.\s*\.|\s[,.]|\(\s*\)|^\s|\s$|\s{2,}/.test(prompt)) problems.push('punctuation/spacing artefact');
  if (/[#*]{1,}\s|^-\s|\n/.test(prompt)) problems.push('markdown / heading / newline artefact');
  if (/(Tap|Click|Select|Pick|Add) (a|the|to)\b/i.test(prompt)) problems.push('UI instruction leaked');
  if (problems.length) throw new Error(`${problems.join('; ')}\n---\n${prompt}`);
}
