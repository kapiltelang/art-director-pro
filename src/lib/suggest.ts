import type { StudioState, Suggestion } from '../types';
import { STYLE_INDEX } from '../data/styles';
import { MATERIAL_INDEX } from '../data/materials';
import { adPhrases } from './prompt';
import { uid } from './state';

// Local, rule-based "AI suggestions": derived from the subject, styles, materials and mood.
// They never touch the prompt until the user explicitly approves them.

interface Rule {
  test: (ctx: { text: string; styles: string[]; materials: string[]; moods: string[] }) => boolean;
  category: string;
  text: string;
  reason: string;
}

const has = (text: string, words: string[]) => words.some((w) => new RegExp(`\\b${w}`, 'i').test(text));

const RULES: Rule[] = [
  { test: (c) => has(c.text, ['portrait', 'face', 'woman', 'man', 'girl', 'boy', 'queen', 'king', 'child', 'person', 'dancer', 'warrior']), category: 'lighting', text: 'with soft Rembrandt key light sculpting the face', reason: 'Portrait subjects read best with a sculpting key light.' },
  { test: (c) => has(c.text, ['portrait', 'face', 'eyes']), category: 'focal', text: "with the eyes as the sharpest focal point", reason: 'Viewers lock onto eyes first in a portrait.' },
  { test: (c) => has(c.text, ['landscape', 'mountain', 'valley', 'ocean', 'sea', 'desert', 'forest', 'river', 'lake', 'sky', 'horizon']), category: 'space', text: 'with sweeping atmospheric depth receding to the horizon', reason: 'Landscapes gain scale from layered atmospheric depth.' },
  { test: (c) => has(c.text, ['landscape', 'mountain', 'ocean', 'desert', 'valley']), category: 'composition', text: 'with a low horizon giving two-thirds of the frame to the sky', reason: 'A low horizon emphasises grandeur.' },
  { test: (c) => has(c.text, ['city', 'street', 'alley', 'metropolis', 'tokyo', 'mumbai', 'neon', 'skyline', 'urban']), category: 'flow', text: 'with converging street lines pulling the eye into the scene', reason: 'Urban scenes have natural leading lines.' },
  { test: (c) => has(c.text, ['city', 'street', 'night', 'rain', 'neon']), category: 'lighting', text: 'with wet reflections of coloured city light', reason: 'Night city scenes come alive with reflections.' },
  { test: (c) => has(c.text, ['dragon', 'castle', 'wizard', 'fantasy', 'myth', 'goddess', 'god', 'temple', 'deity', 'angel', 'phoenix']), category: 'storytelling', text: 'evoking an ancient myth unfolding in a single heroic moment', reason: 'Mythic subjects suit an epic narrative beat.' },
  { test: (c) => has(c.text, ['dragon', 'giant', 'colossal', 'tower', 'titan', 'whale', 'mountain']), category: 'perspective', text: "seen from a low heroic angle that emphasises monumental scale", reason: 'A low angle amplifies size.' },
  { test: (c) => has(c.text, ['cat', 'dog', 'bird', 'owl', 'fox', 'tiger', 'lion', 'horse', 'animal', 'wolf', 'elephant', 'peacock']), category: 'focal', text: "with the animal's eyes catching a glint of light", reason: 'A catch-light gives animals life.' },
  { test: (c) => has(c.text, ['flower', 'lotus', 'rose', 'garden', 'botanical', 'leaf', 'blossom']), category: 'texture', text: 'with delicate translucent petal textures', reason: 'Botanical subjects reward fine surface detail.' },
  { test: (c) => has(c.text, ['astronaut', 'space', 'planet', 'galaxy', 'nebula', 'cosmic', 'robot', 'cyborg', 'android', 'spaceship']), category: 'lighting', text: 'with cool starlight and a warm rim glow from a nearby planet', reason: 'Sci-fi scenes benefit from complementary light sources.' },
  { test: (c) => has(c.text, ['diwali', 'holi', 'festival', 'wedding', 'celebration', 'mela']), category: 'intention', text: 'celebrating the warmth and colour of a festive gathering', reason: 'Festive subjects call for joyful intention.' },
  { test: (c) => has(c.text, ['ocean', 'water', 'wave', 'underwater', 'river']), category: 'flow', text: 'with the rhythm of moving water carrying the eye through the frame', reason: 'Water is a natural visual flow device.' },
  { test: (c) => c.styles.some((s) => /baroque|caravaggio|rembrandt|gothic/.test(s)), category: 'lighting', text: 'with deep tenebrist shadows and a single dramatic light source', reason: 'Matches the dramatic light of your chosen style.' },
  { test: (c) => c.styles.some((s) => /impressionism|pointillism|monet/.test(s)), category: 'lighting', text: 'with dappled, broken natural light', reason: 'Impressionist styles thrive on dappled light.' },
  { test: (c) => c.styles.some((s) => /artdeco|bauhaus|destijl|constructivism/.test(s)), category: 'composition', text: 'with bold geometric symmetry and strong architectural framing', reason: 'Geometric styles want structured composition.' },
  { test: (c) => c.styles.some((s) => /artnouveau|mucha|klimt/.test(s)), category: 'finish', text: 'with ornamental gilded detailing', reason: 'Decorative styles pair well with gilded finishes.' },
  { test: (c) => c.styles.some((s) => /ukiyoe|hokusai|hiroshige/.test(s)), category: 'space', text: 'with flattened layered planes in the manner of a woodblock print', reason: 'Ukiyo-e uses flattened stacked space.' },
  { test: (c) => c.styles.some((s) => /surrealism|dali|magritte/.test(s)), category: 'storytelling', text: 'with one impossible detail that quietly breaks reality', reason: 'Surrealism hinges on a single uncanny twist.' },
  { test: (c) => c.styles.some((s) => /cyberpunk|synthwave|vaporwave|glitch/.test(s)), category: 'lighting', text: 'with saturated neon rim lighting against deep shadow', reason: 'Neon light is core to retro-futurist styles.' },
  { test: (c) => c.styles.some((s) => /mughal|madhubani|bengal/.test(s)), category: 'finish', text: 'with fine gold detailing and ornamental border work', reason: 'Indian miniature and folk traditions use rich borders.' },
  // Richer subject rules
  { test: (c) => has(c.text, ['food', 'dish', 'tea', 'coffee', 'cake', 'fruit', 'market']), category: 'lighting', text: 'with appetising soft window light and gentle highlights', reason: 'Food and markets look best in soft side light.' },
  { test: (c) => has(c.text, ['dancer', 'dance', 'leap', 'running', 'motion', 'jump']), category: 'flow', text: 'with a sweeping gesture line that carries the movement through the frame', reason: 'Movement needs one clear line of action.' },
  { test: (c) => has(c.text, ['child', 'grandmother', 'family', 'mother', 'father', 'friends']), category: 'intention', text: 'capturing an intimate, tender moment between people', reason: 'Human connection is the story here.' },
  { test: (c) => has(c.text, ['brain', 'neuron', 'synapse', 'mind', 'consciousness', 'dna', 'cell']), category: 'storytelling', text: 'visualising the invisible inner world as a luminous landscape', reason: 'Scientific subjects become art when the unseen is made visible.' },
  { test: (c) => has(c.text, ['brain', 'neuron', 'synapse', 'mind']), category: 'lighting', text: 'with bioluminescent pulses travelling along fine filaments', reason: 'Neural imagery reads best as light in motion.' },
  { test: (c) => has(c.text, ['night', 'moon', 'stars', 'midnight', 'lantern']), category: 'lighting', text: 'with cool moonlight balanced by small warm practical lights', reason: 'Night scenes need a warm/cool contrast to read.' },
  { test: (c) => has(c.text, ['rain', 'monsoon', 'storm', 'snow', 'fog', 'mist']), category: 'texture', text: 'with tactile weather: beading droplets, drifting mist and wet reflections', reason: 'Weather adds atmosphere and texture.' },
  { test: (c) => has(c.text, ['temple', 'cathedral', 'mosque', 'shrine', 'monastery', 'palace']), category: 'perspective', text: 'seen from a respectful low angle that emphasises the architecture’s scale', reason: 'Monumental architecture benefits from a low, steady viewpoint.' },
  { test: (c) => has(c.text, ['product', 'bottle', 'watch', 'shoe', 'perfume', 'phone']), category: 'constraints', text: 'with the product perfectly in focus and true to its real colours', reason: 'Product images must stay accurate.' },
  { test: (c) => has(c.text, ['reel', 'story', 'vertical', 'instagram', 'tiktok', 'short']), category: 'constraints', text: 'with the key subject in the central safe zone of a vertical frame', reason: 'Reels UI covers the top and bottom of the frame.' },
  // World-tradition rules
  { test: (c) => c.styles.some((s) => /sumie|shanshui|newink|xuan/.test(s)), category: 'space', text: 'with generous empty paper space that lets the ink breathe', reason: 'Ink traditions treat emptiness as part of the composition.' },
  { test: (c) => c.styles.some((s) => /persianmini|pahari|rajput|mughal/.test(s)), category: 'perspective', text: 'with a high, tilted bird’s-eye viewpoint that shows several spaces at once', reason: 'Miniature painting traditions stack space vertically.' },
  { test: (c) => c.styles.some((s) => /islamicgeo|iznik|dancheong|celtic|kente|andean|ndebele/.test(s)), category: 'composition', text: 'with rigorous radial and mirror symmetry', reason: 'Pattern traditions are built on symmetry.' },
  { test: (c) => c.styles.some((s) => /aboriginaldot|huichol|gond/.test(s)), category: 'texture', text: 'with surfaces built entirely from tiny dots and fine repeated marks', reason: 'These traditions build form from repeated marks.' },
  { test: (c) => c.styles.some((s) => /tanjore|thai|khokhloma|palekh|byzantine|rinpa|nihonga/.test(s)), category: 'finish', text: 'with luminous gold-leaf highlights catching the light', reason: 'Gold is central to these traditions.' },
  { test: (c) => c.styles.some((s) => /muralism|streetart|keralamural/.test(s)), category: 'space', text: 'with monumental mural scale and figures filling the wall', reason: 'Mural traditions work at architectural scale.' },
  { test: (c) => c.styles.some((s) => /warli|ledger|wayang|jianzhi|papelpicado/.test(s)), category: 'finish', text: 'with crisp flat silhouettes and no photographic shading', reason: 'These styles rely on silhouette and flatness.' },
  { test: (c) => c.styles.some((s) => /ukiyoe|minhwa|tingatinga|alebrije/.test(s)), category: 'intention', text: 'with a sense of playful storytelling and charm', reason: 'Folk and popular print traditions are full of wit.' },
  { test: (c) => c.materials.some((m) => /watercolor|sumi|washi/.test(m)), category: 'texture', text: 'with soft pigment blooms and visible paper tooth', reason: 'Wet media show their paper.' },
  { test: (c) => c.materials.some((m) => /oil|impasto|acrylic/.test(m)), category: 'texture', text: 'with confident visible brushwork and layered glazes', reason: 'Paint media look best with visible strokes.' },
  { test: (c) => c.materials.some((m) => /film35|medium|longexp|macro/.test(m)), category: 'finish', text: 'with authentic photographic depth of field and subtle lens character', reason: 'Photographic media need lens realism.' },
  { test: (c) => c.materials.some((m) => /render3d|clay/.test(m)), category: 'lighting', text: 'with soft global illumination and gentle ambient occlusion', reason: '3D work benefits from physically based light.' },
  { test: (c) => c.moods.some((m) => /serene|dreamy|contemplative/.test(m)), category: 'space', text: 'with calm, breathing negative space', reason: 'Quiet moods need room to breathe.' },
  { test: (c) => c.moods.some((m) => /dramatic|epic|majestic/.test(m)), category: 'composition', text: 'with a bold dynamic diagonal driving the action', reason: 'Diagonals inject drama.' },
  { test: (c) => c.moods.some((m) => /ominous|eerie|mysterious/.test(m)), category: 'storytelling', text: 'with a hint of something unseen lurking beyond the light', reason: 'Mystery grows from what is withheld.' },
  { test: (c) => c.moods.some((m) => /whimsical|playful|euphoric/.test(m)), category: 'intention', text: 'designed to spark delight and curiosity', reason: 'Matches your playful mood.' },
];

