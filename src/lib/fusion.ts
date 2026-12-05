import type { FusionItem, Role, StudioState } from '../types';

export const FUSION_MIN = 2;
export const FUSION_MAX = 5;

/** Split 100 into n integer weights that sum to exactly 100 (remainder goes to the first items). */
export function equalWeights(n: number): number[] {
  if (n <= 0) return [];
  const base = Math.floor(100 / n);
  const rem = 100 - base * n;
  return Array.from({ length: n }, (_, i) => base + (i < rem ? 1 : 0));
}

export function totalWeight(items: FusionItem[]): number {
  return items.reduce((s, x) => s + (Number.isFinite(x.weight) ? x.weight : 0), 0);
}

/** Roles from weight rank: highest = primary, next = secondary, the rest = accent. */
export function rolesByWeight(items: FusionItem[]): FusionItem[] {
  const order = [...items].map((x, i) => ({ x, i })).sort((a, b) => b.x.weight - a.x.weight || a.i - b.i);
  const roleOf = new Map<number, Role>();
  order.forEach((o, rank) => roleOf.set(o.i, rank === 0 ? 'primary' : rank === 1 ? 'secondary' : 'accent'));
  return items.map((x, i) => ({ ...x, role: roleOf.get(i) as Role }));
}

export interface FusionValidation {
  ok: boolean;
  total: number;
  errors: string[];
}

export function validateFusion(items: FusionItem[]): FusionValidation {
  const errors: string[] = [];
  const total = totalWeight(items);
  if (items.length < FUSION_MIN) errors.push(`Select at least ${FUSION_MIN} styles (currently ${items.length}).`);
  if (items.length > FUSION_MAX) errors.push(`Select no more than ${FUSION_MAX} styles.`);
  if (total !== 100) errors.push(`Influences must total exactly 100% (currently ${total}%).`);
  if (items.some((x) => x.weight < 1)) errors.push('Every style needs at least 1% influence.');
  if (items.length >= FUSION_MIN && !items.some((x) => x.role === 'primary')) errors.push('Assign one style the Primary role.');
  if (items.filter((x) => x.role === 'primary').length > 1) errors.push('Only one style can be Primary.');
  return { ok: errors.length === 0, total, errors };
}

type Fusion = StudioState['fusion'];

export function addFusionItem(f: Fusion, item: Omit<FusionItem, 'weight' | 'role'>): Fusion {
  if (f.items.length >= FUSION_MAX || f.items.some((x) => x.id === item.id)) return f;
  const remaining = Math.max(0, 100 - totalWeight(f.items));
  let items: FusionItem[] = [...f.items, { ...item, weight: remaining, role: 'accent' }];
  if (f.mode === 'equal') {
    const w = equalWeights(items.length);
    items = items.map((x, i) => ({ ...x, weight: w[i] }));
  }
  items = autoRoleNew(items);
  return { ...f, items, finalized: false };
}

function autoRoleNew(items: FusionItem[]): FusionItem[] {
  const out = [...items];
  const last = out[out.length - 1];
  const hasP = out.slice(0, -1).some((x) => x.role === 'primary');
  const hasS = out.slice(0, -1).some((x) => x.role === 'secondary');
  out[out.length - 1] = { ...last, role: !hasP ? 'primary' : !hasS ? 'secondary' : 'accent' };
  return out;
}

export function removeFusionItem(f: Fusion, id: string): Fusion {
  let items = f.items.filter((x) => x.id !== id);
  if (f.mode === 'equal') {
    const w = equalWeights(items.length);
    items = items.map((x, i) => ({ ...x, weight: w[i] }));
  }
  if (items.length && !items.some((x) => x.role === 'primary')) {
    const top = [...items].sort((a, b) => b.weight - a.weight)[0];
    items = items.map((x) => (x.id === top.id ? { ...x, role: 'primary' as Role } : x));
  }
  return { ...f, items, finalized: false };
}

export function setFusionWeight(f: Fusion, id: string, weight: number): Fusion {
  const w = Math.max(0, Math.min(100, Math.round(Number(weight) || 0)));
  return { ...f, mode: 'manual', finalized: false, items: f.items.map((x) => (x.id === id ? { ...x, weight: w } : x)) };
}

export function setFusionRole(f: Fusion, id: string, role: Role): Fusion {
  return {
    ...f,
    finalized: false,
    items: f.items.map((x) => {
      if (x.id === id) return { ...x, role };
      // keep a single primary: demote the old one
      if (role === 'primary' && x.role === 'primary') return { ...x, role: 'secondary' as Role };
      return x;
    }),
  };
}

export function distributeEqually(f: Fusion): Fusion {
  const w = equalWeights(f.items.length);
  return { ...f, mode: 'equal', finalized: false, items: f.items.map((x, i) => ({ ...x, weight: w[i] })) };
}

/** Scale manual weights proportionally so they total 100. */
export function normalizeWeights(f: Fusion): Fusion {
  const t = totalWeight(f.items);
  if (!f.items.length) return f;
  if (t === 0) return distributeEqually(f);
  const raw = f.items.map((x) => (x.weight / t) * 100);
  const floored = raw.map((v) => Math.max(1, Math.floor(v)));
  let diff = 100 - floored.reduce((a, b) => a + b, 0);
  const order = raw.map((v, i) => ({ i, frac: v - Math.floor(v) })).sort((a, b) => b.frac - a.frac);
  let k = 0;
  while (diff !== 0 && k < 1000) {
    const idx = order[k % order.length].i;
    if (diff > 0) { floored[idx]++; diff--; } else if (floored[idx] > 1) { floored[idx]--; diff++; }
    k++;
  }
  return { ...f, mode: 'manual', finalized: false, items: f.items.map((x, i) => ({ ...x, weight: floored[i] })) };
}

export function finalizeFusion(f: Fusion): Fusion {
  return validateFusion(f.items).ok ? { ...f, finalized: true } : { ...f, finalized: false };
}
