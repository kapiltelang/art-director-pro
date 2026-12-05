import { useState, type ReactNode, type KeyboardEvent } from 'react';
import type { Option, Suggestion, StudioState } from '../types';
import { useStudio } from '../store';
import { REGIONS } from '../data/regions';
import { applySuggestion } from '../lib/suggest';
import { copyText, shareText } from '../lib/io';

export function Thumb({ svg, className = '', alt, img }: { svg: string; className?: string; alt?: string; img?: string }) {
  const [state, setState] = useState<'loading' | 'loaded' | 'error'>('loading');
  return (
    <div className={`thumb ${className}${img && state === 'loaded' ? ' has-img' : ''}`} role={alt ? 'img' : undefined} aria-label={alt} title={alt}>
      <div className="thumb-svg" aria-hidden dangerouslySetInnerHTML={{ __html: svg }} />
      {img && state !== 'error' && (
        <img
          className={`thumb-img${state === 'loaded' ? ' loaded' : ''}`}
          src={img}
          alt=""
          aria-hidden
          loading="lazy"
          decoding="async"
          width={256}
          height={256}
          draggable={false}
          referrerPolicy="no-referrer"
          onLoad={() => setState('loaded')}
          onError={() => setState('error')}
        />
      )}
    </div>
  );
}

export function altFor(o: Option): string {
  return o.alt || `${o.label} thumbnail${o.hint ? `: ${o.hint}` : ''}`;
}

export function Card({
  option,
  selected,
  onToggle,
  disabled,
  badge,
  testid = 'card',
}: {
  option: Option;
  selected: boolean;
  onToggle: () => void;
  disabled?: boolean;
  badge?: string;
  testid?: string;
}) {
  return (
    <button
      type="button"
      className={`card${selected ? ' selected' : ''}${disabled ? ' disabled' : ''}`}
      aria-pressed={selected}
      aria-label={option.label}
      disabled={disabled}
      data-testid={testid}
      data-option-id={option.id}
      onClick={onToggle}
    >
      <Thumb svg={option.thumb} img={option.img} alt={altFor(option)} />
      <span className="card-label">{option.label}</span>
      {option.care && <span className="care" title={option.care} aria-label="Culturally sensitive tradition: handled respectfully">❖</span>}
      {option.hint && <span className="card-hint">{option.hint}</span>}
      {selected && <span className="check" aria-hidden>✓</span>}
      {badge && <span className="badge">{badge}</span>}
    </button>
  );
}

export function Gallery({ children, dense }: { children: ReactNode; dense?: boolean }) {
  return <div className={`gallery${dense ? ' dense' : ''}`}>{children}</div>;
}

export function Section({ title, sub, right, children, id }: { title: string; sub?: string; right?: ReactNode; children: ReactNode; id?: string }) {
  return (
    <section className="section" id={id} data-testid={id ? `section-${id}` : undefined}>
      <header className="section-head">
        <div>
          <h3>{title}</h3>
          {sub && <p className="muted">{sub}</p>}
        </div>
        {right}
      </header>
      {children}
    </section>
  );
}

export function CustomAdder({ placeholder, onAdd, testid, label = 'Add' }: { placeholder: string; onAdd: (text: string) => void; testid?: string; label?: string }) {
  const [v, setV] = useState('');
  const submit = () => {
    const t = v.trim();
    if (!t) return;
    onAdd(t);
    setV('');
  };
  return (
    <div className="adder">
      <input
        value={v}
        placeholder={placeholder}
        onChange={(e) => setV(e.target.value)}
        onKeyDown={(e: KeyboardEvent<HTMLInputElement>) => e.key === 'Enter' && submit()}
        data-testid={testid}
        aria-label={placeholder}
      />
      <button type="button" className="btn" onClick={submit} data-testid={testid ? `${testid}-add` : undefined}>
        {label}
      </button>
    </div>
  );
}

export function Chip({ active, onClick, children, testid, title }: { active?: boolean; onClick?: () => void; children: ReactNode; testid?: string; title?: string }) {
  return (
    <button type="button" className={`chip${active ? ' active' : ''}`} aria-pressed={!!active} onClick={onClick} data-testid={testid} title={title}>
      {children}
    </button>
  );
}

export function RemovableChip({ children, onRemove, testid }: { children: ReactNode; onRemove: () => void; testid?: string }) {
  return (
    <span className="chip active removable" data-testid={testid}>
      {children}
      <button type="button" aria-label="Remove" onClick={onRemove}>×</button>
    </span>
  );
}

