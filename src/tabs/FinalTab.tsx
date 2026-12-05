import { useRef, useState, type ChangeEvent } from 'react';
import { useStudio, toggleIn } from '../store';
import { ENGINES, ASPECTS, MOODS, NEGATIVE_PRESETS, MJ_VERSIONS } from '../data/promptOptions';
import { Section, Chip, Segmented } from '../components/ui';
import { copyText, downloadFile, stamp } from '../lib/io';
import { toPreset, fromPreset } from '../lib/state';
import { buildAll } from '../lib/prompt';
import { AD_CATEGORIES } from '../data/artDirection';
import type { Engine } from '../types';

function AspectIcon({ w, h }: { w: number; h: number }) {
  const s = 26 / Math.max(w, h);
  return (
    <svg viewBox="0 0 30 30" width="30" height="30" aria-hidden>
      <rect x={15 - (w * s) / 2} y={15 - (h * s) / 2} width={w * s} height={h * s} rx="2" fill="none" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  );
}

export function FinalTab({ goTo }: { goTo: (tab: string) => void }) {
  const { state, update, prompt, toast, reset, replace } = useStudio();
  const p = state.prompt;
  const fileRef = useRef<HTMLInputElement>(null);
  const [showAll, setShowAll] = useState(false);

  const recipe: { tab: string; label: string; n: number }[] = [
    { tab: 'subject', label: 'Subject', n: [state.subject.main, state.subject.details, state.subject.setting].filter((x) => x.trim()).length },
    { tab: 'direction', label: 'Art Direction', n: AD_CATEGORIES.reduce((a, c) => a + (state.artDirection[c.id]?.length || 0) + (state.adCustom[c.id]?.length || 0), 0) + state.suggestions.filter((s) => s.status === 'approved').length },
    { tab: 'artists', label: 'Artists', n: state.artists.length + state.customArtists.length },
    { tab: 'styles', label: 'Styles', n: state.styles.length + state.customStyles.length },
    { tab: 'materials', label: 'Materials', n: state.materials.length + state.customMaterials.length },
    { tab: 'colours', label: 'Colours', n: state.colours.length + state.customColours.length },
    { tab: 'fusion', label: state.fusion.finalized ? 'Fusion ✓' : 'Fusion', n: state.fusion.finalized ? state.fusion.items.length : 0 },
  ];

  const onCopy = async () => toast((await copyText(prompt)) ? 'Prompt copied' : 'Copy failed: long-press the prompt to copy');
  const onTxt = () => { downloadFile(`art-director-prompt-${p.engine}-${stamp()}.txt`, prompt + '\n'); toast('Prompt saved as .txt'); };
  const onJson = () => { downloadFile(`art-director-preset-${stamp()}.json`, JSON.stringify(toPreset(state), null, 2), 'application/json'); toast('Preset exported'); };
  const onImport = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const next = fromPreset(JSON.parse(await file.text()));
      if (!next) throw new Error('bad');
      replace({ ...next, ui: { tab: 'final' } });
      toast('Preset loaded');
    } catch {
      toast('That file is not an ART DIRECTOR PRO preset');
    }
    e.target.value = '';
  };
  const onReset = () => {
    if (window.confirm('Reset the whole studio? All selections will be cleared.')) { reset(); toast('Studio reset'); }
  };

  const all = showAll ? buildAll(state) : null;

  return (
    <div className="tab-body">
      <div className="hero">
        <p className="eyebrow">Step 8 · Output</p>
        <h2>Final Prompt</h2>
        <p className="muted">Every tab feeds this one prompt. The output is pure image instructions: no headings, labels or empty fields.</p>
      </div>

      <Section title="Target engine">
        <Segmented<Engine> value={p.engine} options={ENGINES.map((e) => ({ id: e.id, label: e.label }))} onChange={(v) => update((d) => { d.prompt.engine = v; })} testid="engine" />
        <p className="muted small">{ENGINES.find((e) => e.id === p.engine)?.note}</p>
      </Section>

      <Section title="Your prompt" right={<span className="muted small" data-testid="word-count">{prompt ? prompt.split(/\s+/).length : 0} words</span>}>
        <div className="prompt-box">
          {prompt ? (
            <textarea className="prompt-out" readOnly value={prompt} data-testid="final-prompt" rows={Math.min(14, Math.max(5, Math.ceil(prompt.length / 42)))} aria-label="Final prompt" />
          ) : (
            <p className="empty" data-testid="final-empty">Start with a subject or tap a few thumbnails, and your prompt will appear here.</p>
          )}
        </div>
        <div className="btn-row">
          <button type="button" className="btn gold" onClick={onCopy} disabled={!prompt} data-testid="copy-btn">Copy prompt</button>
          <button type="button" className="btn" onClick={onTxt} disabled={!prompt} data-testid="download-txt">Save .txt</button>
          <button type="button" className="btn" onClick={onJson} data-testid="export-json">Export preset</button>
          <button type="button" className="btn" onClick={() => fileRef.current?.click()} data-testid="import-json">Import preset</button>
          <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={onImport} data-testid="import-file" />
        </div>
        <div className="recipe">
          {recipe.map((r) => (
            <button key={r.tab} type="button" className={`recipe-item${r.n ? ' on' : ''}`} onClick={() => goTo(r.tab)}>
              <span>{r.label}</span><strong>{r.n}</strong>
            </button>
          ))}
        </div>
      </Section>

      <Section title="Aspect ratio">
        <div className="aspect-grid">
          {ASPECTS.map((a) => (
            <button key={a.id} type="button" className={`aspect${p.aspect === a.id ? ' on' : ''}`} aria-pressed={p.aspect === a.id} onClick={() => update((d) => { d.prompt.aspect = a.id; })} data-testid={`aspect-${a.id}`}>
              <AspectIcon w={a.w} h={a.h} />
              <strong>{a.id}</strong>
              <span>{a.label}</span>
            </button>
          ))}
        </div>
      </Section>

      <Section title="Mood">
        <div className="chips">
          {MOODS.map((m) => <Chip key={m} active={p.moods.includes(m)} onClick={() => update((d) => { d.prompt.moods = toggleIn(d.prompt.moods, m); })} testid={`mood-${m}`}>{m}</Chip>)}
        </div>
        <input value={p.customMood} placeholder="Other moods, comma separated" onChange={(e) => update((d) => { d.prompt.customMood = e.target.value; })} data-testid="custom-mood" />
      </Section>

      <Section title="Avoid" sub="Negative prompt: becomes --no for Midjourney and an ‘Avoid…’ sentence elsewhere">
        <div className="chips">
          {NEGATIVE_PRESETS.map((n) => <Chip key={n} active={p.negatives.includes(n)} onClick={() => update((d) => { d.prompt.negatives = toggleIn(d.prompt.negatives, n); })} testid={`neg-${n}`}>{n}</Chip>)}
        </div>
        <textarea rows={2} value={p.negativeText} placeholder="Anything else to avoid, comma separated" onChange={(e) => update((d) => { d.prompt.negativeText = e.target.value; })} data-testid="negative-text" />
      </Section>

      <Section title="Additional instructions">
        <textarea rows={3} value={p.additional} placeholder="e.g. Dewdrops on the petals catch tiny reflections of the sunrise" onChange={(e) => update((d) => { d.prompt.additional = e.target.value; })} data-testid="additional" />
      </Section>

      {p.engine === 'midjourney' && (
        <Section title="Midjourney parameters" id="mj">
          <label className="field">
            <span>Model version</span>
            <select value={p.mj.version} onChange={(e) => update((d) => { d.prompt.mj.version = e.target.value; })} data-testid="mj-version">
              {MJ_VERSIONS.map((v) => <option key={v} value={v}>{v.startsWith('niji') ? `Niji ${v.split(' ')[1]}` : `V${v}`}</option>)}
            </select>
          </label>
          {([['stylize', 0, 1000, 'Stylize'], ['chaos', 0, 100, 'Chaos'], ['weird', 0, 3000, 'Weird']] as const).map(([k, min, max, label]) => (
            <label className="field" key={k}>
              <span>{label} <strong>{p.mj[k]}</strong></span>
              <input type="range" min={min} max={max} step={k === 'chaos' ? 1 : 10} value={p.mj[k]} onChange={(e) => update((d) => { d.prompt.mj[k] = Number(e.target.value); })} data-testid={`mj-${k}`} />
            </label>
          ))}
          <label className="toggle">
            <input type="checkbox" checked={p.mj.raw} onChange={(e) => update((d) => { d.prompt.mj.raw = e.target.checked; })} data-testid="mj-raw" />
            <span>Raw style (less automatic beautification)</span>
          </label>
        </Section>
      )}

      <Section title="Compare engines" right={<button type="button" className="btn ghost" onClick={() => setShowAll(!showAll)} data-testid="compare-toggle">{showAll ? 'Hide' : 'Show all four'}</button>}>
        {all && (
          <div className="compare">
            {ENGINES.map((e) => (
              <div key={e.id} className="compare-item" data-testid={`compare-${e.id}`}>
                <div className="compare-head"><strong>{e.label}</strong><button type="button" className="btn ghost small" onClick={async () => toast((await copyText(all[e.id])) ? `${e.label} prompt copied` : 'Copy failed')}>Copy</button></div>
                <p>{all[e.id] || '—'}</p>
              </div>
            ))}
          </div>
        )}
      </Section>

      <Section title="Studio">
        <button type="button" className="btn danger" onClick={onReset} data-testid="reset-btn">Reset studio</button>
        <p className="muted small">Your work saves automatically on this device.</p>
      </Section>
    </div>
  );
}
