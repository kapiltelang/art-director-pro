import { describe, it, expect } from 'vitest';
import { AD_CATEGORIES } from '../../src/data/artDirection';
import { ARTISTS } from '../../src/data/artists';
import { STYLES } from '../../src/data/styles';
import { MATERIALS } from '../../src/data/materials';
import { PALETTES } from '../../src/data/colours';
import { customThumb } from '../../src/thumbs/svg';
import type { Option } from '../../src/types';

const groups: [string, Option[]][] = [
  ...AD_CATEGORIES.map((c) => [`Art Direction / ${c.label}`, c.options] as [string, Option[]]),
  ['Artists', ARTISTS],
  ['Styles', STYLES],
  ['Materials', MATERIALS],
  ['Colours', PALETTES],
];
const all = groups.flatMap(([, o]) => o);
// Visual content without the per-thumbnail id namespace, so two identical drawings would still collide.
const visual = (svg: string) => svg.replace(/data-k="[^"]*"/, '').replace(/(id="|url\(#|href="#)[a-z0-9]+-/gi, '$1');

describe('gallery thumbnails', () => {
  it('has the required coverage', () => {
    expect(AD_CATEGORIES.map((c) => c.id)).toEqual([
      'composition', 'focal', 'flow', 'space', 'perspective', 'storytelling', 'integration', 'intention', 'lighting', 'texture', 'finish', 'constraints',
    ]);
    expect(ARTISTS.length).toBeGreaterThanOrEqual(24);
    expect(STYLES.length).toBeGreaterThanOrEqual(30);
    expect(MATERIALS.length).toBeGreaterThanOrEqual(24);
    expect(PALETTES.length).toBeGreaterThanOrEqual(20);
    for (const g of ['Paint', 'Paper', 'Photography', 'Ink', 'Drawing', '3D']) expect(MATERIALS.some((m) => m.hint === g), g).toBe(true);
    expect(MATERIALS.some((m) => m.id === 'mat.charcoal')).toBe(true);
  });
  it.each(groups)('%s: every option has its own distinct thumbnail', (_name, opts) => {
    const seen = new Map<string, string>();
    for (const o of opts) {
      const v = visual(o.thumb);
      expect(seen.has(v), `${o.id} duplicates ${seen.get(v)}`).toBe(false);
      seen.set(v, o.id);
    }
  });
  it(`all ${all.length} thumbnails are globally unique and well-formed`, () => {
    const set = new Set(all.map((o) => visual(o.thumb)));
    expect(set.size).toBe(all.length);
    const ids = new Set(all.map((o) => o.id));
    expect(ids.size).toBe(all.length);
    for (const o of all) {
      expect(o.thumb.startsWith('<svg'), o.id).toBe(true);
      expect(o.thumb.endsWith('</svg>'), o.id).toBe(true);
      expect(o.thumb).not.toMatch(/undefined|NaN/);
      expect(o.thumb.length).toBeGreaterThan(200); // a real drawing, not a placeholder
    }
  });
  it('SVG ids are namespaced so inline thumbnails never clash', () => {
    const idCount = new Map<string, number>();
    for (const o of all) for (const m of o.thumb.matchAll(/id="([^"]+)"/g)) idCount.set(m[1], (idCount.get(m[1]) || 0) + 1);
    const dup = [...idCount].filter(([, n]) => n > 1);
    expect(dup).toEqual([]);
  });
  it('custom entries get unique generated thumbnails', () => {
    const a = customThumb('x1', 'Kerala mural');
    const b = customThumb('x2', 'Warli tribal art');
    expect(visual(a)).not.toBe(visual(b));
  });
});