export function Segmented<T extends string>({ value, options, onChange, testid }: { value: T; options: { id: T; label: string }[]; onChange: (v: T) => void; testid?: string }) {
  return (
    <div className="segmented" role="radiogroup" data-testid={testid}>
      {options.map((o) => (
        <button key={o.id} type="button" role="radio" aria-checked={value === o.id} className={value === o.id ? 'on' : ''} onClick={() => onChange(o.id)} data-value={o.id}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function SearchBox({ value, onChange, placeholder, testid }: { value: string; onChange: (v: string) => void; placeholder: string; testid?: string }) {
  return (
    <div className="search">
      <span aria-hidden>⌕</span>
      <input type="search" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} data-testid={testid} aria-label={placeholder} />
    </div>
  );
}

export function matches(o: Option, q: string) {
  if (!q.trim()) return true;
  const s = `${o.label} ${o.hint || ''} ${o.phrase} ${(o.tags || []).join(' ')}`.toLowerCase();
  return q.toLowerCase().split(/\s+/).every((w) => s.includes(w));
}

/** Region filter chips: every region gets equal billing; "All" is the default. */
export function RegionFilter({ value, onChange, available, testid = 'region' }: { value: string; onChange: (v: string) => void; available: string[]; testid?: string }) {
  const regions = REGIONS.filter((r) => available.includes(r.id));
  return (
    <div className="filter-row" role="group" aria-label="Regions">
      <Chip active={value === 'all'} onClick={() => onChange('all')} testid={`${testid}-all`}>All regions</Chip>
      {regions.map((r) => <Chip key={r.id} active={value === r.id} onClick={() => onChange(r.id)} testid={`${testid}-${r.id}`}>{r.label}</Chip>)}
    </div>
  );
}

/** Recently used items as quick chips. */
export function RecentRow({ ids, index, selected, onToggle, testid = 'recent' }: { ids: string[]; index: Record<string, Option>; selected: string[]; onToggle: (id: string) => void; testid?: string }) {
  const { t } = useStudio();
  const list = ids.map((id) => index[id]).filter(Boolean);
  if (!list.length) return null;
  return (
    <div className="recent-row" data-testid={testid}>
      <span className="muted small">{t('recent')}</span>
      <div className="chips">
        {list.map((o) => <Chip key={o.id} active={selected.includes(o.id)} onClick={() => onToggle(o.id)} testid={`${testid}-chip`}>{o.label}</Chip>)}
      </div>
    </div>
  );
}

const CAT_LABEL: Record<string, string> = { subject: 'Subject', styles: 'Style', materials: 'Medium', colours: 'Colour', mood: 'Mood', lighting: 'Lighting', composition: 'Composition', aspect: 'Aspect', artists: 'Artist' };

/** Pending suggestions with Approve / Dismiss. Structured ones are applied to the studio on approval. */
export function SuggestionList({ items, label, testid = 'pending-list' }: { items: Suggestion[]; label?: (cat: string) => string; testid?: string }) {
  const { update, toast } = useStudio();
  if (!items.length) return null;
  const approve = (s: Suggestion) => update((d: StudioState) => {
    const x = d.suggestions.find((y) => y.id === s.id);
    if (!x) return;
    if (x.apply) { applySuggestion(d, x); d.suggestions = d.suggestions.filter((y) => y.id !== s.id); toast(`Added: ${x.text}`); } else x.status = 'approved';
  });
  const reject = (s: Suggestion) => update((d: StudioState) => { const x = d.suggestions.find((y) => y.id === s.id); if (x) x.status = 'rejected'; });
  return (
    <ul className="suggestions" data-testid={testid}>
      {items.map((s) => (
        <li key={s.id} className="suggestion" data-testid="suggestion" data-status="pending" data-category={s.category}>
          <div>
            <span className="pill">Pending · {label ? label(s.category) : CAT_LABEL[s.category] || s.category}</span>
            <p className="sug-text">{s.text}</p>
            <p className="muted small">{s.reason}</p>
          </div>
          <div className="sug-actions">
            <button type="button" className="btn gold" data-testid="approve" onClick={() => approve(s)}>Approve</button>
            <button type="button" className="btn ghost" data-testid="reject" onClick={() => reject(s)}>Dismiss</button>
          </div>
        </li>
      ))}
    </ul>
  );
}

/** Copy + Android share-sheet buttons for a piece of text. */
export function CopyShare({ text, label, testid, onDone }: { text: string; label: string; testid: string; onDone?: () => void }) {
  const { toast, t } = useStudio();
  const canShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';
  return (
    <span className="copy-share">
      <button type="button" className="btn ghost small" disabled={!text} data-testid={`${testid}-copy`} onClick={async () => { const ok = await copyText(text); toast(ok ? `${label} copied` : 'Copy failed: long-press to copy'); if (ok) onDone?.(); }}>{t('copy')}</button>
      {canShare && <button type="button" className="btn ghost small" disabled={!text} data-testid={`${testid}-share`} onClick={async () => { const r = await shareText(text, label); if (r === 'shared') onDone?.(); if (r === 'failed') toast('Sharing is not available here'); }}>{t('share')}</button>}
    </span>
  );
}
