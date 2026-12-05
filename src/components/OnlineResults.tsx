import { useEffect, useRef, useState } from 'react';
import type { CustomEntry } from '../types';
import { Thumb, Chip } from './ui';
import { customThumb } from '../thumbs/svg';
import { fits, searchOnline, webSearchUrl, cached, MIN_QUERY, TimeoutError, type OnlineKind, type OnlineResult, type OnlineStatus } from '../lib/onlineSearch';

export const DEBOUNCE_MS = 400;

function useOnline(q: string, kind: OnlineKind) {
  const [online, setOnline] = useState(typeof navigator === 'undefined' ? true : navigator.onLine);
  const [state, setState] = useState<{ status: OnlineStatus; all: OnlineResult[] }>({ status: 'idle', all: [] });
  const [retry, setRetry] = useState(0);
  const seq = useRef(0);
  useEffect(() => {
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => { window.removeEventListener('online', on); window.removeEventListener('offline', off); };
  }, []);
  const query = q.trim();
  useEffect(() => {
    const my = ++seq.current;
    if (query.length < MIN_QUERY) { setState({ status: 'idle', all: [] }); return; }
    if (!online) { setState({ status: 'offline', all: [] }); return; }
    const hit = cached(query);
    if (hit) { setState({ status: hit.some((r) => fits(kind, r)) ? 'ok' : 'empty', all: hit }); return; }
    setState((s) => ({ status: 'loading', all: s.all }));
    const ctl = new AbortController();
    const t = setTimeout(() => {
      searchOnline(query, ctl.signal)
        .then((all) => { if (seq.current === my) setState({ status: all.some((r) => fits(kind, r)) ? 'ok' : 'empty', all }); })
        .catch((e) => { if (seq.current === my && !ctl.signal.aborted) setState({ status: e instanceof TimeoutError ? 'timeout' : 'error', all: [] }); });
    }, DEBOUNCE_MS);
    return () => { clearTimeout(t); ctl.abort(); };
  }, [query, online, kind, retry]);
  return { ...state, retry: () => setRetry((n) => n + 1) };
}

const MESSAGES: Partial<Record<OnlineStatus, string>> = {
  offline: 'You are offline, so online results are paused. The built-in catalogue still works.',
  timeout: 'The search took too long. Check your connection and try again.',
  error: 'Online search is not available right now.',
};

/**
 * "Online results" section shown under a search field. Local filtering stays instant above it; this adds
 * Wikipedia/Wikidata matches (debounced) and an "Open web search" fallback. Tapping a result calls onPick.
 */
export function OnlineResults({
  q, kind, onPick, isPicked, targets, testid = 'online',
}: {
  q: string;
  kind: OnlineKind;
  onPick: (r: OnlineResult, target?: string) => void;
  isPicked?: (r: OnlineResult) => boolean;
  /** When set (Art Direction), tapping a result asks which category to add it to. */
  targets?: { id: string; label: string }[];
  testid?: string;
}) {
  const { status, all, retry } = useOnline(q, kind);
  const [choosing, setChoosing] = useState<OnlineResult | null>(null);
  if (q.trim().length < MIN_QUERY) return null;
  const list = all.filter((r) => fits(kind, r)).slice(0, 8);
  const hidden = all.length - all.filter((r) => fits(kind, r)).length;
  const noun = { artist: 'artists', style: 'art styles and movements', material: 'materials', colour: 'colours', subject: 'subjects', any: 'ideas' }[kind];
  return (
    <div className="online" data-testid={testid} data-status={status}>
      <div className="online-head">
        <strong>Online results</strong>
        <span className="muted small">Wikipedia · Wikidata</span>
      </div>
      {status === 'loading' && <p className="muted small" role="status" data-testid={`${testid}-loading`}>Searching online…</p>}
      {MESSAGES[status] && (
        <p className="muted small" role="status" data-testid={`${testid}-msg`}>
          {MESSAGES[status]} {(status === 'timeout' || status === 'error') && <button type="button" className="linklike" onClick={retry} data-testid={`${testid}-retry`}>Retry</button>}
        </p>
      )}
      {status === 'empty' && <p className="muted small" role="status" data-testid={`${testid}-empty`}>No online {noun} found for “{q.trim()}”.{hidden > 0 ? ` ${hidden} other result${hidden > 1 ? 's' : ''} belong in a different tab.` : ''}</p>}
      {list.length > 0 && (
        <div className="gallery dense online-grid">
          {list.map((r) => {
            const picked = !!isPicked?.(r);
            return (
              <button
                key={r.id}
                type="button"
                className={`card online-card${picked ? ' selected' : ''}`}
                aria-pressed={picked}
                aria-label={`${r.title}: ${r.description || 'Wikipedia article'}`}
                data-testid={`${testid}-card`}
                data-online-id={r.id}
                onClick={() => (targets ? setChoosing(r) : onPick(r))}
              >
                <Thumb svg={customThumb(`on${r.id}`, r.title)} img={r.thumb} alt={r.title} />
                <span className="card-label">{r.title}</span>
                <span className="card-hint online-desc">{r.description || 'Wikipedia article'}</span>
                {picked && <span className="check" aria-hidden>✓</span>}
              </button>
            );
          })}
        </div>
      )}
      {choosing && targets && (
        <div className="online-targets" data-testid={`${testid}-targets`}>
          <span className="muted small">Add “{choosing.title}” to:</span>
          <div className="chips">
            {targets.map((t) => (
              <Chip key={t.id} onClick={() => { onPick(choosing, t.id); setChoosing(null); }} testid={`${testid}-target-${t.id}`}>{t.label}</Chip>
            ))}
            <Chip onClick={() => setChoosing(null)} testid={`${testid}-target-cancel`}>Cancel</Chip>
          </div>
        </div>
      )}
      <p className="small online-foot">
        <a href={webSearchUrl(q, kind)} target="_blank" rel="noopener noreferrer" data-testid={`${testid}-web`}>Open web search ↗</a>
        <span className="muted"> Google Images, in a new tab</span>
      </p>
    </div>
  );
}

/** Selected custom entry that came from online search: a card with its remote thumbnail and an SVG fallback. */
export function OnlineEntryCard({ entry, onRemove, testid }: { entry: CustomEntry; onRemove: () => void; testid: string }) {
  return (
    <div className="card selected online-entry" data-testid={testid}>
      <Thumb svg={customThumb(`ce${entry.id}`, entry.text)} img={entry.thumb} alt={entry.text} />
      <span className="card-label">{entry.text}</span>
      {entry.desc && <span className="card-hint online-desc">{entry.desc}</span>}
      <span className="check" aria-hidden>✓</span>
      <button type="button" className="entry-remove" aria-label={`Remove ${entry.text}`} onClick={onRemove} data-testid={`${testid}-remove`}>×</button>
    </div>
  );
}
