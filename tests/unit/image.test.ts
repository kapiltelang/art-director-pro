import { describe, it, expect } from 'vitest';
import { FEATURES } from '../../src/features';
import sharp from 'sharp';
import { analysePixels, kmeans, nearestAspect } from '../../src/lib/imageStats';
import { analysisSuggestions, recreatePrompt } from '../../src/lib/analysis';
import { decodeBank, scoreImage } from '../../src/vision/score';
import { EMBED_B64, EMBED_DIM, EMBED_KEYS, EMBED_SCALES } from '../../src/vision/embeds.gen';
import { VISION_LABELS } from '../../src/vision/labels';
import { applySuggestion } from '../../src/lib/suggest';
import { defaultState } from '../../src/lib/state';
import { buildPrompt } from '../../src/lib/prompt';
import { assertClean } from './helpers';

async function load(file: string, max = 160) {
  const img = sharp(`tests/fixtures/${file}`);
  const meta = await img.metadata();
  const { data, info } = await img.resize(max, max, { fit: 'inside', withoutEnlargement: true }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  return { px: new Uint8ClampedArray(data.buffer, data.byteOffset, data.length), w: info.width, h: info.height, ow: meta.width!, oh: meta.height! };
}
const dist = (a: string, b: number[]) => Math.hypot(...[1, 3, 5].map((i, j) => parseInt(a.slice(i, i + 2), 16) - b[j]));

describe.skipIf(!FEATURES.imageAnalysis)('on-device palette extraction', () => {
  it('finds the three exact colours of a synthetic test image in equal shares', async () => {
    const { px, w, h, ow, oh } = await load('blocks.png');
    const a = analysePixels(px, w, h, ow, oh);
    expect(a.palette).toHaveLength(3); // near-identical clusters are merged
    for (const c of [[220, 30, 40], [30, 160, 70], [30, 60, 200]]) expect(Math.min(...a.palette.map((s) => dist(s.hex, c)))).toBeLessThan(6);
    for (const s of a.palette) { expect(s.share).toBeGreaterThan(0.3); expect(s.share).toBeLessThan(0.37); expect(s.name.length).toBeGreaterThan(2); }
    expect(a.aspect).toBe('3:2');
  });
  it('real image (Hokusai, The Great Wave): blue/cream palette, landscape aspect, sensible stats', async () => {
    const { px, w, h, ow, oh } = await load('wave.jpg');
    const a = analysePixels(px, w, h, ow, oh);
    expect(a.palette.length).toBeGreaterThanOrEqual(4);
    const shareSum = a.palette.reduce((x, s) => x + s.share, 0);
    expect(shareSum).toBeGreaterThan(0.99);
    expect(a.palette.every((s) => /^#[0-9a-f]{6}$/.test(s.hex))).toBe(true);
    // dominant hues: cream sky/foam and Prussian blue
    expect(a.palette.some((s) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(s.hex.slice(i, i + 2), 16)); return b > r + 15; })).toBe(true);
    expect(a.palette.some((s) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(s.hex.slice(i, i + 2), 16)); return r > 170 && g > 150 && b > 110; })).toBe(true);
    expect(['3:2', '16:9', '4:3']).toContain(a.aspect);
    expect(a.brightness).toBeGreaterThan(0.3);
    expect(a.brightness).toBeLessThan(0.9);
    expect(a.warmth).toBeLessThan(0.5);
    // deterministic
    expect(analysePixels(px, w, h, ow, oh).palette).toEqual(a.palette);
  });
  it('dark photo of a tiger reads as warm', async () => {
    const { px, w, h, ow, oh } = await load('tiger.jpg');
    const a = analysePixels(px, w, h, ow, oh);
    expect(a.warmth).toBeGreaterThan(0);
  });
  it('nearestAspect and kmeans edge cases', () => {
    expect(nearestAspect(1080, 1920)).toBe('9:16');
    expect(nearestAspect(1000, 1000)).toBe('1:1');
    expect(kmeans(new Uint8ClampedArray([10, 20, 30, 255]), 6)).toHaveLength(1);
  });
});

