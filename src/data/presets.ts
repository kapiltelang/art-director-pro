import { withImages } from '../thumbs/images';
import type { StudioState } from '../types';

export interface PresetPatch {
  subject?: { main?: string; details?: string; setting?: string };
  styles?: string[];
  artists?: string[];
  materials?: string[];
  colours?: string[];
  motifs?: string[];
  moods?: string[];
  ad?: Record<string, string[]>;
  aspect?: string;
  negatives?: string[];
  additional?: string;
}

export interface Preset {
  id: string;
  label: string;
  emoji: string;
  kind: 'quick' | 'festival';
  region?: string;
  blurb: string;
  patch: PresetPatch;
  /** AI sample thumbnail (hosted build only). */
  img?: string;
}

const q = (id: string, label: string, emoji: string, blurb: string, patch: PresetPatch): Preset => ({ id, label, emoji, blurb, kind: 'quick', patch });
const f = (id: string, label: string, emoji: string, region: string, blurb: string, patch: PresetPatch): Preset => ({ id, label, emoji, region, blurb, kind: 'festival', patch: { aspect: '9:16', ...patch } });

/** One-tap starting points. Neutral and international by default. */
export const QUICK_PRESETS: Preset[] = [
  q('cinematicportrait', 'Cinematic portrait', '🎬', 'Moody close portrait with film light', { subject: { main: 'A portrait of a traveller looking just past the camera', setting: 'in a rain-streaked train window at dusk' }, materials: ['mat.film35'], colours: ['pal.tealorange'], moods: ['contemplative'], ad: { lighting: ['light.rim', 'light.soft'], perspective: ['persp.closeup'], intention: ['intent.cinematic'] }, aspect: '9:16', negatives: ['text', 'watermark', 'plastic skin'] }),
  q('dreamyreel', 'Dreamy landscape reel', '🌄', 'Soft vertical landscape for reels', { subject: { main: 'A lone tree on a rolling hill', setting: 'under a sky of drifting clouds at golden hour' }, styles: ['style.impressionism'], colours: ['pal.pastel'], moods: ['dreamy', 'serene'], ad: { lighting: ['light.golden'], space: ['space.atmospheric'], constraints: ['cons.safezone'] }, aspect: '9:16' }),
  q('mughalfusion', 'Mughal fusion reel', '🕌', 'Miniature painting meets modern light', { subject: { main: 'A royal musician playing a rudra veena', setting: 'on a marble palace terrace at twilight' }, styles: ['style.mughal', 'style.persianmini'], materials: ['mat.goldleaf', 'mat.pigments'], colours: ['pal.jewel'], moods: ['majestic'], ad: { finish: ['finish.gold'], composition: ['comp.centered'] }, aspect: '9:16' }),
  q('inkgold', 'Ink & gold minimal', '🖌️', 'Sparse ink wash with a single gold accent', { subject: { main: 'A single heron standing in still water' }, styles: ['style.sumie'], materials: ['mat.xuan'], colours: ['pal.goldnoir'], moods: ['contemplative'], ad: { composition: ['comp.negative'], intention: ['intent.minimal'] }, aspect: '4:5' }),
  q('neuroart', 'Neuro art series', '🧠', 'Brain and neuron imagery as fine art', { subject: { main: 'A luminous human brain made of branching neurons', details: 'synapses sparkling like distant galaxies', setting: 'floating in a deep cosmic void' }, styles: ['style.artnouveau'], materials: ['mat.digital'], colours: ['pal.neon'], moods: ['contemplative', 'majestic'], ad: { lighting: ['light.biolum'], composition: ['comp.centered'], constraints: ['cons.notext'] }, aspect: '9:16' }),
  q('retrocity', 'Retro-futurist city', '🌃', 'Neon megacity at night', { subject: { main: 'A crowded night market street', setting: 'in a rain-soaked futuristic megacity' }, styles: ['style.cyberpunk'], colours: ['pal.neon'], moods: ['energetic'], ad: { lighting: ['light.neon'], flow: ['flow.z'] }, aspect: '9:16' }),
  q('folkpattern', 'Folk-art pattern', '🌺', 'Global folk-art ornament, any culture', { subject: { main: 'A flowering tree of life with birds' }, styles: ['style.neofolk'], colours: ['pal.jewel'], motifs: ['motif.botanical'], moods: ['playful'], ad: { composition: ['comp.centered'] }, aspect: '4:5' }),
  q('producthero', 'Product hero shot', '📦', 'Clean studio still life', { subject: { main: 'A glass perfume bottle', setting: 'on a pale stone plinth' }, materials: ['mat.render3d'], colours: ['pal.mutedsage'], moods: ['serene'], ad: { lighting: ['light.studio'], constraints: ['cons.cleanbg', 'cons.copyspace'] }, aspect: '4:5', negatives: ['text', 'logo', 'watermark'] }),
];

