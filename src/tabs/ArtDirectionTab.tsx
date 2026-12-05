import { useState } from 'react';
import { useStudio, toggleIn } from '../store';
import { AD_CATEGORIES } from '../data/artDirection';
import { Card, Gallery, Section, CustomAdder, RemovableChip } from '../components/ui';
import { generateSuggestions } from '../lib/suggest';
import { uid } from '../lib/state';

export function ArtDirectionTab() {
  const { state, update, toast } = useStudio();
  const [open, setOpen] = useState<string>('all');
  const pending = state.suggestions.filter((s) => s.status === 'pending');
  const approved = state.suggestions.filter((s) => s.status === 'approved');
  const label = (id: string) => AD_CATEGORIES.find((c) => c.id === id)?.label || id;

  const suggest = () => {
    const next = generateSuggestions(state);
    if (!next.length) return toast('No new suggestions right now: add more to your subject or styles.');
    update((d) => { d.suggestions = [...d.suggestions.filter((s) => s.status !== 'rejected'), ...next]; });
    toast(`${next.length} suggestions waiting for your approval`);
  };

  const cats = open === 'all' ? AD_CATEGORIES : AD_CATEGORIES.filter((c) => c.id === open);

  return (
    <div className="tab-body">
      <div className="hero">
        <p className="eyebrow">Step 2 · Direction</p>
        <h2>Art Direction</h2>
        <p className="muted">Nothing is filled in for you. Tap the thumbnails you want, add your own notes, and approve AI suggestions one by one.</p>
      </div>

      <Section
        id="suggestions"
        title="AI suggestions"
        sub="Generated on this device from your subject, styles, materials and mood. Pending suggestions never reach the prompt until you approve them."
        right={<button type="button" className="btn gold" onClick={suggest} data-testid="suggest-btn">✦ Suggest</button>}
      >
        {pending.length > 0 && (
          <ul className="suggestions" data-testid="pending-list">
            {pending.map((s) => (
              <li key={s.id} className="suggestion" data-testid="suggestion" data-status="pending">
                <div>
                  <span className="pill">Pending · {label(s.category)}</span>
                  <p className="sug-text">{s.text}</p>
                  <p className="muted small">{s.reason}</p>
                </div>
                <div className="sug-actions">
                  <button type="button" className="btn gold" data-testid="approve" onClick={() => update((d) => { const x = d.suggestions.find((y) => y.id === s.id); if (x) x.status = 'approved'; })}>Approve</button>
                  <button type="button" className="btn ghost" data-testid="reject" onClick={() => update((d) => { const x = d.suggestions.find((y) => y.id === s.id); if (x) x.status = 'rejected'; })}>Dismiss</button>
                </div>
              </li>
            ))}
          </ul>
        )}
        {approved.length > 0 && (
          <div className="chips" data-testid="approved-list">
            {approved.map((s) => (
              <RemovableChip key={s.id} testid="approved-suggestion" onRemove={() => update((d) => { d.suggestions = d.suggestions.filter((y) => y.id !== s.id); })}>
                ✓ {s.text}
              </RemovableChip>
            ))}
          </div>
        )}
      </Section>

      <div className="filter-row" role="tablist" aria-label="Art direction categories">
        <button type="button" className={`chip${open === 'all' ? ' active' : ''}`} onClick={() => setOpen('all')}>All</button>
        {AD_CATEGORIES.map((c) => {
          const n = (state.artDirection[c.id]?.length || 0) + (state.adCustom[c.id]?.length || 0);
          return (
            <button key={c.id} type="button" className={`chip${open === c.id ? ' active' : ''}`} onClick={() => setOpen(c.id)} data-testid={`adfilter-${c.id}`}>
              {c.label}{n ? ` · ${n}` : ''}
            </button>
          );
        })}
      </div>

      {cats.map((cat) => (
        <Section key={cat.id} id={`ad-${cat.id}`} title={cat.label} sub={`${cat.blurb}${cat.single ? ' · pick one' : ' · pick any'}`}>
          <Gallery>
            {cat.options.map((opt) => (
              <Card
                key={opt.id}
                option={opt}
                selected={(state.artDirection[cat.id] || []).includes(opt.id)}
                onToggle={() => update((d) => { d.artDirection[cat.id] = toggleIn(d.artDirection[cat.id] || [], opt.id, cat.single); })}
              />
            ))}
          </Gallery>
          <div className="chips">
            {(state.adCustom[cat.id] || []).map((c) => (
              <RemovableChip key={c.id} testid="ad-custom" onRemove={() => update((d) => { d.adCustom[cat.id] = (d.adCustom[cat.id] || []).filter((x) => x.id !== c.id); })}>{c.text}</RemovableChip>
            ))}
          </div>
          <CustomAdder
            placeholder={`Custom ${cat.label.toLowerCase()}…`}
            testid={`ad-custom-${cat.id}`}
            onAdd={(t) => update((d) => { d.adCustom[cat.id] = [...(d.adCustom[cat.id] || []), { id: uid('c'), text: t }]; })}
          />
        </Section>
      ))}
    </div>
  );
}
