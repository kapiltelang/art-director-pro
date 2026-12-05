import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
import { classify, fits, promptText, safeThumb, sanitizeEntry, toEntry, webSearchUrl, mapWikipedia, p31Of, searchOnline, clearOnlineCache, TimeoutError, TIMEOUT_MS, type OnlineResult } from '../../src/lib/onlineSearch';
import { mergeState, defaultState } from '../../src/lib/state';
import { buildPrompt } from '../../src/lib/prompt';

const fx = (n: string) => JSON.parse(readFileSync(`tests/fixtures/online/${n}.json`, 'utf8'));

describe('online search: classification', () => {
  it('human + art occupation is an artist; other humans are persons, never offered', () => {
    expect(classify('Gustav Klimt', 'Austrian symbolist painter (1862–1918)', ['Q5'])).toBe('artist');
    expect(classify('Someone', 'American politician', ['Q5'])).toBe('person');
    expect(fits('subject', { cls: 'person', description: '' })).toBe(false);
    expect(fits('any', { cls: 'person', description: '' })).toBe(false);
  });
  it('art movement / style / genre is a style (by Wikidata class or description)', () => {
    expect(classify('Ukiyo-e', 'Genre of Japanese art', ['Q1792379', 'Q968159'])).toBe('style');
    expect(classify('Post-impressionism', 'Art movement', ['Q968159'])).toBe('style');
    expect(classify('Ukiyo-e', 'Genre of Japanese art')).toBe('style');
    expect(classify('Cubism', 'Early-20th-century art movement')).toBe('style');
  });
  it('materials and colours', () => {
    expect(classify('Silk', 'Fine, lustrous, natural fiber produced by various arthropods')).toBe('material');
    expect(classify('Vermilion', 'Red pigment')).toBe('material');
    expect(fits('colour', { cls: 'material', description: 'Red pigment' })).toBe(true);
    expect(classify('Teal', 'Greenish-blue colour')).toBe('colour');
  });
  it('disambiguation and list pages are skipped; paintings are not artists or styles', () => {
    expect(classify('Klimt (disambiguation)', 'Topics referred to by the same term')).toBe('skip');
    expect(classify('List of paintings by Gustav Klimt', '')).toBe('skip');
    expect(classify('The Kiss (Klimt)', 'Painting by Gustav Klimt')).toBe('other');
    expect(classify('The Great Wave off Kanagawa', 'Woodblock print by Hokusai (1831)')).toBe('other');
    expect(classify('Silk Silk Silk', '1983 Indian film')).toBe('other');
  });
  it('without Wikidata, a lifespan is required to call a hit an artist', () => {
    expect(classify('Hokusai', 'Japanese artist (1760–1849)')).toBe('artist');
    expect(classify('Ukiyo-e artist', 'Person who drew Ukiyo-e')).toBe('other');
    expect(classify('Mystery book', "artist's book by someone")).toBe('other');
  });
  it('an artist is never offered as a style, material or subject; a style never as an artist', () => {
    const artist = { cls: 'artist' as const, description: 'painter' };
    const style = { cls: 'style' as const, description: 'art movement' };
    expect(fits('artist', artist)).toBe(true);
    for (const k of ['style', 'material', 'colour', 'subject', 'any'] as const) expect(fits(k, artist), k).toBe(false);
    expect(fits('artist', style)).toBe(false);
    expect(fits('style', style)).toBe(true);
  });
});