/** Global festival presets (alphabetical so no tradition is privileged). */
export const FESTIVAL_PRESETS: Preset[] = [
  f('carnival', 'Carnival', '🎭', 'contemporary', 'Feathers, sequins and street parade energy', { subject: { main: 'Carnival dancers in towering feathered costumes', setting: 'in a confetti-filled street parade' }, styles: ['style.popart'], colours: ['pal.candy'], motifs: ['motif.confetti'], moods: ['euphoric', 'energetic'], ad: { flow: ['flow.rhythm'], lighting: ['light.golden'] } }),
  f('christmas', 'Christmas', '🎄', 'contemporary', 'Snowy, candle-warm winter celebration', { subject: { main: 'A cosy window glowing with candlelight and a decorated tree', setting: 'in a snowy village at night' }, styles: ['style.watercolorillo'], colours: ['pal.forest'], motifs: ['motif.pine'], moods: ['festive', 'nostalgic'], ad: { lighting: ['light.candle'] } }),
  f('diademuertos', 'Día de Muertos', '💀', 'mexico', 'Marigolds, candles and joyful remembrance', { subject: { main: 'A family ofrenda heaped with marigolds, candles and photographs', setting: 'in a warmly lit courtyard at night' }, styles: ['style.papelpicado'], colours: ['pal.muertos'], motifs: ['motif.marigoldmx', 'motif.calavera', 'motif.banners'], moods: ['festive', 'tender'], ad: { lighting: ['light.candle'], intention: ['intent.celebrate'] } }),
  f('diwali', 'Diwali', '🪔', 'southasia', 'Festival of lights with lamps and rangoli', { subject: { main: 'Rows of glowing oil lamps around a vibrant rangoli', setting: 'on a courtyard doorstep at dusk' }, styles: ['style.rajput'], colours: ['pal.diwali'], motifs: ['motif.diya', 'motif.rangoli', 'motif.marigold'], moods: ['festive', 'serene'], ad: { lighting: ['light.candle'], intention: ['intent.celebrate'] } }),
  f('durgapuja', 'Durga Puja', '🥁', 'southasia', 'Pandal lights, dhak drums and Kolkata streets', { subject: { main: 'Festival-goers in red-and-white saris beneath an ornate illuminated pandal', setting: 'on a crowded Kolkata street at night' }, styles: ['style.kalighat'], colours: ['pal.rajasthan'], motifs: ['motif.marigold'], moods: ['festive', 'energetic'], ad: { lighting: ['light.golden'] } }),
  f('eid', 'Eid', '🌙', 'persia', 'Crescent moon, lanterns and shared feasts', { subject: { main: 'A family sharing sweets beneath glowing pierced lanterns', setting: 'on a rooftop under a slender crescent moon' }, styles: ['style.islamicgeo'], colours: ['pal.lapis'], motifs: ['motif.crescent', 'motif.star'], moods: ['serene', 'festive'], ad: { lighting: ['light.moon'] } }),
  f('halloween', 'Halloween', '🎃', 'contemporary', 'Spooky-cute autumn night', { subject: { main: 'Children in homemade costumes trick-or-treating', setting: 'on a leafy street lined with glowing pumpkins' }, styles: ['style.watercolorillo'], colours: ['pal.autumn'], motifs: ['motif.pumpkins'], moods: ['eerie', 'playful'], ad: { lighting: ['light.moon'] } }),
  f('hanami', 'Hanami', '🌸', 'japan', 'Cherry-blossom viewing picnic', { subject: { main: 'Friends picnicking under cherry trees in full bloom', setting: 'beside a quiet river in spring' }, styles: ['style.ukiyoe'], colours: ['pal.sakura'], motifs: ['motif.sakura'], moods: ['serene', 'tender'], ad: { lighting: ['light.soft'] } }),
  f('hanukkah', 'Hanukkah', '🕎', 'contemporary', 'Candlelight, blue and silver warmth', { subject: { main: 'A family gathered around candles glowing in a window', setting: 'on a winter evening' }, styles: ['style.watercolorillo'], colours: ['pal.nordic'], motifs: ['motif.celestial'], moods: ['tender', 'serene'], ad: { lighting: ['light.candle'] } }),
  f('holi', 'Holi', '🎨', 'southasia', 'Clouds of colour and pure joy', { subject: { main: 'Friends laughing as clouds of coloured powder burst around them', setting: 'in a sunlit village square' }, styles: ['style.expressionism'], colours: ['pal.holi'], moods: ['euphoric', 'playful'], ad: { lighting: ['light.golden'], intention: ['intent.celebrate'] } }),
  f('lunarnewyear', 'Lunar New Year', '🧧', 'china', 'Lanterns, dragons and red-gold luck', { subject: { main: 'A dragon dance winding through a crowd', setting: 'beneath strings of glowing red lanterns at night' }, styles: ['style.jianzhi'], colours: ['pal.cinnabarjade'], motifs: ['motif.lanterns', 'motif.dragon', 'motif.fireworks'], moods: ['festive', 'energetic'], ad: { lighting: ['light.neon'] } }),
  f('midautumn', 'Mid-Autumn', '🥮', 'china', 'Full moon, lanterns and mooncakes', { subject: { main: 'A child holding a rabbit lantern', setting: 'in a garden beneath a huge full moon' }, styles: ['style.gongbi'], colours: ['pal.cinnabarjade'], motifs: ['motif.lanterns', 'motif.clouds'], moods: ['serene', 'nostalgic'], ad: { lighting: ['light.moon'] } }),
  f('nowruz', 'Nowruz', '🌱', 'persia', 'Spring renewal and sprouting greens', { subject: { main: 'A spring table of sprouted wheatgrass, painted eggs and blossoms', setting: 'beside an open window onto a blossoming garden' }, styles: ['style.persianmini'], colours: ['pal.lapis'], motifs: ['motif.cypress'], moods: ['serene', 'festive'], ad: { lighting: ['light.soft'] } }),
  f('kathakali', 'Kathakali performance', '🎭', 'southasia', 'Classical dance-drama, respectfully stylised', { subject: { main: 'A Kathakali performer mid-gesture, eyes wide with emotion', setting: 'on a lamp-lit stage' }, styles: ['style.keralamural'], colours: ['pal.keralamural'], motifs: ['motif.kathakali'], moods: ['dramatic'], ad: { lighting: ['light.candle'], perspective: ['persp.closeup'] } }),
  f('songkran', 'Songkran', '💦', 'seasia', 'Thai New Year water celebration', { subject: { main: 'Laughing people splashing arcs of water in the sun', setting: 'on a street lined with flower garlands' }, styles: ['style.thai'], colours: ['pal.balinese'], motifs: ['motif.frangipani'], moods: ['euphoric', 'playful'], ad: { lighting: ['light.golden'] } }),
  f('rangoli', 'Rangoli art', '🌼', 'southasia', 'Overhead floor-art in coloured powders', { subject: { main: 'An intricate rangoli of petals and coloured powder', setting: 'seen from directly above on a stone floor' }, styles: ['style.madhubani'], colours: ['pal.holi'], motifs: ['motif.rangoli', 'motif.lotus'], moods: ['festive'], ad: { perspective: ['persp.overhead'], composition: ['comp.radial'] } }),
];

