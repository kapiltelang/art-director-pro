import { useEffect, useRef, useState } from 'react';
import { StudioProvider, useStudio } from './store';
import { SubjectTab } from './tabs/SubjectTab';
import { ArtDirectionTab } from './tabs/ArtDirectionTab';
import { ArtistsTab, StylesTab, MaterialsTab, ColoursTab } from './tabs/GalleryTabs';
import { FusionTab } from './tabs/FusionTab';
import { FinalTab } from './tabs/FinalTab';
import { copyText } from './lib/io';
import { AD_CATEGORIES } from './data/artDirection';
import type { StudioState } from './types';

const ICONS: Record<string, string> = {
  subject: 'M12 4a4 4 0 1 1 0 8 4 4 0 0 1 0-8zm-7 16c0-4 3-6 7-6s7 2 7 6',
  direction: 'M3 3h18v18H3zM9 3v18M15 3v18M3 9h18M3 15h18',
  artists: 'M4 20l4-1 11-11-3-3L5 16zM14 6l3 3',
  styles: 'M12 3l9 5-9 5-9-5zM3 13l9 5 9-5',
  materials: 'M5 21c4 0 6-2 6-6l-3-3c-4 0-6 2-6 6zM9 11l9-9 3 3-9 9',
  colours: 'M12 3a9 9 0 1 0 0 18c1.5 0 2-1 2-2s-1-1.5-1-2.5 1-1.5 2-1.5h2a4 4 0 0 0 4-4c0-4.5-4-8-9-8zM7.5 11.5h.01M10 7.5h.01M15 7.5h.01',
  fusion: 'M8 12a5 5 0 1 0 0-.01M16 12a5 5 0 1 0 0-.01',
  final: 'M5 4h14v16H5zM8 8h8M8 12h8M8 16h5',
};

export const TABS: { id: string; label: string }[] = [
  { id: 'subject', label: 'Subject' },
  { id: 'direction', label: 'Art Direction' },
  { id: 'artists', label: 'Artists' },
  { id: 'styles', label: 'Styles' },
  { id: 'materials', label: 'Materials' },
  { id: 'colours', label: 'Colours' },
  { id: 'fusion', label: 'Multi-Style Fusion' },
  { id: 'final', label: 'Final Prompt' },
];

function count(state: StudioState, id: string): number {
  switch (id) {
    case 'subject': return state.subject.main.trim() ? 1 : 0;
    case 'direction': return AD_CATEGORIES.reduce((a, c) => a + (state.artDirection[c.id]?.length || 0) + (state.adCustom[c.id]?.length || 0), 0) + state.suggestions.filter((s) => s.status === 'approved').length;
    case 'artists': return state.artists.length + state.customArtists.length;
    case 'styles': return state.styles.length + state.customStyles.length;
    case 'materials': return state.materials.length + state.customMaterials.length;
    case 'colours': return state.colours.length + state.customColours.length;
    case 'fusion': return state.fusion.items.length;
    default: return 0;
  }
}

function Studio() {
  const { state, update, prompt, toast, toastMsg } = useStudio();
  const tab = TABS.some((t) => t.id === state.ui.tab) ? state.ui.tab : 'subject';
  const [expanded, setExpanded] = useState(false);
  const stripRef = useRef<HTMLDivElement>(null);
  const goTo = (id: string) => update((d) => { d.ui.tab = id; });

  useEffect(() => {
    window.scrollTo({ top: 0 });
    stripRef.current?.querySelector<HTMLElement>(`[data-tab="${tab}"]`)?.scrollIntoView({ inline: 'center', block: 'nearest' });
  }, [tab]);

  const idx = TABS.findIndex((t) => t.id === tab);

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <span className="mark" aria-hidden>◆</span>
          <div>
            <h1>ART DIRECTOR <em>PRO</em></h1>
            <p>Prompt studio · v8.3</p>
          </div>
        </div>
        <button type="button" className="btn ghost small" onClick={() => goTo('final')} data-testid="go-final">Prompt →</button>
      </header>

      <nav className="tabstrip" ref={stripRef} role="tablist" aria-label="Studio sections">
        {TABS.map((t, i) => {
          const n = count(state, t.id);
          return (
            <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} data-tab={t.id} data-testid={`tab-${t.id}`} className={`tab${tab === t.id ? ' on' : ''}`} onClick={() => goTo(t.id)}>
              <svg viewBox="0 0 24 24" aria-hidden><path d={ICONS[t.id]} /></svg>
              <span className="tab-label"><small>{i + 1}</small> {t.label}</span>
              {n > 0 && <span className="tab-count">{n}</span>}
            </button>
          );
        })}
      </nav>

      <main className="content" data-testid={`panel-${tab}`}>
        {tab === 'subject' && <SubjectTab />}
        {tab === 'direction' && <ArtDirectionTab />}
        {tab === 'artists' && <ArtistsTab />}
        {tab === 'styles' && <StylesTab goFusion={() => goTo('fusion')} />}
        {tab === 'materials' && <MaterialsTab />}
        {tab === 'colours' && <ColoursTab />}
        {tab === 'fusion' && <FusionTab />}
        {tab === 'final' && <FinalTab goTo={goTo} />}

        <div className="pager">
          {idx > 0 ? <button type="button" className="btn ghost" onClick={() => goTo(TABS[idx - 1].id)} data-testid="prev-tab">← {TABS[idx - 1].label}</button> : <span />}
          {idx < TABS.length - 1 && <button type="button" className="btn" onClick={() => goTo(TABS[idx + 1].id)} data-testid="next-tab">{TABS[idx + 1].label} →</button>}
        </div>
      </main>

      {tab !== 'final' && (
        <aside className={`livebar${expanded ? ' open' : ''}`} aria-label="Live prompt">
          <button type="button" className="live-text" onClick={() => setExpanded(!expanded)} aria-expanded={expanded} data-testid="live-toggle">
            <span className="eyebrow">Live prompt · {state.prompt.engine === 'chatgpt' ? 'ChatGPT Image' : state.prompt.engine === 'grok' ? 'Grok Imagine' : state.prompt.engine === 'midjourney' ? 'Midjourney' : 'Universal'}</span>
            <span className="live-prompt" data-testid="live-prompt">{prompt || 'Your prompt builds here as you choose.'}</span>
          </button>
          <button type="button" className="btn gold" disabled={!prompt} onClick={async () => toast((await copyText(prompt)) ? 'Prompt copied' : 'Copy failed')} data-testid="live-copy">Copy</button>
        </aside>
      )}

      <div className={`toast${toastMsg ? ' show' : ''}`} role="status" aria-live="polite" data-testid="toast">{toastMsg}</div>
    </div>
  );
}

export default function App() {
  return (
    <StudioProvider>
      <Studio />
    </StudioProvider>
  );
}
