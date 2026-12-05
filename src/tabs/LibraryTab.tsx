import { useState } from 'react';
import { useStudio } from '../store';
import { Section, Chip, CopyShare, Segmented } from '../components/ui';
import { toggleFavourite, restore, duplicateProject, applySeries, saveProject, type PlannedPost } from '../lib/library';
import { uid } from '../lib/state';
import { ENGINES } from '../data/promptOptions';

type View = 'history' | 'favourites' | 'projects' | 'series' | 'planner';

const fmt = (t: number) => new Date(t).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
const engineLabel = (id: string) => ENGINES.find((e) => e.id === id)?.label || id;

function today(offset = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function LibraryTab() {
  const { state, lib, setLib, replace, update, remember, toast, prompt } = useStudio();
  const [view, setView] = useState<View>('history');
  const [q, setQ] = useState('');
  const [plan, setPlan] = useState<{ date: string; account: PlannedPost['account']; note: string }>({ date: today(1), account: 'instagram', note: '' });
  const load = (snap: Parameters<typeof restore>[0], msg: string) => { remember(); replace(restore(snap)); toast(msg); };
  const hist = lib.history.filter((h) => (view === 'favourites' ? h.favourite : true) && (!q.trim() || `${h.title} ${h.prompt}`.toLowerCase().includes(q.toLowerCase())));

  return (
    <div className="tab-body">
      <div className="hero">
        <p className="eyebrow">Library</p>
        <h2>History, favourites &amp; projects</h2>
        <p className="muted">Everything stays on this device. Prompts are auto-saved to History; starting a new studio never deletes them.</p>
      </div>
      <Segmented<View> value={view} onChange={setView} testid="lib-view" options={[
        { id: 'history', label: `History ${lib.history.length}` },
        { id: 'favourites', label: `★ ${lib.history.filter((h) => h.favourite).length}` },
        { id: 'projects', label: `Projects ${lib.projects.length}` },
        { id: 'series', label: `Series ${lib.series.length}` },
        { id: 'planner', label: `Planner ${lib.planner.filter((p) => !p.done).length}` },
      ]} />

      {(view === 'history' || view === 'favourites') && (
        <Section title={view === 'history' ? 'Recent prompts' : 'Favourites'} sub={view === 'history' ? 'Favourites are never removed automatically' : undefined}>
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search history" data-testid="history-search" aria-label="Search history" />
          {!hist.length && <p className="muted" data-testid="history-empty">{view === 'favourites' ? 'Star a prompt in History to keep it here.' : 'Prompts appear here a few seconds after you build them, or when you copy or share.'}</p>}
          <ul className="lib-list" data-testid="history-list">
            {hist.map((h) => (
              <li key={h.id} className="lib-item" data-testid="history-item">
                <div className="lib-head">
                  <strong>{h.title}</strong>
                  <span className="muted small">{engineLabel(h.engine)} · {fmt(h.at)}</span>
                </div>
                <p className="lib-prompt">{h.prompt}</p>
                <div className="btn-row">
                  <button type="button" className={`btn ghost small${h.favourite ? ' fav' : ''}`} aria-pressed={h.favourite} onClick={() => setLib((l) => toggleFavourite(l, h.id))} data-testid="fav-btn">{h.favourite ? '★ Favourite' : '☆ Favourite'}</button>
                  <CopyShare text={h.prompt} label="Prompt" testid="hist" />
                  <button type="button" className="btn ghost small" onClick={() => load(h.state, 'Loaded from History')} data-testid="hist-load">Open</button>
                  <button type="button" className="btn ghost small" onClick={() => { setLib((l) => saveProject(l, h.title, restore(h.state))); toast('Saved as project'); }}>Save as project</button>
                  {!h.favourite && <button type="button" className="btn ghost small danger-text" onClick={() => setLib((l) => ({ ...l, history: l.history.filter((x) => x.id !== h.id) }))} aria-label="Delete">✕</button>}
                </div>
              </li>
            ))}
          </ul>
        </Section>
      )}

      {view === 'projects' && (
        <Section title="Named projects" sub="Save the whole studio under a name; duplicate to branch an idea">
          <button type="button" className="btn gold" onClick={() => { const n = window.prompt('Project name', state.subject.main.slice(0, 40) || 'Untitled'); if (n !== null) { setLib((l) => saveProject(l, n, state)); toast('Project saved'); } }} data-testid="new-project">Save current studio as project</button>
          <ul className="lib-list" data-testid="project-list">
            {lib.projects.map((p) => (
              <li key={p.id} className="lib-item" data-testid="project-item">
                <div className="lib-head"><strong>{p.name}</strong><span className="muted small">Updated {fmt(p.updatedAt)}</span></div>
                <div className="btn-row">
                  <button type="button" className="btn ghost small" onClick={() => load(p.state, `Opened “${p.name}”`)} data-testid="project-open">Open</button>
                  <button type="button" className="btn ghost small" onClick={() => { setLib((l) => saveProject(l, p.name, state)); toast(`Updated “${p.name}” with the current studio`); }}>Overwrite with current</button>
                  <button type="button" className="btn ghost small" onClick={() => { setLib((l) => duplicateProject(l, p.id)); toast('Duplicated'); }} data-testid="project-dup">Duplicate</button>
                  <button type="button" className="btn ghost small danger-text" onClick={() => { if (window.confirm(`Delete project “${p.name}”?`)) setLib((l) => ({ ...l, projects: l.projects.filter((x) => x.id !== p.id) })); }}>Delete</button>
                </div>
              </li>
            ))}
          </ul>
        </Section>
      )}

      {view === 'series' && (
        <Section title="Series bibles" sub="Lock style, palette, materials, motifs, --sref, seed, version and negatives; apply to any new subject for a consistent series">
          {!lib.series.length && <p className="muted">Use “Save as series” on the Final Prompt tab.</p>}
          <ul className="lib-list" data-testid="series-list">
            {lib.series.map((b) => (
              <li key={b.id} className={`lib-item${state.seriesId === b.id ? ' active' : ''}`} data-testid="series-item">
                <div className="lib-head"><strong>{b.name}</strong><span className="muted small">{b.lock.styles.length + b.lock.customStyles.length} styles · {b.lock.colours.length + b.lock.customColours.length} palettes{b.lock.sref ? ' · sref' : ''}{b.lock.seed ? ` · seed ${b.lock.seed}` : ''}</span></div>
                <div className="btn-row">
                  <button type="button" className="btn gold small" onClick={() => { update((d) => applySeries(d, b)); toast(`Series “${b.name}” applied: subject kept`); }} data-testid="series-apply">Apply to current subject</button>
                  <button type="button" className="btn ghost small danger-text" onClick={() => setLib((l) => ({ ...l, series: l.series.filter((x) => x.id !== b.id) }))}>Delete</button>
                </div>
              </li>
            ))}
          </ul>
        </Section>
      )}

      {view === 'planner' && (
        <Section title="Post planner" sub="A simple local calendar per account">
          <div className="planner-form">
            <input type="date" value={plan.date} onChange={(e) => setPlan({ ...plan, date: e.target.value })} data-testid="plan-date" aria-label="Date" />
            <select value={plan.account} onChange={(e) => setPlan({ ...plan, account: e.target.value as PlannedPost['account'] })} data-testid="plan-account" aria-label="Account">
              <option value="instagram">Instagram</option>
              <option value="x">X</option>
            </select>
            <input value={plan.note} onChange={(e) => setPlan({ ...plan, note: e.target.value })} placeholder="Note, e.g. Festival reel #2" data-testid="plan-note" aria-label="Note" />
            <button type="button" className="btn gold" disabled={!plan.date} data-testid="plan-add" onClick={() => { setLib((l) => ({ ...l, planner: [...l.planner, { id: uid('post'), date: plan.date, account: plan.account, note: plan.note.trim() || state.subject.main.slice(0, 60), prompt, done: false }].sort((a, b) => a.date.localeCompare(b.date)) })); setPlan({ ...plan, note: '' }); toast('Added to planner with the current prompt'); }}>Plan post</button>
          </div>
          {(['instagram', 'x'] as const).map((acc) => {
            const items = lib.planner.filter((p) => p.account === acc);
            return (
              <div key={acc} className="planner-col" data-testid={`planner-${acc}`}>
                <h4>{acc === 'instagram' ? 'Instagram' : 'X'} <span className="muted small">{items.filter((i) => !i.done).length} upcoming</span></h4>
                {!items.length && <p className="muted small">Nothing planned.</p>}
                <ul className="lib-list">
                  {items.map((p) => (
                    <li key={p.id} className={`lib-item plan${p.done ? ' done' : ''}${p.date < today() && !p.done ? ' overdue' : ''}`} data-testid="plan-item">
                      <div className="lib-head"><strong>{new Date(p.date + 'T00:00').toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' })}</strong><span className="muted small">{p.note}</span></div>
                      <div className="btn-row">
                        <Chip active={p.done} onClick={() => setLib((l) => ({ ...l, planner: l.planner.map((x) => (x.id === p.id ? { ...x, done: !x.done } : x)) }))} testid="plan-done">{p.done ? 'Posted ✓' : 'Mark posted'}</Chip>
                        {p.prompt && <CopyShare text={p.prompt} label="Planned prompt" testid="plan" />}
                        <button type="button" className="btn ghost small danger-text" onClick={() => setLib((l) => ({ ...l, planner: l.planner.filter((x) => x.id !== p.id) }))} aria-label="Remove">✕</button>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </Section>
      )}
    </div>
  );
}
