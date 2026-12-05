// Map arbitrary hex colours to evocative natural-language names for the prompt.
const NAMED: [string, string][] = [
  ['black', '#000000'], ['charcoal', '#333333'], ['slate grey', '#6b7280'], ['silver', '#c0c0c0'], ['white', '#ffffff'], ['ivory', '#fffff0'], ['cream', '#f3e9d2'],
  ['crimson', '#b0102e'], ['scarlet', '#ff2400'], ['coral', '#ff7f50'], ['blush pink', '#f4c2c2'], ['hot pink', '#ff69b4'], ['magenta', '#e4007c'], ['burgundy', '#800020'],
  ['burnt orange', '#cc5500'], ['tangerine', '#f28500'], ['saffron', '#ff9933'], ['amber', '#ffbf00'], ['mustard', '#e1ad01'], ['gold', '#d4af37'], ['lemon yellow', '#fff44f'],
  ['olive', '#708238'], ['lime green', '#7fdc32'], ['emerald', '#2e8b57'], ['forest green', '#1f4d2b'], ['sage', '#9caf88'], ['mint', '#aaf0d1'], ['jade', '#00a86b'],
  ['teal', '#008080'], ['turquoise', '#30d5c8'], ['cyan', '#00e5ff'], ['sky blue', '#87ceeb'], ['cobalt blue', '#0047ab'], ['navy', '#1b2a52'], ['indigo', '#3f00a8'], ['ultramarine', '#2a3fbf'],
  ['lavender', '#c9b6f2'], ['violet', '#8f00ff'], ['plum', '#6e2c5f'], ['mauve', '#b784a7'],
  ['terracotta', '#c4622d'], ['ochre', '#cc7722'], ['sienna', '#a0522d'], ['chocolate brown', '#5c3317'], ['sand', '#d8c3a0'], ['taupe', '#8b7d6b'], ['rose gold', '#b76e79'], ['copper', '#b87333'],
];

function rgb(hex: string): [number, number, number] {
  const h = hex.replace('#', '');
  const v = h.length === 3 ? h.split('').map((c) => c + c).join('') : h.padEnd(6, '0');
  return [parseInt(v.slice(0, 2), 16), parseInt(v.slice(2, 4), 16), parseInt(v.slice(4, 6), 16)];
}

export function colourName(hex: string): string {
  const [r, g, b] = rgb(hex);
  let best = NAMED[0][0];
  let bestD = Infinity;
  for (const [name, h] of NAMED) {
    const [r2, g2, b2] = rgb(h);
    const rm = (r + r2) / 2;
    const d = (2 + rm / 256) * (r - r2) ** 2 + 4 * (g - g2) ** 2 + (2 + (255 - rm) / 256) * (b - b2) ** 2;
    if (d < bestD) { bestD = d; best = name; }
  }
  return best;
}

export function paletteSentenceFromHex(hexes: string[]): string {
  const names = Array.from(new Set(hexes.map(colourName)));
  if (names.length === 0) return '';
  if (names.length === 1) return `a palette of ${names[0]}`;
  return `a palette of ${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
}
