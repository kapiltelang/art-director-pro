// Keyless online lookup for the studio's search fields.
//  - Wikipedia Action API (CORS via origin=*): page search + lead thumbnail + short description + Wikidata id.
//  - Wikidata wbgetclaims (CORS via origin=*): "instance of" (P31) used to classify each hit.
// No API keys. Requests carry an Api-User-Agent header (allowed by Wikimedia CORS) and results are cached in
// memory and sessionStorage. Nothing here touches the prompt: callers turn a picked result into a custom entry.
import type { CustomEntry } from '../types';

export type OnlineKind = 'artist' | 'style' | 'material' | 'colour' | 'subject' | 'any';
export type OnlineClass = 'artist' | 'person' | 'style' | 'material' | 'colour' | 'other' | 'skip';

export interface OnlineResult {
  /** Stable reference: Wikidata Q-id when known, else `wp:<pageid>`. */
  id: string;
  title: string;
  description: string;
  /** https thumbnail on a Wikimedia host, if the page has a lead image. */
  thumb?: string;
  url: string;
  cls: OnlineClass;
}

export type OnlineStatus = 'idle' | 'loading' | 'ok' | 'empty' | 'offline' | 'timeout' | 'error';

export const WIKI_API = 'https://en.wikipedia.org/w/api.php';
export const WIKIDATA_API = 'https://www.wikidata.org/w/api.php';
export const API_USER_AGENT = 'ArtX-ArtDirectorPro/9.4 (https://github.com/kapiltelang/art-director-pro)';
export const TIMEOUT_MS = 8000;
export const MIN_QUERY = 2;

// Wikidata classes ("instance of") that mean an art movement / style / genre.
const STYLE_CLASSES = new Set(['Q968159', 'Q1792644', 'Q1792379']);
const HUMAN = 'Q5';

const SKIP_RE = /disambiguation|may refer to|list article|wikimedia (list|category|template)|topics referred to by the same term|^list of /i;
const ARTIST_RE = /\b(painter|sculptor|illustrator|printmaker|photographer|draughtsman|draftsman|artist|engraver|etcher|muralist|ceramicist|potter|cartoonist|caricaturist|miniaturist|calligrapher|lithographer|graphic designer|animator|comics creator)\b/i;
const LIFESPAN_RE = /\(\s*(born\s+)?\d{3,4}(\s*[–-]\s*\d{3,4})?\s*\)/i;
const STYLE_RE = /\b(art movement|artistic movement|art style|artistic style|painting style|style of (art|painting|architecture)|school of (painting|art)|painting tradition|folk art|art genre|genre of (art|painting)|genre of [a-z-]+ (art|painting)|art form|decorative art|painting technique|drawing technique|school of)\b/i;
const MATERIAL_RE = /\b(material|pigment|paint|ink|fabric|textile|cloth|fibre|fiber|pencil|pastel|chalk|clay|ceramic|glaze|wood|stone|metal|alloy|paper|parchment|silk|cotton|wool|leather|glass|resin|plaster|dye|wax|lacquer|varnish|canvas|crayon|charcoal|graphite|bronze|marble|mineral|gemstone|polymer|plastic|rubber)\b/i;
const COLOUR_RE = /\b(colou?r|hue|shade of|tint of|colou?rs? (of|between|in))\b/i;

/** Classify one hit from its Wikidata "instance of" ids (may be empty if unknown), description and title. Pure. */
export function classify(title: string, description: string, p31: string[] = []): OnlineClass {
  const d = description || '';
  if (!title || SKIP_RE.test(d) || /^(list of|category:|template:)/i.test(title) || /\(disambiguation\)/i.test(title)) return 'skip';
  const human = p31.includes(HUMAN);
  const known = p31.length > 0;
  if (human) return ARTIST_RE.test(d) ? 'artist' : 'person';
  if (!known && ARTIST_RE.test(d) && LIFESPAN_RE.test(d)) return 'artist';
  if (p31.some((c) => STYLE_CLASSES.has(c)) || STYLE_RE.test(d)) return 'style';
  if (MATERIAL_RE.test(d)) return 'material';
  if (COLOUR_RE.test(d)) return 'colour';
  return 'other';
}

