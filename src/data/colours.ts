import type { Option } from '../types';
import { svg, defs, lin, rect, circle, path, poly, swatchBand } from '../thumbs/svg';

export interface Palette extends Option {
  colors: string[];
}

// Six tile layouts so neighbouring palettes look visibly different, plus the exact swatch strip.
const LAYOUTS: ((c: string[]) => string)[] = [
  ([a, b, c, d, e]) => defs(lin('g', [a, b, c], 1, 1)) + rect(0, 0, 100, 72, 'url(#g)') + circle(68, 30, 16, d, 'opacity="0.9"') + circle(30, 50, 10, e, 'opacity="0.85"'),
  (c) => c.map((x, i) => rect(i * 20, 0, 20.4, 72, x)).join('') + circle(50, 36, 14, c[4], 'stroke="' + c[0] + '" stroke-width="2"'),
  (c) => rect(0, 0, 100, 72, c[0]) + [34, 26, 18, 10].map((r, i) => circle(50, 36, r, c[i + 1])).join(''),
  (c) => Array.from({ length: 12 }, (_, i) => rect((i % 4) * 25, Math.floor(i / 4) * 24, 25.4, 24.4, c[(i * 3 + Math.floor(i / 4)) % 5])).join(''),
  ([a, b, c, d, e]) => rect(0, 0, 100, 72, a) + circle(74, 20, 9, e) + path('M0 44 Q30 26 60 40 T100 34 V72 H0Z', b) + path('M0 56 Q40 44 100 54 V72 H0Z', c) + path('M0 66 Q50 58 100 66 V72 H0Z', d),
  (c) => rect(0, 0, 100, 72, c[0]) + poly([[0, 72], [40, 0], [60, 0], [20, 72]], c[1]) + poly([[30, 72], [70, 0], [84, 0], [44, 72]], c[2]) + poly([[56, 72], [96, 0], [100, 0], [100, 30], [76, 72]], c[3]) + circle(16, 18, 8, c[4]),
];

let layoutIdx = 0;
const p = (id: string, label: string, phrase: string, colors: string[], mood: string, region?: string): Palette => {
  const inner = LAYOUTS[layoutIdx++ % LAYOUTS.length](colors) + swatchBand(colors, 72, 28);
  return { id: `pal.${id}`, label, phrase, colors, hint: mood, region, tags: region ? [region] : [], alt: `${label} palette swatches`, thumb: svg(`pl${id}`, inner, colors[0]) };
};