export const ALL_PRESETS = withImages('preset', [...QUICK_PRESETS, ...FESTIVAL_PRESETS]);

/** Apply a preset onto a fresh scene, keeping engine and engine settings. */
export function applyPreset(d: StudioState, p: Preset) {
  const { patch } = p;
  d.subject = { main: patch.subject?.main || '', details: patch.subject?.details || '', setting: patch.subject?.setting || '' };
  d.styles = [...(patch.styles || [])];
  d.customStyles = [];
  d.artists = [...(patch.artists || [])];
  d.customArtists = [];
  d.materials = [...(patch.materials || [])];
  d.customMaterials = [];
  d.colours = [...(patch.colours || [])];
  d.customColours = [];
  d.motifs = [...(patch.motifs || [])];
  d.customMotifs = [];
  d.artDirection = Object.fromEntries(Object.entries(patch.ad || {}).map(([k, v]) => [k, [...v]]));
  d.adCustom = {};
  d.suggestions = [];
  d.fusion = { items: [], finalized: false, mode: 'equal' };
  d.prompt.moods = [...(patch.moods || [])];
  d.prompt.customMood = '';
  if (patch.aspect) d.prompt.aspect = patch.aspect;
  if (patch.negatives) d.prompt.negatives = [...patch.negatives];
  d.prompt.additional = patch.additional || '';
}
