import type { VisionCat, VisionLabel } from './labels';

export interface LabelBank {
  dim: number;
  keys: string[];
  vecs: Float32Array; // keys.length × dim, unit length
}

export function decodeBank(b64: string, keys: string[], scales: number[], dim: number): LabelBank {
  const bin = typeof atob === 'function' ? atob(b64) : Buffer.from(b64, 'base64').toString('binary');
  const vecs = new Float32Array(keys.length * dim);
  for (let i = 0; i < keys.length * dim; i++) {
    let b = bin.charCodeAt(i);
    if (b > 127) b -= 256;
    vecs[i] = b * scales[Math.floor(i / dim)];
  }
  return { dim, keys, vecs };
}

export interface Scored {
  cat: VisionCat;
  id: string;
  label: string;
  score: number; // softmax probability within its category
  sim: number; // raw cosine similarity
}

/** Zero-shot: cosine similarity × 100 (CLIP logit scale), softmax within each category. */
export function scoreImage(embed: ArrayLike<number>, bank: LabelBank, labels: VisionLabel[]): Record<VisionCat, Scored[]> {
  const n = Math.hypot(...Array.from(embed));
  const e = Array.from(embed, (x) => x / (n || 1));
  const byCat = {} as Record<VisionCat, Scored[]>;
  const index = new Map(labels.map((l) => [`${l.cat}|${l.id}`, l]));
  bank.keys.forEach((key, li) => {
    const l = index.get(key);
    if (!l) return;
    let s = 0;
    for (let k = 0; k < bank.dim; k++) s += e[k] * bank.vecs[li * bank.dim + k];
    (byCat[l.cat] ||= []).push({ cat: l.cat, id: l.id, label: l.label, sim: s, score: 0 });
  });
  for (const cat of Object.keys(byCat) as VisionCat[]) {
    const arr = byCat[cat];
    const mx = Math.max(...arr.map((a) => a.sim));
    const ex = arr.map((a) => Math.exp((a.sim - mx) * 100));
    const sum = ex.reduce((a, b) => a + b, 0);
    arr.forEach((a, i) => (a.score = ex[i] / sum));
    arr.sort((a, b) => b.score - a.score);
  }
  return byCat;
}
