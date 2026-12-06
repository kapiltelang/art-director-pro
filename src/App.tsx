import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { StudioProvider, useStudio } from './store';
import { SubjectTab } from './tabs/SubjectTab';
import { ArtDirectionTab } from './tabs/ArtDirectionTab';
import { ArtistsTab, StylesTab, MaterialsTab, ColoursTab } from './tabs/GalleryTabs';
import { FusionTab } from './tabs/FusionTab';
import { FinalTab } from './tabs/FinalTab';
import { MotionTab } from './tabs/MotionTab';
import { SocialTab } from './tabs/SocialTab';
import { LibraryTab } from './tabs/LibraryTab';
import { SettingsSheet } from './components/SettingsSheet';
import { TABS, APP_VERSION } from './features';
import { copyText } from './lib/io';
import { AD_CATEGORIES } from './data/artDirection';
import { ENGINES } from './data/promptOptions';
import type { StudioState } from './types';

const ICONS: Record<string, string> = {
  subject: 'M12 4a4 4 0 1 1 0 8 4 4 0 0 1 0-8zm-7 16c0-4 3-6 7-6s7 2 7 6',
  analyse: 'M4 7h3l2-3h6l2 3h3v13H4zM12 10a4 4 0 1 0 0 8 4 4 0 0 0 0-8z',
  direction: 'M3 3h18v18H3zM9 3v18M15 3v18M3 9h18M3 15h18',
  artists: 'M4 20l4-1 11-11-3-3L5 16zM14 6l3 3',
  styles: 'M12 3l9 5-9 5-9-5zM3 13l9 5 9-5',
  materials: 'M5 21c4 0 6-2 6-6l-3-3c-4 0-6 2-6 6zM9 11l9-9 3 3-9 9',
  colours: 'M12 3a9 9 0 1 0 0 18c1.5 0 2-1 2-2s-1-1.5-1-2.5 1-1.5 2-1.5h2a4 4 0 0 0 4-4c0-4.5-4-8-9-8zM7.5 11.5h.01M10 7.5h.01M15 7.5h.01',
  fusion: 'M8 12a5 5 0 1 0 0-.01M16 12a5 5 0 1 0 0-.01',
  final: 'M5 4h14v16H5zM8 8h8M8 12h8M8 16h5',
  motion: 'M4 6h12v12H4zM16 10l5-3v10l-5-3',
  social: 'M4 5h16v11H8l-4 4zM8 9h8M8 12h5',
  library: 'M5 4h4v16H5zM10 4h4v16h-4zM15 5l4-1 2 15-4 1z',
};

function count(state: StudioState, id: string, libCount: number): number {
  switch (id) {
    case 'subject': return (state.subject.main.trim() ? 1 : 0) + state.motifs.length + state.customMotifs.length;
    case 'analyse': return state.suggestions.filter((s) => s.source === 'image' && s.status === 'pending').length;
    case 'direction': return AD_CATEGORIES.reduce((a, c) => a + (state.artDirection[c.id]?.length || 0) + (state.adCustom[c.id]?.length || 0), 0) + state.suggestions.filter((s) => s.status === 'approved' && !s.apply).length;
    case 'artists': return state.artists.length + state.customArtists.length;
    case 'styles': return state.styles.length + state.customStyles.length;
    case 'materials': return state.materials.length + state.customMaterials.length;
    case 'colours': return state.colours.length + state.customColours.length;
    case 'fusion': return state.fusion.items.length;
    case 'motion': return state.motion.moves.length;
    case 'social': return state.social.hashtags.length;
    case 'library': return libCount;
    default: return 0;
  }
}


// Loaded only when FEATURES.imageAnalysis is true. Vite inlines __ADP_IMAGE_ANALYSIS__
// so this import() is dropped from the production bundle when the flag is off.
function AnalyseSlot() {
  if (!__ADP_IMAGE_ANALYSIS__) return null;
  const Lazy = lazy(() => import('./tabs/AnalyseTab').then((m) => ({ default: m.AnalyseTab })));
  return (
    <Suspense fallback={<p className="muted">Loading…</p>}>
      <Lazy />
    </Suspense>
  );
}

function UpdateBanner() {
  const { t } = useStudio();
  const [apply, setApply] = useState<(() => void) | null>(null);
  useEffect(() => {
    const on = (e: Event) => setApply(() => (e as CustomEvent<() => void>).detail);
    window.addEventListener('adp:update', on);
    return () => window.removeEventListener('adp:update', on);
  }, []);
  if (!apply) return null;
  return (
    <div className="update-banner" role="alert" data-testid="update-banner">
      <span>{t('update')}</span>
      <button type="button" className="btn gold small" onClick={() => apply()} data-testid="update-now">{t('updateNow')}</button>
      <button type="button" className="btn ghost small" onClick={() => setApply(null)} aria-label="Later">Later</button>
    </div>
  );
}

