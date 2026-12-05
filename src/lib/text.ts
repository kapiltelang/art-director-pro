// Text helpers that guarantee a clean, label-free natural-language prompt.

/** Words that must never appear as `Label:` in the output. */
export const FORBIDDEN_LABELS = [
  'subject', 'details', 'setting', 'art direction', 'artist', 'artists', 'style', 'styles', 'materials', 'material',
  'colour', 'colours', 'color', 'colors', 'palette', 'multi-style fusion', 'fusion', 'final prompt', 'prompt',
  'composition', 'focal point', 'visual flow', 'flow', 'spatial design', 'perspective', 'storytelling', 'style integration',
  'creative intention', 'lighting', 'texture', 'finish', 'constraints', 'mood', 'negative', 'negative prompt', 'negatives',
  'aspect', 'aspect ratio', 'additional instructions', 'instructions', 'engine', 'parameters', 'primary', 'secondary', 'accent',
];

const labelRe = new RegExp(`^\\s*(?:${FORBIDDEN_LABELS.map((l) => l.replace(/[-]/g, '\\-')).join('|')})\\s*[:=]\\s*`, 'i');

/** Normalise user-entered text: trim, collapse whitespace, strip a leading "Label:" and trailing punctuation. */
export function cleanFragment(input: string | undefined | null): string {
  if (!input) return '';
  let s = String(input).replace(/[\r\n\t]+/g, ' ').replace(/\s{2,}/g, ' ').trim();
  // strip repeated leading labels like "Style: Mood: x"
  for (let i = 0; i < 3 && labelRe.test(s); i++) s = s.replace(labelRe, '');
  s = s.replace(/^[\s,;:.\-–—]+/, '').replace(/[\s,;:\-–—]+$/, '');
  if (/^(undefined|null|nan)$/i.test(s)) return '';
  return s.trim();
}

export function cap(s: string): string {
  return s ? s.charAt(0).toUpperCase() + s.slice(1) : s;
}

/** Lower-case a leading article so text can follow "of". Keeps proper nouns intact. */
export function lowerLead(s: string): string {
  return /^(A|An|The|Some|Two|Three|Several|Many|One)\b/.test(s) ? s.charAt(0).toLowerCase() + s.slice(1) : s;
}

/** "a", "a and b", "a, b and c" */
export function listJoin(items: string[], conj = 'and'): string {
  const xs = items.map((x) => x.trim()).filter(Boolean);
  if (xs.length <= 1) return xs[0] || '';
  if (xs.length === 2) return `${xs[0]} ${conj} ${xs[1]}`;
  return `${xs.slice(0, -1).join(', ')} ${conj} ${xs[xs.length - 1]}`;
}

/** Make a sentence: capitalised and ending with terminal punctuation. Returns '' for empty. */
export function sentence(s: string): string {
  const t = s.trim().replace(/[\s,;:]+$/, '');
  if (!t) return '';
  return cap(/[.!?]$/.test(t) ? t : `${t}.`);
}

/** Final pass that removes spacing / punctuation artefacts. */
export function tidy(s: string): string {
  return s
    .replace(/\b(undefined|null|NaN)\b/g, '')
    .replace(/\s+/g, ' ')
    .replace(/\s+([,.;!?])/g, '$1')
    .replace(/,\s*,+/g, ',')
    .replace(/,\s*\./g, '.')
    .replace(/\.\s*\.+/g, '.')
    .replace(/\(\s*\)/g, '')
    .replace(/^[\s,.;]+/, '')
    .trim();
}

/** Split a free-text list (commas / new lines / semicolons) into unique trimmed items. */
export function splitList(s: string): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of (s || '').split(/[,;\n]+/)) {
    const v = cleanFragment(raw).replace(/^(no|avoid)\s+/i, '');
    const k = v.toLowerCase();
    if (v && !seen.has(k)) {
      seen.add(k);
      out.push(v);
    }
  }
  return out;
}

export function slug(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'item';
}

/** Like listJoin, but switches to semicolons when items contain their own commas, so lists stay unambiguous. */
export function richJoin(items: string[]): string {
  const xs = items.map((x) => x.trim()).filter(Boolean);
  if (!xs.some((x) => x.includes(','))) return listJoin(xs);
  if (xs.length <= 1) return xs[0] || '';
  if (xs.length === 2) return `${xs[0]}, together with ${xs[1]}`;
  return `${xs.slice(0, -1).join('; ')}; and ${xs[xs.length - 1]}`;
}