describe('online search: mapping real API payloads', () => {
  it('Klimt: ranks, ids, thumbnails (https Wikimedia), descriptions', () => {
    const r = mapWikipedia(fx('wp_Klimt'));
    expect(r[0]).toMatchObject({ title: 'Gustav Klimt', qid: 'Q34661', id: 'Q34661', description: 'Austrian symbolist painter (1862–1918)' });
    expect(r[0].thumb).toMatch(/^https:\/\/(upload|thumb)\.wikimedia\.org\/[^?]+$/);
    expect(r.map((x) => x.index)).toEqual([...r.map((x) => x.index)].sort((a, b) => a - b));
    expect(r[0].url).toBe('https://en.wikipedia.org/wiki/Gustav_Klimt');
  });
  it('classifies the real Klimt, ukiyo-e and silk searches end to end', () => {
    const claims: Record<string, string[]> = { Q34661: p31Of(fx('wd_Q34661')), Q185905: p31Of(fx('wd_Q185905')) };
    expect(claims.Q34661).toEqual(['Q5']);
    const run = (n: string) => mapWikipedia(fx(n)).map((r) => ({ ...r, cls: classify(r.title, r.description, claims[r.qid || ''] || []) }));
    const k = run('wp_Klimt');
    expect(k.find((r) => r.title === 'Gustav Klimt')!.cls).toBe('artist');
    expect(k.filter((r) => fits('style', r))).toEqual([]);
    const u = run('wp_ukiyo-e');
    expect(u.find((r) => r.title === 'Ukiyo-e')!.cls).toBe('style');
    expect(u.find((r) => r.title === 'Hokusai')!.cls).toBe('artist');
    expect(u.filter((r) => fits('style', r)).map((r) => r.title)).toContain('Ukiyo-e');
    expect(u.filter((r) => fits('style', r)).map((r) => r.title)).not.toContain('Hokusai');
    const s = run('wp_silk');
    expect(s.filter((r) => fits('material', r)).map((r) => r.title)).toContain('Silk');
    expect(s.some((r) => r.cls === 'skip')).toBe(true);
  });
  it('tolerates empty or odd payloads', () => {
    expect(mapWikipedia({})).toEqual([]);
    expect(mapWikipedia({ query: { pages: { 1: { title: 'X', pageid: 1, index: 1 } } } })[0]).toMatchObject({ id: 'wp:1', description: '' });
    expect(p31Of({})).toEqual([]);
  });
});

describe('online search: custom entry mapping and prompt', () => {
  const r = (over: Partial<OnlineResult>): OnlineResult => ({ id: 'Q1', title: 'T', description: 'd', url: 'u', cls: 'other', ...over });
  it('prompt text is plain language', () => {
    expect(promptText('Impressionism', 'style')).toBe('Impressionism');
    expect(promptText('Realism (arts)', 'style')).toBe('Realism');
    expect(promptText('Silk', 'material')).toBe('silk');
    expect(promptText('Gold leaf', 'material')).toBe('gold leaf');
    expect(promptText('Mount Fuji', 'subject')).toBe('Mount Fuji');
    expect(promptText('Gustav Klimt', 'artist')).toBe('Gustav Klimt');
  });
  it('only https Wikimedia thumbnails are kept', () => {
    expect(safeThumb('https://upload.wikimedia.org/a.jpg')).toBeDefined();
    expect(safeThumb('http://upload.wikimedia.org/a.jpg')).toBeUndefined();
    expect(safeThumb('https://evil.example/a.jpg')).toBeUndefined();
    expect(safeThumb('javascript:alert(1)')).toBeUndefined();
  });
  it('sanitizeEntry drops unsafe fields and bad shapes', () => {
    expect(sanitizeEntry({ id: 'a1', text: 'X', thumb: 'https://evil.example/x.png', src: 'other', junk: 1 })).toEqual({ id: 'a1', text: 'X' });
    expect(sanitizeEntry({ id: 1, text: 'X' })).toBeNull();
    expect(sanitizeEntry('x')).toBeNull();
  });
  it('web search link', () => {
    expect(webSearchUrl('gustav klimt', 'artist')).toBe('https://www.google.com/search?tbm=isch&q=gustav%20klimt%20artist%20art');
  });
  it('online picks land in the right prompt slot only: artist → Inspired by, style → In the style of', () => {
    const d = defaultState();
    d.subject.main = 'A fox in a garden';
    d.customArtists.push(toEntry(r({ id: 'Q34661', title: 'Gustav Klimt', cls: 'artist', description: 'painter' }), 'artist', 'a1'));
    d.customStyles.push(toEntry(r({ id: 'Q185905', title: 'Ukiyo-e', cls: 'style' }), 'style', 's1'));
    d.customMaterials.push(toEntry(r({ id: 'Q1', title: 'Silk', cls: 'material' }), 'material', 'm1'));
    d.customMotifs.push(toEntry(r({ id: 'Q2', title: 'Peacock', cls: 'other' }), 'subject', 'o1'));
    const p = buildPrompt(d);
    expect(p).toMatch(/Inspired by Gustav Klimt/);
    expect(p).toMatch(/In the style of Ukiyo-e/);
    expect(p).not.toMatch(/In the style of[^.]*Klimt/);
    expect(p).not.toMatch(/Inspired by[^.]*Ukiyo/);
    expect(p).toMatch(/Created with silk/);
    expect(p).toMatch(/Featuring peacock/);
    expect(p).not.toMatch(/wikipedia|wikidata|http/i);
  });
  it('state: online entries persist through save/load, unsafe thumbs are dropped, old saves gain customMotifs', () => {
    const d = defaultState();
    d.customArtists.push(toEntry(r({ id: 'Q34661', title: 'Gustav Klimt', thumb: 'https://upload.wikimedia.org/x/256px-k.jpg' }), 'artist', 'a1'));
    const back = mergeState(JSON.parse(JSON.stringify(d)));
    expect(back.customArtists[0]).toMatchObject({ text: 'Gustav Klimt', thumb: 'https://upload.wikimedia.org/x/256px-k.jpg', ref: 'Q34661', src: 'wikipedia' });
    const old = JSON.parse(JSON.stringify(d)); delete old.customMotifs; old.customStyles = [{ id: 's9', text: 'Cubism', thumb: 'https://evil.example/x.png' }];
    const m = mergeState(old);
    expect(m.customMotifs).toEqual([]);
    expect(m.customStyles[0]).toEqual({ id: 's9', text: 'Cubism' });
  });
});

