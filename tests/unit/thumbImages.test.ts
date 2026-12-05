import { describe, it, expect } from 'vitest';
import { existsSync, statSync, readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { STYLES } from '../../src/data/styles';
import { ARTISTS } from '../../src/data/artists';
import { MATERIALS } from '../../src/data/materials';
import { ALL_PRESETS } from '../../src/data/presets';
import { AD_CATEGORIES } from '../../src/data/artDirection';
import { THUMB_IMAGES } from '../../src/thumbs/imageManifest';

const IMAGED_AD = ['composition', 'perspective', 'intention', 'lighting', 'texture', 'finish'];
const groups: [string, { id: string; img?: string }[]][] = [
  ['styles', STYLES], ['artists', ARTISTS], ['materials', MATERIALS], ['presets', ALL_PRESETS],
  ...AD_CATEGORIES.filter((c) => IMAGED_AD.includes(c.id)).map((c) => [`ad/${c.id}`, c.options] as [string, { id: string; img?: string }[]]),
];
const file = (img: string) => `public/${img.replace(/^\.?\//, '')}`;

describe('v9.3 AI sample thumbnails', () => {
  it('expected counts', () => {
    expect(STYLES.length).toBe(98); expect(ARTISTS.length).toBe(33); expect(MATERIALS.length).toBe(52); expect(ALL_PRESETS.length).toBe(24);
    expect(Object.values(THUMB_IMAGES).flat().length).toBe(98 + 33 + 52 + 24 + 58);
  });
  it.each(groups)('%s: every option has a WebP sample that exists, is small, and is unique', (_n, opts) => {
    for (const o of opts) {
      expect(o.img, o.id).toMatch(/thumbs\/[a-z]+\/.+\.webp$/);
      const f = file(o.img!);
      expect(existsSync(f), f).toBe(true);
      const size = statSync(f).size;
      expect(size, f).toBeGreaterThan(500);
      expect(size, f).toBeLessThan(40_000);
      expect(readFileSync(f).subarray(8, 12).toString(), f).toBe('WEBP');
    }
  });
  it('no two thumbnails are the same image, and no path is shared', () => {
    const all = groups.flatMap(([, o]) => o.map((x) => x.img!));
    expect(new Set(all).size).toBe(all.length);
    const hashes = all.map((img) => createHash('sha1').update(readFileSync(file(img))).digest('hex'));
    expect(new Set(hashes).size).toBe(hashes.length);
  });
  it('options without a sample keep only the SVG (no broken requests)', () => {
    for (const c of AD_CATEGORIES.filter((c) => !IMAGED_AD.includes(c.id))) for (const o of c.options) { expect(o.img).toBeUndefined(); expect(o.thumb).toContain('<svg'); }
    for (const [, opts] of groups) for (const o of opts as { thumb?: string }[]) if ('thumb' in o) expect(o.thumb).toContain('<svg');
  });
  it('service worker caches /thumbs/ cache-first in a persistent cache', () => {
    const sw = readFileSync('public/sw.js', 'utf8');
    expect(sw).toContain("const THUMBS = 'adp-thumbs-v1'");
    expect(sw).toMatch(/includes\('\/thumbs\/'\)/);
    expect(sw).toContain('k !== THUMBS');
  });
});
