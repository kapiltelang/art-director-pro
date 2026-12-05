import type { Option } from '../types';
import { svg, defs, lin, rect, circle, swatchBand } from '../thumbs/svg';

export interface Palette extends Option {
  colors: string[];
}

const p = (id: string, label: string, phrase: string, colors: string[], mood: string): Palette => {
  const [a, b, c, d, e] = colors;
  // Each tile = soft gradient "painting" of the palette + a swatch strip.
  const inner =
    defs(lin('g', [a, b, c], 1, 1)) +
    rect(0, 0, 100, 72, 'url(#g)') +
    circle(68, 30, 16, d, 'opacity="0.9"') +
    circle(30, 50, 10, e, 'opacity="0.85"') +
    swatchBand(colors, 72, 28);
  return { id: `pal.${id}`, label, phrase, colors, hint: mood, thumb: svg(`pl${id}`, inner, a) };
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
  p('holi', 'Holi Festival', 'an exuberant Holi festival palette of magenta, saffron, green and turquoise', ['#e4007c', '#ff9933', '#ffd500', '#00a651', '#00b7eb'], 'Festive'),
  p('rajasthan', 'Royal Rajasthan', 'a royal Rajasthani palette of indigo, saffron, pink and gold', ['#1a237e', '#e65100', '#ec407a', '#ffb300', '#fff3e0'], 'Regal'),
  p('cyber', 'Cyber Lime', 'a toxic cyber palette of acid lime and deep charcoal', ['#0b0f0c', '#1f2a22', '#39ff14', '#b4ff6a', '#e8ffe0'], 'Futurist'),
  p('blush', 'Rose Gold', 'a rose-gold palette of blush, copper and champagne', ['#3b2a2a', '#b76e79', '#e8b4a0', '#f2d0b8', '#fbefe6'], 'Romantic'),
  p('stormy', 'Stormy Slate', 'a moody storm palette of slate, gunmetal and electric yellow', ['#1b1f27', '#3c4553', '#6c7a89', '#a9b4c2', '#f5d547'], 'Brooding'),
  p('candy', 'Candy Pop', 'a sugary candy palette of bubblegum, lemon and sky blue', ['#ff6fb5', '#ffb5e8', '#fff07a', '#8de4ff', '#ffffff'], 'Playful'),
  p('autumn', 'Autumn Harvest', 'an autumn palette of rust, mustard and burgundy', ['#5b1a18', '#a63a1c', '#d77a29', '#e3b23c', '#6b4226'], 'Cozy'),
];

export const PALETTE_INDEX: Record<string, Palette> = Object.fromEntries(PALETTES.map((x) => [x.id, x]));