describe.skipIf(!FEATURES.imageAnalysis)('image results become pending suggestions', () => {
  it('pixels-only analysis: palette with hexes, closest preset, aspect, all pending', async () => {
    const { px, w, h, ow, oh } = await load('wave.jpg');
    const stats = analysePixels(px, w, h, ow, oh);
    const sug = analysisSuggestions({ stats });
    expect(sug.every((s) => s.status === 'pending' && s.source === 'image')).toBe(true);
    const pal = sug.find((s) => s.apply?.kind === 'customColour');
    expect(pal?.apply && 'hexes' in pal.apply && pal.apply.hexes?.length).toBeGreaterThanOrEqual(4);
    expect(sug.some((s) => s.apply?.kind === 'palette')).toBe(true);
    expect(sug.some((s) => s.apply?.kind === 'aspect')).toBe(true);
    // Approving applies them; the prompt stays clean
    const st = defaultState(); st.subject.main = 'a wave';
    for (const s of sug) applySuggestion(st, s);
    const p = buildPrompt(st, 'flux');
    assertClean(p);
    expect(p).toMatch(/#[0-9a-f]{6}/);
  });
  it('vision: style suggestions suppressed for photos, kept for artworks; caption beats CLIP subject', async () => {
    const { px, w, h, ow, oh } = await load('blocks.png');
    const stats = analysePixels(px, w, h, ow, oh);
    const sc = (cat: string, id: string, label: string, score: number) => ({ cat, id, label, score, sim: 0.3 }) as never;
    const vision = {
      kind: [sc('kind', 'photo', 'photograph', 0.8)], style: [sc('style', 'style.ukiyoe', 'Ukiyo-e', 0.9)], medium: [], lighting: [], mood: [], composition: [],
      subject: [sc('subject', 'tiger', 'a tiger', 0.9)],
    } as never;
    expect(analysisSuggestions({ stats, vision }).some((s) => s.category === 'styles')).toBe(false);
    const art = { ...(vision as object), kind: [sc('kind', 'painting', 'painting', 0.8)] } as never;
    expect(analysisSuggestions({ stats, vision: art }).some((s) => s.apply?.kind === 'style')).toBe(true);
    const withCap = analysisSuggestions({ stats, vision: art, caption: 'The image shows a large wave crashing over small boats.' });
    expect(withCap.find((s) => s.category === 'subject')?.text).toBe('a large wave crashing over small boats');
    const rp = recreatePrompt({ stats, vision: art, caption: 'The image shows a large wave crashing over small boats.' }, 'midjourney');
    expect(rp.startsWith('A large wave crashing over small boats')).toBe(true);
    expect(rp).toContain('Ukiyo-e');
    assertClean(rp);
  });
});

describe.skipIf(!FEATURES.imageAnalysis)('zero-shot scoring against the precomputed label bank', () => {
  const bank = decodeBank(EMBED_B64, EMBED_KEYS, EMBED_SCALES, EMBED_DIM);
  it('bank covers every label with unit-length vectors', () => {
    expect(bank.keys.length).toBe(VISION_LABELS.length);
    for (let i = 0; i < bank.keys.length; i += 37) {
      const v = bank.vecs.subarray(i * EMBED_DIM, (i + 1) * EMBED_DIM);
      expect(Math.hypot(...v)).toBeGreaterThan(0.97);
      expect(Math.hypot(...v)).toBeLessThan(1.03);
    }
  });
  it('an embedding equal to a label text vector ranks that label first, softmax sums to 1', () => {
    const i = bank.keys.indexOf('style|style.ukiyoe');
    expect(i).toBeGreaterThan(-1);
    const r = scoreImage(bank.vecs.subarray(i * EMBED_DIM, (i + 1) * EMBED_DIM), bank, VISION_LABELS);
    expect(r.style[0].id).toBe('style.ukiyoe');
    expect(r.style.reduce((a, s) => a + s.score, 0)).toBeCloseTo(1, 5);
  });
});

describe.skipIf(!FEATURES.imageAnalysis)('caption cleaning', () => {
  it('drops Florence-2 stock openers and keeps the first sentence', async () => {
    const { captionSubject } = await import('../../src/lib/analysis');
    expect(captionSubject('In this image we can see a tiger. In the background of the image there are plants.')).toBe('a tiger');
    expect(captionSubject('In this image I can see few vehicles on the road. I can also see people.')).toBe('few vehicles on the road');
    expect(captionSubject('A painting of three women sitting in a field.')).toBe('A painting of three women sitting in a field');
    expect(captionSubject('The image shows a large wave crashing over small boats.')).toBe('a large wave crashing over small boats');
  });
});
