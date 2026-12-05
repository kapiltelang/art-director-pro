// Tiny SVG toolkit used to author every gallery thumbnail procedurally.
// Each thumbnail is hand-specified per option so it visually depicts that option.

export const GOLD = '#d9b26f';
export const INK = '#16131b';
export const BONE = '#efe6d6';

let counter = 0;

/** Wrap inner markup in a 100x100 SVG. Ids are namespaced with `key` so many inline SVGs can coexist. */
export function svg(key: string, inner: string, bg: string = INK): string {
  const ns = key.replace(/[^a-z0-9]/gi, '') || `t${counter++}`;
  const body = `<rect width="100" height="100" fill="${bg}"/>${inner}`
    .replace(/id="([a-zA-Z0-9_-]+)"/g, (_m, id) => `id="${ns}-${id}"`)
    .replace(/url\(#([a-zA-Z0-9_-]+)\)/g, (_m, id) => `url(#${ns}-${id})`)
    .replace(/href="#([a-zA-Z0-9_-]+)"/g, (_m, id) => `href="#${ns}-${id}"`);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice" role="img" aria-hidden="true" data-k="${ns}">${body}</svg>`;
}

/** Deterministic PRNG from a string seed. */
export function rng(seed: string): () => number {
  let h = 1779033703 ^ seed.length;
  for (let i = 0; i < seed.length; i++) {
    h = Math.imul(h ^ seed.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  let a = h >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const r1 = (n: number) => Math.round(n * 10) / 10;

export const lin = (id: string, stops: [string, string][] | string[], x2 = 0, y2 = 1) => {
  const s = (stops as (string | [string, string])[])
    .map((st, i, arr) =>
      Array.isArray(st)
        ? `<stop offset="${st[0]}" stop-color="${st[1]}"/>`
        : `<stop offset="${arr.length === 1 ? 0 : i / (arr.length - 1)}" stop-color="${st}"/>`,
    )
    .join('');
  return `<linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}">${s}</linearGradient>`;
};

export const rad = (id: string, stops: string[], cx = 0.5, cy = 0.5, r = 0.5) =>
  `<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${r}">${stops
    .map((c, i) => `<stop offset="${i / (stops.length - 1)}" stop-color="${c}"/>`)
    .join('')}</radialGradient>`;

export const defs = (...d: string[]) => `<defs>${d.join('')}</defs>`;

export const turb = (id: string, freq: number, oct = 2, type = 'fractalNoise', extra = '', seed = 1) =>
  `<filter id="${id}" x="0" y="0" width="100%" height="100%"><feTurbulence type="${type}" baseFrequency="${freq}" numOctaves="${oct}" seed="${seed}"/>${extra}</filter>`;

export const blur = (id: string, sd: number) =>
  `<filter id="${id}" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="${sd}"/></filter>`;

export const circle = (cx: number, cy: number, r: number, fill: string, extra = '') =>
  `<circle cx="${r1(cx)}" cy="${r1(cy)}" r="${r1(r)}" fill="${fill}" ${extra}/>`;

export const rect = (x: number, y: number, w: number, h: number, fill: string, extra = '') =>
  `<rect x="${r1(x)}" y="${r1(y)}" width="${r1(w)}" height="${r1(h)}" fill="${fill}" ${extra}/>`;

export const line = (x1: number, y1: number, x2: number, y2: number, stroke: string, w = 1, extra = '') =>
  `<line x1="${r1(x1)}" y1="${r1(y1)}" x2="${r1(x2)}" y2="${r1(y2)}" stroke="${stroke}" stroke-width="${w}" ${extra}/>`;

export const path = (d: string, fill = 'none', stroke = 'none', w = 1, extra = '') =>
  `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;

export const poly = (pts: number[][], fill: string, extra = '') =>
  `<polygon points="${pts.map((p) => p.map(r1).join(',')).join(' ')}" fill="${fill}" ${extra}/>`;

export const text = (x: number, y: number, s: string, fill: string, size = 10, extra = '') =>
  `<text x="${x}" y="${y}" fill="${fill}" font-size="${size}" font-family="Georgia, serif" text-anchor="middle" ${extra}>${s}</text>`;

/** Scatter of dots, for pointillism / dabs / grain. */
export function dots(seed: string, n: number, colors: string[], rMin: number, rMax: number, area = [0, 0, 100, 100], opacity = 1) {
  const r = rng(seed);
  let out = '';
  for (let i = 0; i < n; i++) {
    const x = area[0] + r() * area[2];
    const y = area[1] + r() * area[3];
    out += circle(x, y, rMin + r() * (rMax - rMin), colors[Math.floor(r() * colors.length)], opacity < 1 ? `opacity="${opacity}"` : '');
  }
  return out;
}

/** Short brush strokes (dabs) following an angle field. */
export function strokes(seed: string, n: number, colors: string[], len: number, w: number, angle: (x: number, y: number) => number, area = [0, 0, 100, 100], op = 0.9) {
  const r = rng(seed);
  let out = '';
  for (let i = 0; i < n; i++) {
    const x = area[0] + r() * area[2];
    const y = area[1] + r() * area[3];
    const a = angle(x, y);
    const dx = (Math.cos(a) * len) / 2;
    const dy = (Math.sin(a) * len) / 2;
    out += line(x - dx, y - dy, x + dx, y + dy, colors[Math.floor(r() * colors.length)], w, `stroke-linecap="round" opacity="${op}"`);
  }
  return out;
}

/** Palette stripe helper. */
export function swatchBand(colors: string[], y: number, h: number) {
  const w = 100 / colors.length;
  return colors.map((c, i) => rect(i * w, y, w + 0.4, h, c)).join('');
}

/** Generic abstract tile for user-defined custom entries, unique per text. */
export function customThumb(key: string, label: string) {
  const r = rng(label.toLowerCase());
  const hue = Math.floor(r() * 360);
  const c1 = `hsl(${hue},55%,55%)`;
  const c2 = `hsl(${(hue + 140) % 360},50%,40%)`;
  const c3 = `hsl(${(hue + 60) % 360},65%,70%)`;
  let shapes = '';
  for (let i = 0; i < 5; i++) {
    const t = r();
    const x = 10 + r() * 80, y = 10 + r() * 80, s = 10 + r() * 30;
    const col = [c1, c2, c3][i % 3];
    shapes += t < 0.33 ? circle(x, y, s / 2, col, 'opacity="0.85"') : t < 0.66 ? rect(x - s / 2, y - s / 2, s, s, col, `opacity="0.8" transform="rotate(${Math.floor(r() * 90)} ${r1(x)} ${r1(y)})"`) : poly([[x, y - s / 2], [x + s / 2, y + s / 2], [x - s / 2, y + s / 2]], col, 'opacity="0.8"');
  }
  const initial = (label.trim()[0] || '?').toUpperCase().replace(/[<>&"]/g, '');
  return svg(key, `${shapes}${text(50, 60, initial, BONE, 30, 'opacity="0.9"')}`, `hsl(${hue},25%,12%)`);
}
