import { describe, it, expect } from 'vitest';
import { buildInstagram, buildX, hashtagCandidates, IG_MAX_TAGS, parseTags, selectedHashtags, toggleHashtag, toHashtag, xLength, X_LIMIT } from '../../src/lib/captions';
import { defaultState } from '../../src/lib/state';

const s0 = () => { const s = defaultState(); s.subject.main = 'a koi dragon rising from a lotus pond'; s.styles = ['style.ukiyoe', 'style.aboriginaldot']; s.colours = ['pal.sakura']; s.prompt.moods = ['dreamy']; return s; };
const none = { igHandle: '', xHandle: '' };

describe('hashtags', () => {
  it('builds clean CamelCase tags, accents stripped', () => {
    expect(toHashtag('Día de Muertos')).toBe('#DiaDeMuertos');
    expect(toHashtag('  ')).toBe('');
    expect(parseTags('#one two, #Three  four')).toEqual(['#One', '#Two', '#Three', '#Four']);
  });
  it('suggests tags only from the user\u2019s selections', () => {
    const c = hashtagCandidates(s0());
    expect(c).toEqual(expect.arrayContaining(['#UkiyoE', '#AIArt']));
    expect(new Set(c.map((x) => x.toLowerCase())).size).toBe(c.length);
  });
  it(`hard limit of ${IG_MAX_TAGS} hashtags on Instagram: a sixth is refused and custom tags are capped`, () => {
    const s = s0();
    const c = hashtagCandidates(s);
    for (const t of c.slice(0, 5)) expect(toggleHashtag(s, t)).toBe(true);
    expect(toggleHashtag(s, '#Sixth')).toBe(false);
    expect(s.social.hashtags).toHaveLength(5);
    expect(toggleHashtag(s, c[0])).toBe(true); // removing is always allowed
    s.social.customTags = '#a1 #b2 #c3';
    expect(selectedHashtags(s)).toHaveLength(5);
    const ig = buildInstagram(s, none);
    expect(ig.match(/#\w+/g)).toHaveLength(5);
  });
});

describe('Instagram caption', () => {
  it('has an AI disclosure line and no handle unless one is set', () => {
    const s = s0();
    s.prompt.engine = 'midjourney';
    const ig = buildInstagram(s, none);
    expect(ig).toContain('AI-generated with Midjourney · art direction and curation by me.');
    expect(ig).not.toMatch(/Follow @/);
    expect(buildInstagram(s, { igHandle: 'artxoninsta', xHandle: '' })).toContain('Follow @artxoninsta for more.');
    s.social.disclosure = false;
    expect(buildInstagram(s, none)).not.toContain('AI-generated');
  });
  it('credits the communities behind culturally sensitive styles', () => {
    expect(buildInstagram(s0(), none)).toMatch(/with respect and gratitude to the artists and communities/);
  });
});

describe('X post', () => {
  it('counts weighted characters like X (URLs 23, emoji/CJK 2)', () => {
    expect(xLength('hello')).toBe(5);
    expect(xLength('see https://example.com/a/very/long/path')).toBe(4 + 23);
    expect(xLength('🎨')).toBe(2);
    expect(xLength('桜')).toBe(2);
  });
  it(`always fits within ${X_LIMIT}`, () => {
    const s = s0();
    s.subject.main = 'an extremely long subject '.repeat(20);
    s.social.xNote = 'a very long personal note '.repeat(20);
    const x = buildX(s, { igHandle: '', xHandle: '@ARTAIARTIST' });
    expect(xLength(x)).toBeLessThanOrEqual(X_LIMIT);
    expect(x.length).toBeGreaterThan(20);
  });
  it('includes #AIart disclosure and the handle when there is room', () => {
    const x = buildX(s0(), { igHandle: '', xHandle: 'ARTAIARTIST' });
    expect(x).toContain('#AIart');
    expect(x).toContain('@ARTAIARTIST');
  });
});