function Studio() {
  const { state, update, prompt, toast, toastMsg, toastAction, t, lib, remember, newSession, replace } = useStudio();
  const tab = TABS.some((x) => x.id === state.ui.tab) ? state.ui.tab : 'subject';
  const [expanded, setExpanded] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const stripRef = useRef<HTMLDivElement>(null);
  const goTo = (id: string) => update((d) => { d.ui.tab = id; });

  useEffect(() => {
    window.scrollTo({ top: 0 });
    stripRef.current?.querySelector<HTMLElement>(`[data-tab="${tab}"]`)?.scrollIntoView({ inline: 'center', block: 'nearest' });
  }, [tab]);

  const onNewSession = () => {
    const had = !!prompt;
    const before = newSession();
    toast(had ? 'New session started. Your last prompt is saved in Library → History.' : 'Fresh start. Everything is cleared.', { label: 'Undo', run: () => replace(before) });
  };

  const idx = TABS.findIndex((x) => x.id === tab);
  const engineLabel = ENGINES.find((e) => e.id === state.prompt.engine)?.label || 'Universal';

  return (
    <div className="app">
      <UpdateBanner />
      <header className="topbar">
        <div className="brand">
          <span className="mark" aria-hidden>◆</span>
          <div>
            <h1>Art<em>X</em></h1>
            <p>Art Director Pro · v{APP_VERSION}</p>
          </div>
        </div>
        <div className="top-actions">
          <button type="button" className="btn gold small new-session" onClick={onNewSession} aria-label="New session" title="New session: saves your prompt to History, then starts clean" data-testid="new-session">＋ <span>New</span></button>
          <button type="button" className="btn ghost small icon" onClick={() => setSettingsOpen(true)} aria-label={t('settings')} data-testid="settings-btn">⚙</button>
          <button type="button" className="btn ghost small" onClick={() => goTo('final')} data-testid="go-final">{t('prompt')} →</button>
        </div>
      </header>

      <nav className="tabstrip" ref={stripRef} role="tablist" aria-label="Studio sections">
        {TABS.map((x, i) => {
          const n = count(state, x.id, lib.history.filter((h) => h.favourite).length);
          return (
            <button key={x.id} type="button" role="tab" aria-selected={tab === x.id} data-tab={x.id} data-testid={`tab-${x.id}`} className={`tab${tab === x.id ? ' on' : ''}`} onClick={() => goTo(x.id)}>
              <svg viewBox="0 0 24 24" aria-hidden><path d={ICONS[x.id]} /></svg>
              <span className="tab-label"><small>{i + 1}</small> {t(x.id)}</span>
              {n > 0 && <span className="tab-count">{n}</span>}
            </button>
          );
        })}
      </nav>

      <main className="content" data-testid={`panel-${tab}`}>
        {tab === 'subject' && <SubjectTab />}
        {__ADP_IMAGE_ANALYSIS__ && tab === 'analyse' && <AnalyseSlot />}
        {tab === 'direction' && <ArtDirectionTab />}
        {tab === 'artists' && <ArtistsTab />}
        {tab === 'styles' && <StylesTab goFusion={() => goTo('fusion')} />}
        {tab === 'materials' && <MaterialsTab />}
        {tab === 'colours' && <ColoursTab />}
        {tab === 'fusion' && <FusionTab />}
        {tab === 'final' && <FinalTab goTo={goTo} />}
        {tab === 'motion' && <MotionTab />}
        {tab === 'social' && <SocialTab />}
        {tab === 'library' && <LibraryTab />}

        <div className="pager">
          {idx > 0 ? <button type="button" className="btn ghost" onClick={() => goTo(TABS[idx - 1].id)} data-testid="prev-tab">← {t(TABS[idx - 1].id)}</button> : <span />}
          {idx < TABS.length - 1 && <button type="button" className="btn" onClick={() => goTo(TABS[idx + 1].id)} data-testid="next-tab">{t(TABS[idx + 1].id)} →</button>}
        </div>
      </main>

      {!['final', 'motion', 'social', 'library'].includes(tab) && (
        <aside className={`livebar${expanded ? ' open' : ''}`} aria-label="Live prompt">
          <button type="button" className="live-text" onClick={() => setExpanded(!expanded)} aria-expanded={expanded} data-testid="live-toggle">
            <span className="eyebrow">{t('livePrompt')} · {engineLabel}</span>
            <span className="live-prompt" data-testid="live-prompt">{prompt || 'Your prompt builds here as you choose.'}</span>
          </button>
          <button type="button" className="btn gold" disabled={!prompt} onClick={async () => { const ok = await copyText(prompt); toast(ok ? 'Prompt copied' : 'Copy failed'); if (ok) remember(); }} data-testid="live-copy">{t('copy')}</button>
        </aside>
      )}

      {settingsOpen && <SettingsSheet onClose={() => setSettingsOpen(false)} />}
      <div className={`toast${toastMsg ? ' show' : ''}${toastAction ? ' has-action' : ''}`} role="status" aria-live="polite" data-testid="toast">
        <span data-testid="toast-text">{toastMsg}</span>
        {toastAction && toastMsg && <button type="button" className="toast-action" data-testid="toast-action" onClick={() => { toastAction.run(); toast('Undone'); }}>{toastAction.label}</button>}
      </div>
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
