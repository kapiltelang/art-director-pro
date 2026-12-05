import { useStudio } from '../store';
import { FEATURES } from '../features';
import { Segmented } from './ui';
import type { Lang } from '../lib/settings';

export function SettingsSheet({ onClose }: { onClose: () => void }) {
  const { settings, setSettings, t } = useStudio();
  return (
    <div className="sheet-backdrop" onClick={onClose} data-testid="settings-sheet">
      <div className="sheet" role="dialog" aria-modal="true" aria-label={t('settings')} onClick={(e) => e.stopPropagation()}>
        <header className="section-head"><h3>{t('settings')}</h3><button type="button" className="btn ghost small" onClick={onClose} data-testid="settings-close">✕</button></header>
        <p className="muted small">Interface language (prompts stay in English, which every engine understands best)</p>
        <Segmented<Lang> value={settings.lang} onChange={(v) => setSettings({ lang: v })} testid="lang" options={[{ id: 'en', label: 'English' }, { id: 'hi', label: 'हिन्दी' }, { id: 'mr', label: 'मराठी' }]} />
        <label className="toggle"><input type="checkbox" checked={settings.largeText} onChange={(e) => setSettings({ largeText: e.target.checked })} data-testid="large-text" /><span>Larger text</span></label>
        <label className="toggle"><input type="checkbox" checked={settings.highContrast} onChange={(e) => setSettings({ highContrast: e.target.checked })} data-testid="high-contrast" /><span>High contrast</span></label>
        <div className="about">
          <h4>Free and private</h4>
          <p className="muted small">ArtX (Art Director Pro) is free and needs no account or API key. Everything runs on your device: your prompts, library and images never leave it.{FEATURES.imageAnalysis ? ' The optional image models are free open-source downloads from Hugging Face, cached after the first use.' : ''}</p>
        </div>
      </div>
    </div>
  );
}