describe('online search: network behaviour (mocked fetch)', () => {
  const json = (body: unknown) => Promise.resolve(new Response(JSON.stringify(body), { status: 200 }));
  beforeEach(() => { clearOnlineCache(); vi.useRealTimers(); });
  afterEach(() => { vi.unstubAllGlobals(); });

  it('queries Wikipedia then Wikidata, sends Api-User-Agent, classifies, and caches', async () => {
    const calls: { url: string; headers: any }[] = [];
    vi.stubGlobal('fetch', vi.fn((url: string, init: any) => {
      calls.push({ url, headers: init?.headers });
      if (url.includes('wikipedia.org')) return json(fx('wp_Klimt'));
      return json(fx('wd_Q34661'));
    }));
    const out = await searchOnline('Klimt');
    expect(out[0]).toMatchObject({ title: 'Gustav Klimt', cls: 'artist' });
    expect(calls[0].url).toContain('origin=*');
    expect(calls[0].url).toContain('en.wikipedia.org');
    expect(calls.some((c) => c.url.includes('wikidata.org') && c.url.includes('wbgetclaims'))).toBe(true);
    expect(calls.every((c) => /ArtX/.test(c.headers['Api-User-Agent']))).toBe(true);
    const n = calls.length;
    expect(await searchOnline('  klimt ')).toEqual(out); // normalised cache hit
    expect(calls.length).toBe(n);
  });
  it('a Wikidata failure only loses precision, a Wikipedia failure is an error', async () => {
    vi.stubGlobal('fetch', vi.fn((url: string) => (url.includes('wikipedia.org') ? json(fx('wp_ukiyo-e')) : Promise.reject(new TypeError('net')))));
    const out = await searchOnline('ukiyo-e');
    expect(out.find((r) => r.title === 'Ukiyo-e')!.cls).toBe('style'); // from the description
    clearOnlineCache();
    vi.stubGlobal('fetch', vi.fn(() => Promise.resolve(new Response('x', { status: 503 }))));
    await expect(searchOnline('anything')).rejects.toThrow(/503/);
  });
  it('times out after the limit', async () => {
    vi.useFakeTimers();
    vi.stubGlobal('fetch', vi.fn((_u: string, init: any) => new Promise((_res, rej) => init.signal.addEventListener('abort', () => rej(new DOMException('aborted', 'AbortError'))))));
    const p = searchOnline('slow query').catch((e) => e);
    await vi.advanceTimersByTimeAsync(TIMEOUT_MS + 50);
    expect(await p).toBeInstanceOf(TimeoutError);
  });
});

describe('service worker leaves online APIs alone', () => {
  const sw = readFileSync('public/sw.js', 'utf8');
  it('declares API/image hosts network-only and returns before any caching', () => {
    const re = /const ONLINE = (\/.*\/[a-z]*);/.exec(sw);
    expect(re, 'ONLINE regexp present').toBeTruthy();
    const rx = eval(re![1]) as RegExp;
    for (const h of ['en.wikipedia.org', 'www.wikidata.org', 'upload.wikimedia.org', 'thumb.wikimedia.org', 'api.openverse.org']) expect(rx.test(`https://${h}/w/api.php`), h).toBe(true);
    expect(rx.test('https://kapiltelang.github.io/art-director-pro/')).toBe(false);
    expect(sw).toMatch(/if \(ONLINE\.test\(req\.url\)\) return;/);
    expect(sw).toMatch(/VERSION = '9\.4\.0'/);
  });
});