const FALLBACKS: Omit<Rule, 'test'>[] = [
  { category: 'composition', text: 'with a clear, uncluttered silhouette that reads instantly on a phone screen', reason: 'Strong silhouettes perform well in social feeds.' },
  { category: 'lighting', text: 'with a gentle gradient of light guiding the eye to the subject', reason: 'Light gradients create an instant focal path.' },
  { category: 'texture', text: 'with rich, tactile surface detail', reason: 'Texture adds a premium, crafted feel.' },
  { category: 'storytelling', text: 'suggesting a story that continues beyond the frame', reason: 'Open narratives invite viewers to linger.' },
];

/** `offset` rotates the candidate pool so "Try another" shows different (still relevant) ideas. */
export function generateSuggestions(state: StudioState, max = 6, offset = 0): Suggestion[] {
  const text = [state.subject.main, state.subject.details, state.subject.setting].join(' ');
  const styles = [...state.styles, ...state.artists, ...state.fusion.items.map((f) => f.id)].map((s) => s.replace(/^(style|artist)\./, ''));
  const ctx = {
    text,
    styles: styles.concat(styles.map((id) => STYLE_INDEX[`style.${id}`]?.label.toLowerCase().replace(/[^a-z]/g, '') || '')),
    materials: state.materials.map((m) => (MATERIAL_INDEX[m] ? m.replace('mat.', '') : m)),
    moods: state.prompt.moods,
  };
  const existing = new Set(state.suggestions.map((s) => s.text.toLowerCase()));
  const active = new Set(Object.keys(state.artDirection).concat(Object.keys(state.adCustom)).flatMap((c) => adPhrases(state, c)).map((x) => x.toLowerCase()));
  const base = [...RULES.filter((r) => r.test(ctx)), ...FALLBACKS];
  const rot = base.length ? (offset * 3) % base.length : 0;
  const pool = rot ? [...base.slice(rot), ...base.slice(0, rot)] : base;
  const out: Suggestion[] = [];
  for (const r of pool) {
    const k = r.text.toLowerCase();
    if (existing.has(k) || active.has(k) || out.some((o) => o.text.toLowerCase() === k)) continue;
    out.push({ id: uid('sug'), category: r.category, text: r.text, reason: r.reason, status: 'pending', source: 'rules' });
    if (out.length >= max) break;
  }
  return out;
}

/** Apply an approved structured suggestion (style, palette, mood …) to the studio. */
export function applySuggestion(d: StudioState, s: Suggestion) {
  const a = s.apply;
  if (!a) return;
  const addTo = (list: string[], id: string) => (list.includes(id) ? list : [...list, id]);
  switch (a.kind) {
    case 'style': d.styles = addTo(d.styles, a.id); break;
    case 'material': d.materials = addTo(d.materials, a.id); break;
    case 'palette': d.colours = addTo(d.colours, a.id); break;
    case 'artist': d.artists = addTo(d.artists, a.id); break;
    case 'mood': d.prompt.moods = addTo(d.prompt.moods, a.value); break;
    case 'ad': d.artDirection[a.cat] = addTo(d.artDirection[a.cat] || [], a.id); break;
    case 'subject': if (!d.subject.main.trim()) d.subject.main = a.value; else d.subject.details = d.subject.details.trim() ? `${d.subject.details}, ${a.value}` : a.value; break;
    case 'aspect': d.prompt.aspect = a.value; break;
    case 'customColour': if (!d.customColours.some((c) => c.text === a.value)) d.customColours.push({ id: uid('p'), text: a.value, hexes: a.hexes }); break;
  }
}

