import { useState, type ReactNode, type KeyboardEvent } from 'react';
import type { Option } from '../types';

export function Thumb({ svg, className = '' }: { svg: string; className?: string }) {
  return <div className={`thumb ${className}`} dangerouslySetInnerHTML={{ __html: svg }} />;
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
      <Thumb svg={option.thumb} />
      <span className="card-label">{option.label}</span>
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
