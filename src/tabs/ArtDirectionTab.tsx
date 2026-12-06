import { useState } from 'react';
import { useStudio, toggleIn } from '../store';
import { AD_CATEGORIES } from '../data/artDirection';
import { OnlineResults } from '../components/OnlineResults';
import { toEntry } from '../lib/onlineSearch';
import { Card, Gallery, Section, CustomAdder, RemovableChip, SearchBox, matches, SuggestionList, Chip } from '../components/ui';
import { SuggestBar } from '../components/SuggestBar';
import { uid } from '../lib/state';
import { applySuggestion } from '../lib/suggest';
import { pushRecent } from '../lib/library';
import { AD_OPTION_INDEX } from '../data/artDirection';

export function ArtDirectionTab() {
  const { state, update, toast, setLib, lib } = useStudio();
  const [open, setOpen] = useState<string>('all');
  const [q, setQ] = useState('');
  // Pending = engine ideas awaiting approval: sentence ideas plus whole Art Direction options (apply.kind 'ad' from Suggest).
  const pending = state.suggestions.filter((s) => s.status === 'pending' && (!s.apply || (s.apply.kind === 'ad' && s.source === 'rules')));
  const approved = state.suggestions.filter((s) => s.status === 'approved' && !s.apply);
  const label = (id: string) => AD_CATEGORIES.find((c) => c.id === id)?.label || id;

  const approveAll = () => update((d) => {
    for (const x of d.suggestions.filter((y) => y.status === 'pending' && (!y.apply || (y.apply.kind === 'ad' && y.source === 'rules')))) {
      if (x.apply) applySuggestion(d, x); else x.status = 'approved';
    }
    d.suggestions = d.suggestions.filter((y) => !(y.apply && y.status === 'pending' && y.source === 'rules'));
  });

  const cats = (open === 'all' ? AD_CATEGORIES : AD_CATEGORIES.filter((c) => c.id === open)).map((c) => ({ ...c, options: c.options.filter((o) => matches(o, q)) })).filter((c) => !q.trim() || c.options.length);

  return (
    <div className="tab-body">
      <div className="hero">
        <p className="eyebrow">Step 2 · Direction</p>
        <h2>Art Direction</h2>
        <p className="muted">Nothing is filled in for you. Tap the thumbnails you want, add your own notes, and approve suggestions one by one.</p>
      </div>

      <Section
        id="suggestions"
        title="Smart suggestions"
        sub="Generated on this device by built-in rules from your subject, styles, materials and mood: free, private, no AI service. Pending suggestions never reach the prompt until you approve them."
        right={pending.length > 1 ? <button type="button" className="btn ghost" onClick={approveAll} data-testid="approve-all">Approve all ({pending.length})</button> : undefined}
      >
        <SuggestBar kind="direction" testid="suggest-btn" hint="Adds ideas for lighting, composition, perspective and texture as pending cards. Nothing is used until you approve." />
        <SuggestionList items={pending} label={label} />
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

      {lib.recent.ad.length > 0 && (
        <div className="recent-row" data-testid="recent-ad">
          <span className="muted small">Recently used</span>
          <div className="chips">
            {lib.recent.ad.filter((id) => AD_OPTION_INDEX[id]).map((id) => {
              const { opt, cat } = AD_OPTION_INDEX[id];
              const on = (state.artDirection[cat.id] || []).includes(id);
              return <Chip key={id} active={on} onClick={() => update((d) => { d.artDirection[cat.id] = toggleIn(d.artDirection[cat.id] || [], id, cat.single); })} testid="recent-ad-chip">{opt.label}</Chip>;
            })}
          </div>
        </div>
      )}
      <SearchBox value={q} onChange={setQ} placeholder="Search lighting, composition, texture…" testid="ad-search" />
      <OnlineResults
        q={q}
        kind="any"
        testid="online-ad"
        targets={AD_CATEGORIES.filter((c) => c.id !== 'integration' && c.id !== 'constraints').map((c) => ({ id: c.id, label: c.label }))}
        isPicked={(r) => Object.values(state.adCustom).some((l) => l.some((c) => c.ref === r.id))}
        onPick={(r, cat) => {
          if (!cat) return;
          update((d) => { d.adCustom[cat] = [...(d.adCustom[cat] || []), toEntry(r, 'any', uid('c'))]; });
          toast(`Added ${r.title} to ${label(cat)}`);
        }}
      />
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
                onToggle={() => { const on = !(state.artDirection[cat.id] || []).includes(opt.id); update((d) => { d.artDirection[cat.id] = toggleIn(d.artDirection[cat.id] || [], opt.id, cat.single); }); if (on) setLib((l) => pushRecent(l, 'ad', opt.id)); }}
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
