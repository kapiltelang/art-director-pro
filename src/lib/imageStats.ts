// On-device image analysis: palette (k-means), tone statistics and rough composition.
// Pure functions over RGBA pixel arrays so they run in the browser and in unit tests alike.
import { ASPECTS } from '../data/promptOptions';
import { colourName } from './colorNames';
import { PALETTES } from '../data/colours';

export interface Swatch {
  hex: string;
  name: string;
  share: number; // 0..1
}

export interface ImageAnalysis {
  width: number;
  height: number;
  aspect: string;
  palette: Swatch[];
  brightness: number; // 0..1 mean luma
  contrast: number; // 0..1 std of luma ×2 (clamped)
  saturation: number; // 0..1 mean HSV saturation
  warmth: number; // -1 (cool) .. 1 (warm)
  colourfulness: number; // Hasler–Süsstrunk, roughly 0..150
  edgeDensity: number; // 0..1
  centroid: { x: number; y: number }; // visual weight centre 0..1
  symmetry: number; // 0..1 (1 = mirror symmetric)
  horizon: number | null; // 0..1 from top, if a strong horizontal band exists
  composition: string[]; // AD composition ids suggested
  words: string[]; // human-readable descriptors
  nearestPalette: string; // catalogue palette id
}

const hex2 = (n: number) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0');
export const toHex = (r: number, g: number, b: number) => `#${hex2(r)}${hex2(g)}${hex2(b)}`;

/** Deterministic k-means++ on RGB samples. Returns clusters sorted by population. */
export function kmeans(px: Uint8ClampedArray | number[], k = 6, iters = 14, maxSamples = 6000): Swatch[] {
  const n = Math.floor(px.length / 4);
  const step = Math.max(1, Math.floor(n / maxSamples));
  const pts: number[][] = [];
  for (let i = 0; i < n; i += step) {
    const a = px[i * 4 + 3];
    if (a !== undefined && a < 128) continue;
    pts.push([px[i * 4], px[i * 4 + 1], px[i * 4 + 2]]);
  }
  if (!pts.length) return [];
  let seed = 7;
  const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const d2 = (a: number[], b: number[]) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;
  const centers: number[][] = [pts[Math.floor(rand() * pts.length)].slice()];
  while (centers.length < Math.min(k, pts.length)) {
    const dist = pts.map((p) => Math.min(...centers.map((c) => d2(p, c))));
    const sum = dist.reduce((a, b) => a + b, 0);
    if (sum === 0) break;
    let r = rand() * sum;
    let idx = 0;
    for (; idx < dist.length - 1 && r > dist[idx]; idx++) r -= dist[idx];
    centers.push(pts[idx].slice());
  }
  const assign = new Array(pts.length).fill(0);
  for (let it = 0; it < iters; it++) {
    for (let i = 0; i < pts.length; i++) {
      let best = 0, bd = Infinity;
      for (let c = 0; c < centers.length; c++) { const d = d2(pts[i], centers[c]); if (d < bd) { bd = d; best = c; } }
      assign[i] = best;
    }
    const sums = centers.map(() => [0, 0, 0, 0]);
    for (let i = 0; i < pts.length; i++) { const s = sums[assign[i]]; s[0] += pts[i][0]; s[1] += pts[i][1]; s[2] += pts[i][2]; s[3]++; }
    sums.forEach((s, c) => { if (s[3]) centers[c] = [s[0] / s[3], s[1] / s[3], s[2] / s[3]]; });
  }
  const counts = centers.map(() => 0);
  for (const a of assign) counts[a]++;
  let sw = centers.map((c, i) => ({ c, share: counts[i] / pts.length })).filter((x) => x.share > 0);
  // merge near-identical clusters
  sw.sort((a, b) => b.share - a.share);
  const merged: typeof sw = [];
  for (const s of sw) {
    const m = merged.find((x) => d2(x.c, s.c) < 18 ** 2);
    if (m) { const t = m.share + s.share; m.c = m.c.map((v, j) => (v * m.share + s.c[j] * s.share) / t); m.share = t; } else merged.push({ c: s.c.slice(), share: s.share });
  }
  sw = merged.sort((a, b) => b.share - a.share);
  return sw.map(({ c, share }) => { const hex = toHex(c[0], c[1], c[2]); return { hex, name: colourName(hex), share: Math.round(share * 1000) / 1000 }; });
}

export function nearestAspect(w: number, h: number): string {
  const r = w / h;
  let best = ASPECTS[0].id, bd = Infinity;
  for (const a of ASPECTS) { const d = Math.abs(Math.log(r / (a.w / a.h))); if (d < bd) { bd = d; best = a.id; } }
  return best;
}

function rgbHex(h: string) { return [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)); }

export function nearestPaletteId(palette: Swatch[]): string {
  let best = PALETTES[0].id, bd = Infinity;
  for (const p of PALETTES) {
    const pc = p.colors.map(rgbHex);
    let d = 0;
    for (const s of palette.slice(0, 5)) {
      const c = rgbHex(s.hex);
      d += s.share * Math.min(...pc.map((q) => Math.sqrt((q[0] - c[0]) ** 2 + (q[1] - c[1]) ** 2 + (q[2] - c[2]) ** 2)));
    }
    if (d < bd) { bd = d; best = p.id; }
  }
  return best;
}

