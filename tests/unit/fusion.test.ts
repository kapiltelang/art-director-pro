import { describe, it, expect } from 'vitest';
import {
  equalWeights, addFusionItem, removeFusionItem, setFusionWeight, setFusionRole, distributeEqually, normalizeWeights,
  validateFusion, finalizeFusion, rolesByWeight, FUSION_MAX,
} from '../../src/lib/fusion';
import { defaultState } from '../../src/lib/state';
import { STYLES } from '../../src/data/styles';

const empty = () => defaultState().fusion;
const add = (f: ReturnType<typeof empty>, i: number) => addFusionItem(f, { id: STYLES[i].id, name: STYLES[i].label, custom: false });

describe('equal distribution', () => {
  it.each([1, 2, 3, 4, 5, 6, 7])('splits 100 into %i integer parts that sum to 100', (n) => {
    const w = equalWeights(n);
    expect(w).toHaveLength(n);
    expect(w.reduce((a, b) => a + b, 0)).toBe(100);
    expect(Math.max(...w) - Math.min(...w)).toBeLessThanOrEqual(1);
  });
  it('3 styles -> 34/33/33', () => expect(equalWeights(3)).toEqual([34, 33, 33]));
});

describe('selection limits (2–5)', () => {
  it('one style cannot be finalized', () => {
    const f = add(empty(), 0);
    expect(f.items[0].weight).toBe(100);
    expect(validateFusion(f.items).ok).toBe(false);
    expect(finalizeFusion(f).finalized).toBe(false);
  });
  it('allows up to 5 and ignores a 6th', () => {
    let f = empty();
    for (let i = 0; i < 6; i++) f = add(f, i);
    expect(f.items).toHaveLength(FUSION_MAX);
    expect(f.items.reduce((a, x) => a + x.weight, 0)).toBe(100);
  });
  it('rejects duplicates', () => {
    const f = add(add(empty(), 0), 0);
    expect(f.items).toHaveLength(1);
  });
  it('custom styles count toward the limit and can be finalized', () => {
    let f = add(empty(), 0);
    f = addFusionItem(f, { id: 'custom:kerala-mural', name: 'Kerala mural', custom: true });
    expect(f.items).toHaveLength(2);
    expect(finalizeFusion(f).finalized).toBe(true);
  });
});

describe('100% rule and manual weighting', () => {
  it('manual change breaks 100% and blocks finalize until fixed', () => {
    let f = add(add(add(empty(), 0), 1), 2);
    expect(validateFusion(f.items).ok).toBe(true);
    f = setFusionWeight(f, f.items[0].id, 60);
    expect(f.mode).toBe('manual');
    const v = validateFusion(f.items);
    expect(v.total).toBe(126);
    expect(v.ok).toBe(false);
    expect(v.errors.join(' ')).toMatch(/exactly 100%/);
    expect(finalizeFusion(f).finalized).toBe(false);
    f = setFusionWeight(f, f.items[1].id, 20);
    f = setFusionWeight(f, f.items[2].id, 20);
    expect(validateFusion(f.items).ok).toBe(true);
    expect(finalizeFusion(f).finalized).toBe(true);
  });
  it('a 0% style is invalid even if total is 100', () => {
    let f = add(add(empty(), 0), 1);
    f = setFusionWeight(f, f.items[0].id, 100);
    f = setFusionWeight(f, f.items[1].id, 0);
    expect(validateFusion(f.items).ok).toBe(false);
  });
  it('clamps weights to 0–100 integers', () => {
    let f = add(add(empty(), 0), 1);
    f = setFusionWeight(f, f.items[0].id, 250.7);
    expect(f.items[0].weight).toBe(100);
    f = setFusionWeight(f, f.items[0].id, -5);
    expect(f.items[0].weight).toBe(0);
  });
  it('normalize scales any weights to exactly 100', () => {
    let f = add(add(add(empty(), 0), 1), 2);
    f = setFusionWeight(f, f.items[0].id, 70);
    f = setFusionWeight(f, f.items[1].id, 70);
    f = setFusionWeight(f, f.items[2].id, 10);
    f = normalizeWeights(f);
    expect(f.items.reduce((a, x) => a + x.weight, 0)).toBe(100);
    expect(f.items[0].weight).toBeGreaterThan(f.items[2].weight);
  });
  it('equal distribution restores 100 after manual edits', () => {
    let f = add(add(add(add(empty(), 0), 1), 2), 3);
    f = setFusionWeight(f, f.items[0].id, 90);
    f = distributeEqually(f);
    expect(f.items.map((x) => x.weight)).toEqual([25, 25, 25, 25]);
    expect(f.mode).toBe('equal');
  });
  it('any edit re-opens a finalized fusion', () => {
    let f = finalizeFusion(add(add(empty(), 0), 1));
    expect(f.finalized).toBe(true);
    expect(setFusionWeight(f, f.items[0].id, 50).finalized).toBe(false);
    expect(setFusionRole(f, f.items[1].id, 'accent').finalized).toBe(false);
    expect(add(f, 3).finalized).toBe(false);
    expect(removeFusionItem(f, f.items[0].id).finalized).toBe(false);
  });
});

describe('roles', () => {
  it('auto-assigns Primary, Secondary, then Accent on add', () => {
    let f = empty();
    for (let i = 0; i < 4; i++) f = add(f, i);
    expect(f.items.map((x) => x.role)).toEqual(['primary', 'secondary', 'accent', 'accent']);
  });
  it('only one primary: promoting another demotes the old primary', () => {
    let f = add(add(add(empty(), 0), 1), 2);
    f = setFusionRole(f, f.items[2].id, 'primary');
    expect(f.items.filter((x) => x.role === 'primary').map((x) => x.id)).toEqual([f.items[2].id]);
    expect(validateFusion(f.items).ok).toBe(true);
  });
  it('rolesByWeight ranks by influence', () => {
    let f = add(add(add(empty(), 0), 1), 2);
    f = setFusionWeight(f, f.items[0].id, 10);
    f = setFusionWeight(f, f.items[1].id, 30);
    f = setFusionWeight(f, f.items[2].id, 60);
    expect(rolesByWeight(f.items).map((x) => x.role)).toEqual(['accent', 'secondary', 'primary']);
  });
  it('removing the primary promotes the heaviest remaining style', () => {
    let f = add(add(add(empty(), 0), 1), 2);
    f = removeFusionItem(f, f.items[0].id);
    expect(f.items.some((x) => x.role === 'primary')).toBe(true);
    expect(f.items.reduce((a, x) => a + x.weight, 0)).toBe(100);
  });
});