/** Which classes may be offered in which search field. An online artist is never offered as a style. */
export function fits(kind: OnlineKind, r: Pick<OnlineResult, 'cls' | 'description'>): boolean {
  switch (kind) {
    case 'artist': return r.cls === 'artist';
    case 'style': return r.cls === 'style';
    case 'material': return r.cls === 'material';
    case 'colour': return r.cls === 'colour' || (r.cls === 'material' && /pigment|dye/i.test(r.description));
    case 'subject': return r.cls === 'other' || r.cls === 'material' || r.cls === 'colour';
    case 'any': return r.cls !== 'skip' && r.cls !== 'person' && r.cls !== 'artist';
  }
}

/** Plain-language prompt text for a picked result: no brackets, common nouns in lower case. */
export function promptText(title: string, kind: OnlineKind): string {
  let t = title.replace(/\s*\([^)]*\)\s*/g, ' ').replace(/\s+/g, ' ').trim();
  if (kind !== 'artist' && kind !== 'style' && t.length > 1 && t.slice(1) === t.slice(1).toLowerCase()) t = t[0].toLowerCase() + t.slice(1);
  return t;
}

const OK_HOST = /^https:\/\/([a-z0-9-]+\.)*wikimedia\.org\//i;
/** Only https Wikimedia image URLs are kept (stored in state, shown as <img>). */
export function safeThumb(u: unknown): string | undefined {
  if (typeof u !== 'string') return undefined;
  const clean = u.split('?')[0]; // drop tracking params, keeps stored URLs short
  return clean.length < 400 && OK_HOST.test(clean) ? clean : undefined;
}

/** Map a custom entry coming from storage to a sanitised one (drops unknown/unsafe fields). */
export function sanitizeEntry(e: unknown): CustomEntry | null {
  if (!e || typeof e !== 'object') return null;
  const o = e as Record<string, unknown>;
  if (typeof o.id !== 'string' || typeof o.text !== 'string') return null;
  const out: CustomEntry = { id: o.id, text: o.text };
  if (Array.isArray(o.hexes)) out.hexes = o.hexes.filter((x): x is string => typeof x === 'string');
  const thumb = safeThumb(o.thumb);
  if (thumb) out.thumb = thumb;
  if (typeof o.desc === 'string') out.desc = o.desc.slice(0, 200);
  if (typeof o.ref === 'string') out.ref = o.ref.slice(0, 40);
  if (o.src === 'wikipedia') out.src = 'wikipedia';
  return out;
}

export function toEntry(r: OnlineResult, kind: OnlineKind, id: string): CustomEntry {
  return { id, text: promptText(r.title, kind), thumb: safeThumb(r.thumb), desc: r.description.slice(0, 200), ref: r.id, src: 'wikipedia' };
}

export function webSearchUrl(q: string, kind: OnlineKind): string {
  const hint = { artist: 'artist art', style: 'art style', material: 'art material', colour: 'colour palette', subject: '', any: 'art' }[kind];
  return `https://www.google.com/search?tbm=isch&q=${encodeURIComponent(`${q.trim()} ${hint}`.trim())}`;
}

/** Map the Wikipedia generator=search payload to results (unclassified). Pure; tested. */
export function mapWikipedia(json: any): (Omit<OnlineResult, 'cls'> & { qid?: string; index: number })[] {
  const pages = json?.query?.pages;
  if (!pages || typeof pages !== 'object') return [];
  return Object.values<any>(pages)
    .filter((p) => p && typeof p.title === 'string')
    .sort((a, b) => (a.index ?? 99) - (b.index ?? 99))
    .map((p) => {
      const qid = typeof p.pageprops?.wikibase_item === 'string' ? p.pageprops.wikibase_item : undefined;
      return {
        id: qid || `wp:${p.pageid}`,
        qid,
        index: p.index ?? 99,
        title: p.title,
        description: typeof p.description === 'string' ? p.description : '',
        thumb: safeThumb(p.thumbnail?.source),
        url: `https://en.wikipedia.org/wiki/${encodeURIComponent(String(p.title).replace(/ /g, '_'))}`,
      };
    });
}

