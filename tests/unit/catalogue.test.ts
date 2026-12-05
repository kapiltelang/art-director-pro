import { describe, it, expect } from 'vitest';
import { ALL_PRESETS, FESTIVAL_PRESETS, QUICK_PRESETS, applyPreset } from '../../src/data/presets';
import { REGIONS } from '../../src/data/regions';
import { STYLES, STYLE_INDEX } from '../../src/data/styles';
import { PALETTES, PALETTE_INDEX } from '../../src/data/colours';
import { MATERIALS, MATERIAL_INDEX } from '../../src/data/materials';
import { MOTIFS, MOTIF_INDEX } from '../../src/data/motifs';
import { ARTISTS } from '../../src/data/artists';
import { AD_OPTION_INDEX } from '../../src/data/artDirection';
import { MOODS, ASPECTS } from '../../src/data/promptOptions';
import { defaultState } from '../../src/lib/state';
import { buildAll } from '../../src/lib/prompt';
import { assertClean } from './helpers';

describe('global regional packs', () => {
  it('every region has styles, and the major traditions requested are present', () => {
    for (const r of REGIONS) expect(STYLES.filter((s) => s.region === r.id).length, r.id).toBeGreaterThanOrEqual(1);
    const want = ['ukiyoe', 'sumie', 'nihonga', 'shanshui', 'gongbi', 'minhwa', 'persianmini', 'islamicgeo', 'ndebele', 'kente', 'tingatinga', 'adinkra', 'aboriginaldot', 'muralism', 'otomi', 'papelpicado', 'huichol', 'andean', 'pueblo', 'celtic', 'norse', 'byzantine', 'khokhloma', 'palekh', 'ethiopian', 'maori', 'balinese', 'thai', 'thangka', 'mughal', 'madhubani', 'afrofuturism', 'superflat'];
    for (const id of want) expect(STYLE_INDEX[`style.${id}`], id).toBeTruthy();
  });
  it('no single region dominates (South Asia is one pack among many)', () => {
    const counts = REGIONS.map((r) => STYLES.filter((s) => s.region === r.id).length);
    const southAsia = STYLES.filter((s) => s.region === 'southasia').length;
    expect(southAsia / STYLES.length).toBeLessThan(0.25);
    expect(REGIONS.length).toBeGreaterThanOrEqual(16);
    expect(Math.max(...counts)).toBeGreaterThan(0);
  });
  it('regional palettes, heritage materials and motifs exist across regions', () => {
    for (const id of ['diwali', 'sakura', 'obangsaek', 'lapis', 'kente', 'ndebele', 'muertos', 'andean', 'pueblo', 'celtic', 'byzantine', 'khokhloma', 'ethiopian', 'tapa', 'balinese', 'thangka']) expect(PALETTE_INDEX[`pal.${id}`], id).toBeTruthy();
    for (const id of ['goldleaf', 'pigments', 'palmleaf', 'clothscroll', 'xuan', 'urushi', 'mudcloth', 'amate', 'barkcloth']) expect(MATERIAL_INDEX[`mat.${id}`], id).toBeTruthy();
    expect(new Set(MOTIFS.map((m) => m.region)).size).toBeGreaterThanOrEqual(12);
  });
  it('culturally sensitive traditions are flagged and phrased "in the manner of", without literal sacred symbols', () => {
    const care = [...STYLES, ...MOTIFS].filter((o) => o.care);
    expect(care.length).toBeGreaterThanOrEqual(15);
    for (const id of ['style.aboriginaldot', 'style.thangka', 'style.pueblo', 'style.maori', 'style.huichol', 'style.byzantine']) expect(STYLE_INDEX[id].care, id).toBeTruthy();
    for (const o of care) expect(o.phrase, o.id).toMatch(/inspired|in the manner|evoking|rather than|without|original|style|motif|pattern|palette|feel/i);
    expect(STYLE_INDEX['style.aboriginaldot'].phrase).toMatch(/rather than traditional sacred designs/);
  });
  it('ids are unique across the whole catalogue', () => {
    const ids = [...STYLES, ...PALETTES, ...MATERIALS, ...MOTIFS, ...ARTISTS].map((o) => o.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe('presets', () => {
  it('quick presets are neutral and international; festivals worldwide are included', () => {
    expect(QUICK_PRESETS.length).toBeGreaterThanOrEqual(6);
    const fest = FESTIVAL_PRESETS.map((p) => p.id);
    for (const id of ['diwali', 'holi', 'lunarnewyear', 'diademuertos', 'christmas', 'eid', 'hanami', 'carnival', 'halloween', 'songkran', 'durgapuja', 'kathakali', 'rangoli']) expect(fest, id).toContain(id);
    expect(new Set(FESTIVAL_PRESETS.map((p) => p.region)).size).toBeGreaterThanOrEqual(6);
  });
  it.each(ALL_PRESETS.map((p) => [p.id, p] as const))('%s references only real catalogue ids and builds clean prompts', (_, p) => {
    const pt = p.patch;
    for (const id of pt.styles || []) expect(STYLE_INDEX[id], id).toBeTruthy();
    for (const id of pt.colours || []) expect(PALETTE_INDEX[id], id).toBeTruthy();
    for (const id of pt.materials || []) expect(MATERIAL_INDEX[id], id).toBeTruthy();
    for (const id of pt.motifs || []) expect(MOTIF_INDEX[id], id).toBeTruthy();
    for (const id of pt.artists || []) expect(ARTISTS.some((a) => a.id === id), id).toBe(true);
    for (const ids of Object.values(pt.ad || {})) for (const id of ids) expect(AD_OPTION_INDEX[id], id).toBeTruthy();
    for (const m of pt.moods || []) expect(MOODS, m).toContain(m);
    if (pt.aspect) expect(ASPECTS.some((a) => a.id === pt.aspect)).toBe(true);
    const s = defaultState();
    s.prompt.engine = 'grok';
    applyPreset(s, p);
    expect(s.prompt.engine).toBe('grok');
    for (const out of Object.values(buildAll(s))) { expect(out.length).toBeGreaterThan(20); assertClean(out); }
  });
});