export const PALETTES: Palette[] = [
  p('goldnoir', 'Gold Noir', 'a luxurious black-and-gold palette', ['#0d0c10', '#2a2433', '#8a6a3a', '#d9b26f', '#f4e3b8'], 'Luxe'),
  p('tealorange', 'Teal & Orange', 'a cinematic teal-and-orange palette', ['#0f3b4a', '#1f7a8c', '#bfdbf7', '#f28c38', '#e1550c'], 'Cinematic'),
  p('pastel', 'Pastel Dream', 'a soft pastel palette of blush, mint and lavender', ['#ffd6e0', '#c1f0e3', '#e2d4f7', '#fff3b0', '#b8e0ff'], 'Gentle'),
  p('earth', 'Earth & Clay', 'an earthy palette of terracotta, ochre and olive', ['#5a3a22', '#a0522d', '#d2a15a', '#6b7a3a', '#e8d8b8'], 'Grounded'),
  p('neon', 'Neon Night', 'an electric neon palette of magenta, cyan and violet', ['#0a0614', '#3a0ca3', '#7209b7', '#f72585', '#4cc9f0'], 'Electric'),
  p('monochrome', 'Monochrome', 'a stark black-and-white monochrome palette', ['#000000', '#3a3a3a', '#7a7a7a', '#c4c4c4', '#ffffff'], 'Graphic'),
  p('sepia', 'Vintage Sepia', 'a warm vintage sepia palette', ['#2b1d12', '#5c4030', '#8f6a48', '#c8a27a', '#efe0c8'], 'Nostalgic'),
  p('jewel', 'Jewel Tones', 'a rich jewel-tone palette of emerald, sapphire and ruby', ['#0b3d2e', '#046865', '#1d3f8c', '#9b1d42', '#e0b13a'], 'Opulent'),
  p('nordic', 'Nordic Frost', 'a cool Nordic palette of icy blues and soft greys', ['#1c2833', '#4a6274', '#9fb6c4', '#d6e2ea', '#f4f7f9'], 'Calm'),
  p('desert', 'Desert Dusk', 'a desert-dusk palette of apricot, rose and dusty violet', ['#3d2b56', '#8e5572', '#e09f7d', '#f4c095', '#fbe7c6'], 'Warm'),
  p('forest', 'Deep Forest', 'a deep forest palette of moss, pine and fern', ['#0f2417', '#1e4d2b', '#3e7c47', '#88b04b', '#d4e09b'], 'Natural'),
  p('ocean', 'Ocean Depths', 'an oceanic palette of navy, aquamarine and seafoam', ['#03045e', '#0077b6', '#00b4d8', '#90e0ef', '#caf0f8'], 'Serene'),
  p('sunset', 'Tropical Sunset', 'a blazing sunset palette of coral, tangerine and gold', ['#2d0b3a', '#8b1e3f', '#f45d48', '#f9a03f', '#ffd166'], 'Vibrant'),
  p('primary', 'Primary Bold', 'a bold primary palette of red, blue and yellow', ['#f4f1e8', '#d4282c', '#1d3f8c', '#f2c230', '#111111'], 'Modernist'),
  p('mutedsage', 'Muted Sage', 'a muted palette of sage, oatmeal and dusty rose', ['#5f6f5a', '#9caf88', '#e4dccf', '#c9a9a6', '#7d6b5d'], 'Quiet'),
  p('holi', 'Holi Festival', 'an exuberant Holi festival palette of magenta, saffron, green and turquoise', ['#e4007c', '#ff9933', '#ffd500', '#00a651', '#00b7eb'], 'Festive', 'southasia'),
  p('rajasthan', 'Royal Rajasthan', 'a royal Rajasthani palette of indigo, saffron, pink and gold', ['#1a237e', '#e65100', '#ec407a', '#ffb300', '#fff3e0'], 'Regal', 'southasia'),
  p('cyber', 'Cyber Lime', 'a toxic cyber palette of acid lime and deep charcoal', ['#0b0f0c', '#1f2a22', '#39ff14', '#b4ff6a', '#e8ffe0'], 'Futurist'),
  p('blush', 'Rose Gold', 'a rose-gold palette of blush, copper and champagne', ['#3b2a2a', '#b76e79', '#e8b4a0', '#f2d0b8', '#fbefe6'], 'Romantic'),
  p('stormy', 'Stormy Slate', 'a moody storm palette of slate, gunmetal and electric yellow', ['#1b1f27', '#3c4553', '#6c7a89', '#a9b4c2', '#f5d547'], 'Brooding'),
  p('candy', 'Candy Pop', 'a sugary candy palette of bubblegum, lemon and sky blue', ['#ff6fb5', '#ffb5e8', '#fff07a', '#8de4ff', '#ffffff'], 'Playful'),
  p('autumn', 'Autumn Harvest', 'an autumn palette of rust, mustard and burgundy', ['#5b1a18', '#a63a1c', '#d77a29', '#e3b23c', '#6b4226'], 'Cozy'),
  // ---------- Regional palettes ----------
  p('diwali', 'Diwali Glow', 'a glowing festival-of-lights palette of marigold, deep maroon, flame gold and midnight blue', ['#1a1240', '#5c0f1f', '#e8902a', '#ffb300', '#fff1c1'], 'Luminous', 'southasia'),
  p('keralamural', 'Kerala Earth', 'a five-pigment mural palette of ochre, earth red, leaf green, turmeric yellow and lamp black', ['#1a1410', '#9a2a1a', '#3a6a2a', '#d9a21b', '#c97a2a'], 'Earthy', 'southasia'),
  p('wabisabi', 'Wabi-Sabi', 'a quiet wabi-sabi palette of ash grey, moss, raw clay and rice-paper white', ['#3a3a36', '#6b6f5a', '#a08a6a', '#d8cfbf', '#f3efe6'], 'Quiet', 'japan'),
  p('sakura', 'Sakura', 'a soft cherry-blossom palette of petal pink, blossom white, bark brown and spring sky blue', ['#3a2a2a', '#f4b6c8', '#fbe4ea', '#ffffff', '#a8cde8'], 'Gentle', 'japan'),
  p('aizome', 'Aizome Indigo', 'a Japanese indigo palette of deep ai blue, faded denim and undyed cotton', ['#0d1b3a', '#1d3f6e', '#4a6fa5', '#9fb4d0', '#efe9dc'], 'Calm', 'japan'),
  p('cinnabarjade', 'Cinnabar & Jade', 'a classical Chinese palette of cinnabar red, jade green, ink black and xuan-paper ivory', ['#111111', '#b22222', '#3a8a6a', '#a8d5ba', '#f2ead8'], 'Classical', 'china'),
  p('obangsaek', 'Obangsaek', 'the Korean five-direction palette of blue, red, yellow, white and black', ['#111111', '#1d3f8c', '#c8102e', '#f2c230', '#f7f6f2'], 'Balanced', 'korea'),
  p('lapis', 'Lapis & Turquoise', 'a Persian palette of lapis blue, turquoise, saffron and illuminated gold', ['#0b1e4a', '#1d3f8c', '#2ec4b6', '#e8902a', '#d4a537'], 'Jewelled', 'persia'),
  p('kente', 'Kente Gold', 'a kente-inspired palette of gold, forest green, crimson and black', ['#111111', '#1e7a3a', '#c8102e', '#f2c230', '#f7e08a'], 'Bold', 'africa'),
  p('ndebele', 'Ndebele Bright', 'a vivid Ndebele-inspired palette of primary red, cobalt, sunflower yellow, teal and black outlines on white', ['#f7f4ec', '#e63946', '#1d3f8c', '#f2c230', '#111111'], 'Graphic', 'africa'),
  p('redcentre', 'Desert Ochre', 'a warm desert palette of red ochre, burnt sienna, yellow ochre, white clay and charcoal', ['#2a140a', '#8a3a1a', '#c0532a', '#f2c230', '#efe2c8'], 'Warm', 'oceania'),
  p('muertos', 'Día de Muertos', 'a Día de Muertos palette of marigold orange, magenta, violet, turquoise and candle gold', ['#1a1030', '#6a1b9a', '#e4007c', '#ff8f00', '#00b7eb'], 'Festive', 'mexico'),
  p('andean', 'Andean Weave', 'an Andean textile palette of cochineal red, magenta, golden yellow, deep green and black', ['#111111', '#a3201c', '#e4007c', '#f2c230', '#1e6a3a'], 'Vivid', 'andes'),
  p('pueblo', 'Pueblo Clay', 'a Southwest clay palette of cream slip, terracotta, black paint and turquoise', ['#1a1208', '#8a3a1a', '#c9a06a', '#f2ebdc', '#2ea3a0'], 'Earthy', 'native'),
  p('aurora', 'Nordic Aurora', 'a polar-night palette of aurora green, violet glow, ice blue and deep night', ['#06101e', '#1a2a5a', '#5a2a8a', '#2ee6a0', '#bfe8ff'], 'Ethereal', 'nordic'),
  p('celtic', 'Celtic Manuscript', 'an illuminated-manuscript palette of vellum, verdigris green, vermilion, ultramarine and gold', ['#1e3a2a', '#3a8a6a', '#c8302e', '#1d3f8c', '#d4a537'], 'Antique', 'nordic'),
  p('byzantine', 'Byzantine Gold', 'an icon palette of burnished gold, imperial purple, deep red and lapis blue', ['#2a0a3a', '#5a1a6a', '#8a1a1a', '#1d3f8c', '#d4a537'], 'Sacred', 'byzantine'),
  p('khokhloma', 'Khokhloma', 'a Russian lacquer palette of black, cinnabar red and gleaming gold', ['#0d0c10', '#3a1a10', '#c8102e', '#d4a537', '#f2d68a'], 'Folk', 'russia'),
  p('gzhel', 'Gzhel Blue', 'a porcelain palette of cobalt blue on brilliant white', ['#0b1e5a', '#1d3f8c', '#5a7ac8', '#b8c8ee', '#f7f8fb'], 'Crisp', 'russia'),
  p('ethiopian', 'Highland Bright', 'an Ethiopian painting palette of saffron yellow, red, green and indigo on warm earth', ['#3a2414', '#c8102e', '#1e7a3a', '#f2c230', '#1d3f8c'], 'Bright', 'ethiopia'),
  p('tapa', 'Tapa Bark', 'a barkcloth palette of natural beige, umber, burnt brown and black', ['#1a0e06', '#4a2a14', '#8a5a2a', '#d9b98a', '#efe2c8'], 'Natural', 'oceania'),
  p('balinese', 'Tropical Temple', 'a Balinese palette of frangipani white, jungle green, temple gold and hibiscus red', ['#123a1a', '#3a7a3a', '#d4a537', '#c8302e', '#fbf3e0'], 'Lush', 'seasia'),
  p('thangka', 'Mineral Pigment', 'a Himalayan mineral palette of malachite green, azurite blue, cinnabar red and gold', ['#1a1a2a', '#1e5a6a', '#2a7a5a', '#a3201c', '#d4a537'], 'Contemplative', 'himalaya'),
  p('afrofuturist', 'Afrofuturist Glow', 'an Afrofuturist palette of cosmic violet, electric magenta, solar gold and teal', ['#1a0638', '#3a0ca3', '#f72585', '#f2c230', '#2ec4b6'], 'Cosmic', 'contemporary'),
];


export const PALETTE_INDEX: Record<string, Palette> = Object.fromEntries(PALETTES.map((x) => [x.id, x]));