export function p31Of(json: any): string[] {
  const claims = json?.claims?.P31;
  if (!Array.isArray(claims)) return [];
  return claims.map((c: any) => c?.mainsnak?.datavalue?.value?.id).filter((x: unknown): x is string => typeof x === 'string');
}

// ---------- cache ----------
const mem = new Map<string, OnlineResult[]>();
const SS_KEY = 'adp.online.v1';
const norm = (q: string) => q.trim().toLowerCase().replace(/\s+/g, ' ');
function ssRead(): Record<string, OnlineResult[]> {
  try { return JSON.parse(sessionStorage.getItem(SS_KEY) || '{}'); } catch { return {}; }
}
function ssWrite(k: string, v: OnlineResult[]) {
  try {
    const all = ssRead();
    all[k] = v;
    const keys = Object.keys(all);
    for (const old of keys.slice(0, Math.max(0, keys.length - 40))) delete all[old];
    sessionStorage.setItem(SS_KEY, JSON.stringify(all));
  } catch { /* storage full or unavailable */ }
}
export function cached(q: string): OnlineResult[] | undefined {
  const k = norm(q);
  return mem.get(k) || (() => { const v = ssRead()[k]; if (v) mem.set(k, v); return v; })();
}
export function clearOnlineCache() { mem.clear(); try { sessionStorage.removeItem(SS_KEY); } catch { /* */ } }

export class TimeoutError extends Error {}

async function getJSON(url: string, signal: AbortSignal): Promise<any> {
  const res = await fetch(url, { signal, headers: { 'Api-User-Agent': API_USER_AGENT }, credentials: 'omit', referrerPolicy: 'no-referrer' });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

/** Search Wikipedia + classify via Wikidata. Throws TimeoutError / Error; resolves [] when nothing matches. */
export async function searchOnline(q: string, outer?: AbortSignal): Promise<OnlineResult[]> {
  const query = q.trim();
  const hit = cached(query);
  if (hit) return hit;
  const ctl = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => { timedOut = true; ctl.abort(); }, TIMEOUT_MS);
  const onAbort = () => ctl.abort();
  outer?.addEventListener('abort', onAbort);
  try {
    const wp = new URL(WIKI_API);
    Object.entries({
      action: 'query', format: 'json', origin: '*', generator: 'search', gsrsearch: query, gsrlimit: '12', redirects: '1',
      prop: 'pageimages|description|pageprops', piprop: 'thumbnail', pithumbsize: '256', pilimit: '12', ppprop: 'wikibase_item',
    }).forEach(([k, v]) => wp.searchParams.set(k, v));
    const base = mapWikipedia(await getJSON(wp.toString(), ctl.signal)).filter((r) => classify(r.title, r.description) !== 'skip').slice(0, 10);
    // Classification needs "instance of": one tiny request per hit, in parallel; a failure only loses precision.
    const claims = await Promise.all(base.map(async (r) => {
      if (!r.qid) return [] as string[];
      try {
        const u = new URL(WIKIDATA_API);
        Object.entries({ action: 'wbgetclaims', format: 'json', origin: '*', entity: r.qid, property: 'P31' }).forEach(([k, v]) => u.searchParams.set(k, v));
        return p31Of(await getJSON(u.toString(), ctl.signal));
      } catch (e) { if (ctl.signal.aborted) throw e; return [] as string[]; }
    }));
    const out: OnlineResult[] = base.map((r, i) => ({ id: r.id, title: r.title, description: r.description, thumb: r.thumb, url: r.url, cls: classify(r.title, r.description, claims[i]) }));
    mem.set(norm(query), out);
    ssWrite(norm(query), out);
    return out;
  } catch (e) {
    if (timedOut) throw new TimeoutError('timeout');
    throw e;
  } finally {
    clearTimeout(timer);
    outer?.removeEventListener('abort', onAbort);
  }
}
