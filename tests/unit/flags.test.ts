import { describe, it, expect } from 'vitest';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { FEATURES, TABS, APP_VERSION } from '../../src/features';

describe('feature flags', () => {
  it('hides the Analyse Image tab when imageAnalysis is off', () => {
    expect(FEATURES.imageAnalysis).toBe(false);
    expect(TABS.map((t) => t.id)).not.toContain('analyse');
    expect(TABS.map((t) => t.id)).toEqual(['subject', 'direction', 'artists', 'styles', 'materials', 'colours', 'fusion', 'final', 'motion', 'social', 'library']);
    expect(APP_VERSION).toBe('9.4.1');
  });

  it('the production bundle references no vision model, embeddings or CDN (when built)', () => {
    if (!existsSync('dist/assets')) return;
    const files = readdirSync('dist/assets');
    expect(files.some((f) => /transformers|embeds\.gen/i.test(f)), files.join(', ')).toBe(false);
    const js = files.filter((f) => f.endsWith('.js')).map((f) => readFileSync(`dist/assets/${f}`, 'utf8')).join('\n');
    expect(js).not.toMatch(/huggingface\.co|cdn\.jsdelivr\.net|Xenova\/clip|Florence-2|@huggingface\/transformers/i);
    if (existsSync('dist-single/index.html')) {
      const html = readFileSync('dist-single/index.html', 'utf8');
      expect(html).not.toMatch(/jsdelivr\.net\/npm\/@huggingface\/transformers|Xenova\/clip|Florence-2/i);
    }
  });
});