/** Analyse RGBA pixels of a (downscaled) image. `origW/origH` keep the true aspect ratio. */
export function analysePixels(px: Uint8ClampedArray, w: number, h: number, origW = w, origH = h, k = 6): ImageAnalysis {
  const n = w * h;
  const luma = new Float32Array(n);
  let sumL = 0, sumS = 0, sumWarm = 0;
  let sRG = 0, sYB = 0, sRG2 = 0, sYB2 = 0;
  for (let i = 0; i < n; i++) {
    const r = px[i * 4], g = px[i * 4 + 1], b = px[i * 4 + 2];
    const l = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
    luma[i] = l;
    sumL += l;
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
    sumS += mx ? (mx - mn) / mx : 0;
    sumWarm += (r - b) / 255;
    const rg = r - g, yb = 0.5 * (r + g) - b;
    sRG += rg; sYB += yb; sRG2 += rg * rg; sYB2 += yb * yb;
  }
  const brightness = sumL / n;
  let varL = 0;
  for (let i = 0; i < n; i++) varL += (luma[i] - brightness) ** 2;
  const contrast = Math.min(1, Math.sqrt(varL / n) * 2);
  const saturation = sumS / n;
  const warmth = Math.max(-1, Math.min(1, (sumWarm / n) * 2.5));
  const mRG = sRG / n, mYB = sYB / n;
  const colourfulness = Math.sqrt(Math.max(0, sRG2 / n - mRG * mRG) + Math.max(0, sYB2 / n - mYB * mYB)) + 0.3 * Math.sqrt(mRG * mRG + mYB * mYB);

  // Edge energy (Sobel-ish), centroid of visual weight, symmetry and horizon line.
  let eSum = 0, ex = 0, ey = 0, edges = 0;
  const rowE = new Float32Array(h);
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    const i = y * w + x;
    const gx = luma[i + 1] - luma[i - 1];
    const gy = luma[i + w] - luma[i - w];
    const e = Math.abs(gx) + Math.abs(gy);
    // Weight by local contrast against the mean so bright subjects on dark ground also count.
    const wgt = e + Math.abs(luma[i] - brightness) * 0.25;
    eSum += wgt; ex += wgt * x; ey += wgt * y;
    if (e > 0.12) edges++;
    rowE[y] += Math.abs(gy);
  }
  const centroid = eSum ? { x: ex / eSum / (w - 1), y: ey / eSum / (h - 1) } : { x: 0.5, y: 0.5 };
  const edgeDensity = edges / Math.max(1, (w - 2) * (h - 2));
  let symDiff = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w / 2; x++) symDiff += Math.abs(luma[y * w + x] - luma[y * w + (w - 1 - x)]);
  const symmetry = Math.max(0, 1 - (symDiff / (h * Math.floor(w / 2))) * 4);
  let hy = -1, hv = 0;
  const meanRow = rowE.reduce((a, b) => a + b, 0) / h;
  for (let y = Math.floor(h * 0.15); y < h * 0.85; y++) if (rowE[y] > hv) { hv = rowE[y]; hy = y; }
  const horizon = hy > 0 && hv > meanRow * 3 ? hy / (h - 1) : null;

  const composition: string[] = [];
  const dx = Math.abs(centroid.x - 0.5), dy = Math.abs(centroid.y - 0.5);
  if (symmetry > 0.82 && dx < 0.06) composition.push('comp.centered');
  else if (dx < 0.07 && dy < 0.07) composition.push('comp.centered');
  if ((Math.abs(centroid.x - 1 / 3) < 0.09 || Math.abs(centroid.x - 2 / 3) < 0.09) || (Math.abs(centroid.y - 1 / 3) < 0.09 || Math.abs(centroid.y - 2 / 3) < 0.09)) if (!composition.length) composition.push('comp.thirds');
  if (edgeDensity < 0.03 && contrast > 0.12) composition.push('comp.negative');
  if (!composition.length) composition.push('comp.thirds');

  const words: string[] = [];
  words.push(brightness > 0.66 ? 'bright, high-key' : brightness < 0.3 ? 'dark, low-key' : 'mid-toned');
  words.push(contrast > 0.5 ? 'high-contrast' : contrast < 0.22 ? 'soft, low-contrast' : 'balanced contrast');
  words.push(saturation > 0.5 ? 'richly saturated' : saturation < 0.15 ? 'nearly monochrome' : 'moderately saturated');
  words.push(warmth > 0.15 ? 'warm' : warmth < -0.12 ? 'cool' : 'neutral temperature');
  if (horizon !== null) words.push(`strong horizon about ${Math.round(horizon * 100)}% down`);
  if (symmetry > 0.82) words.push('near-symmetrical');
  words.push(edgeDensity > 0.18 ? 'busy, detailed' : edgeDensity < 0.04 ? 'minimal, lots of open space' : 'moderate detail');

  const palette = kmeans(px, k);
  return {
    width: origW, height: origH, aspect: nearestAspect(origW, origH), palette, brightness, contrast, saturation, warmth, colourfulness, edgeDensity, centroid, symmetry, horizon, composition, words,
    nearestPalette: nearestPaletteId(palette),
  };
}
