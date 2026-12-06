import { useRef, useState, type ChangeEvent } from 'react';
import { useStudio, toggleIn } from '../store';
import { ENGINES, ASPECTS, MOODS, NEGATIVE_PRESETS, MJ_VERSIONS } from '../data/promptOptions';
import { Section, Chip, Segmented, CopyShare } from '../components/ui';
import { downloadFile, stamp } from '../lib/io';
import { toPreset, fromPreset } from '../lib/state';
import { buildAll, negativeList, positiveRewrites } from '../lib/prompt';
import { checkPrompt } from '../lib/checker';
import { makeVariations } from '../lib/variations';
import { saveProject, makeSeries } from '../lib/library';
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

import { SuggestAllBar, useSuggestActions } from '../components/SuggestBar';

export function FinalTab({ goTo }: { goTo: (tab: string) => void }) {
  const { state, update, prompt, toast, reset, replace, remember, setLib } = useStudio();
  const p = state.prompt;
  const fileRef = useRef<HTMLInputElement>(null);
  const [showAll, setShowAll] = useState(false);
  const [variations, setVariations] = useState<ReturnType<typeof makeVariations> | null>(null);
  const [projectName, setProjectName] = useState('');
  const { autoPrompt } = useSuggestActions();
  const autoN = state.ui.auto?.autoprompt;
  const ver = MJ_VERSIONS.find((v) => v.id === p.mj.version) || MJ_VERSIONS[0];
  const checks = checkPrompt(state);
  const fluxDropped = p.engine === 'flux' ? positiveRewrites(negativeList(state)).dropped : [];

  const recipe: { tab: string; label: string; n: number }[] = [
    { tab: 'subject', label: 'Subject', n: [state.subject.main, state.subject.details, state.subject.setting].filter((x) => x.trim()).length + state.motifs.length + state.customMotifs.length },
    { tab: 'direction', label: 'Art Direction', n: AD_CATEGORIES.reduce((a, c) => a + (state.artDirection[c.id]?.length || 0) + (state.adCustom[c.id]?.length || 0), 0) + state.suggestions.filter((s) => s.status === 'approved' && !s.apply).length },
    { tab: 'artists', label: 'Artists', n: state.artists.length + state.customArtists.length },
    { tab: 'styles', label: 'Styles', n: state.styles.length + state.customStyles.length },
    { tab: 'materials', label: 'Materials', n: state.materials.length + state.customMaterials.length },
    { tab: 'colours', label: 'Colours', n: state.colours.length + state.customColours.length },
    { tab: 'fusion', label: state.fusion.finalized ? 'Fusion ✓' : 'Fusion', n: state.fusion.finalized ? state.fusion.items.length : 0 },
  ];

  const onTxt = () => { downloadFile(`art-director-prompt-${p.engine}-${stamp()}.txt`, prompt + '\n'); remember(); toast('Prompt saved as .txt'); };
  const onJson = () => { downloadFile(`art-director-preset-${stamp()}.json`, JSON.stringify(toPreset(state), null, 2), 'application/json'); toast('Preset exported'); };
  const onImport = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const next = fromPreset(JSON.parse(await file.text()));
      if (!next) throw new Error('bad');
      remember();
      replace({ ...next, ui: { tab: 'final' } });
      toast('Preset loaded · previous work saved in History');
    } catch {
      toast('That file is not an ArtX preset');
    }
    e.target.value = '';
  };
  const onReset = () => {
    if (window.confirm('Start a new, empty studio? Your current work is saved in Library → History, and Projects, Favourites and Series are kept.')) { reset(); toast('New studio · previous work saved in History'); }
  };
  const all = showAll ? buildAll(state) : null;

  return (
    <div className="tab-body">
      <div className="hero">
        <p className="eyebrow">Step 8 · Output</p>
        <h2>Final Prompt</h2>
        <p className="muted">Every tab feeds this one prompt. The output is pure image instructions: no headings, labels or empty fields.</p>
      </div>

      {autoN && prompt && (
        <div className="auto-bar" data-testid="auto-bar">
          <div className="auto-bar-text">
            <span className="eyebrow">⚡ Auto prompt · variation {autoN.n + 1}</span>
            <p className="muted small">Built from your subject and saved to Library → History. Tap another variation for a different coherent look.</p>
          </div>
          <div className="btn-row">
            <CopyShare text={prompt} label="Prompt" testid="auto" onDone={remember} />
            <button type="button" className="btn gold small" onClick={() => autoPrompt()} data-testid="auto-again">⚡ Another variation</button>
          </div>
        </div>
      )}
      <SuggestAllBar testid="final-suggest-all" />

      <Section title="Target engine">
        <Segmented<Engine> value={p.engine} options={ENGINES.map((e) => ({ id: e.id, label: e.label }))} onChange={(v) => update((d) => { d.prompt.engine = v; })} testid="engine" />
        <p className="muted small">{ENGINES.find((e) => e.id === p.engine)?.note}</p>
        {p.engine === 'chatgpt' && (
          <label className="toggle">
            <input type="checkbox" checked={p.chatgptBrief} onChange={(e) => update((d) => { d.prompt.chatgptBrief = e.target.checked; })} data-testid="chatgpt-brief" />
            <span>Structured brief (short paragraphs, one idea each)</span>
          </label>
        )}
      </Section>

      <Section title="Your prompt" right={<span className="muted small" data-testid="word-count">{prompt ? prompt.split(/\s+/).length : 0} words</span>}>
        <div className="prompt-box">
          {prompt ? (
            <textarea className="prompt-out" readOnly value={prompt} data-testid="final-prompt" rows={Math.min(16, Math.max(5, Math.ceil(prompt.length / 42) + (prompt.match(/\n/g) || []).length))} aria-label="Final prompt" />
          ) : (
            <p className="empty" data-testid="final-empty">Start with a subject or tap a few thumbnails, and your prompt will appear here.</p>
          )}
        </div>
        <div className="btn-row">
          <CopyShare text={prompt} label="Prompt" testid="final" onDone={remember} />
          <button type="button" className="btn" onClick={onTxt} disabled={!prompt} data-testid="download-txt">Save .txt</button>
          <button type="button" className="btn" onClick={onJson} data-testid="export-json">Export preset</button>
          <button type="button" className="btn" onClick={() => fileRef.current?.click()} data-testid="import-json">Import preset</button>
          <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={onImport} data-testid="import-file" />
        </div>
        <div className="adder">
          <input value={projectName} onChange={(e) => setProjectName(e.target.value)} placeholder="Project name (optional)" data-testid="project-name" aria-label="Project name" />
          <button type="button" className="btn" data-testid="save-project" onClick={() => { setLib((l) => saveProject(l, projectName, state)); toast('Saved to Library → Projects'); setProjectName(''); }}>Save project</button>
          <button type="button" className="btn ghost" data-testid="save-series" onClick={() => { const name = window.prompt('Name this series bible (locks style, palette, sref, seed and negatives):', projectName || 'My series'); if (name !== null) { setLib((l) => ({ ...l, series: [makeSeries(name, state), ...l.series] })); toast('Series bible saved in Library'); } }}>Save as series</button>
        </div>
        <div className="recipe">
          {recipe.map((r) => (
            <button key={r.tab} type="button" className={`recipe-item${r.n ? ' on' : ''}`} onClick={() => goTo(r.tab)}>
              <span>{r.label}</span><strong>{r.n}</strong>
            </button>
          ))}
        </div>
      </Section>

      <Section title="Prompt check" sub="Rule-based checks on this device" id="checker">
        <ul className="checks" data-testid="checks">
          {checks.map((c, i) => (
            <li key={i} className={`chk ${c.level}`} data-level={c.level}>
              <span aria-hidden>{c.level === 'warn' ? '⚠' : c.level === 'ok' ? '✓' : '💡'}</span> {c.text}
              {c.tab && <button type="button" className="btn ghost small" onClick={() => goTo(c.tab!)}>Fix</button>}
            </li>
          ))}
        </ul>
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
        {p.aspect === '9:16' && <p className="notice small" data-testid="safezone-tip">Reel safe zone: the app’s buttons and caption cover roughly the top 14% and bottom 20% of a 9:16 frame, and the grid crops to the centre 3:4. Keep faces and key detail in the middle.</p>}
        <label className="toggle">
          <input type="checkbox" checked={p.safeZone} onChange={(e) => update((d) => { d.prompt.safeZone = e.target.checked; })} data-testid="safezone-toggle" />
          <span>Ask the engine to keep the subject in the safe zone</span>
        </label>
        <label className="toggle">
          <input type="checkbox" checked={p.tile} onChange={(e) => update((d) => { d.prompt.tile = e.target.checked; })} data-testid="tile-toggle" />
          <span>Seamless tile / repeating pattern {p.engine === 'midjourney' ? '(adds --tile)' : '(adds a tiling instruction)'}</span>
        </label>
      </Section>

      <Section title="Mood">
        <div className="chips">
          {MOODS.map((m) => <Chip key={m} active={p.moods.includes(m)} onClick={() => update((d) => { d.prompt.moods = toggleIn(d.prompt.moods, m); })} testid={`mood-${m}`}>{m}</Chip>)}
        </div>
        <input value={p.customMood} placeholder="Other moods, comma separated" onChange={(e) => update((d) => { d.prompt.customMood = e.target.value; })} data-testid="custom-mood" />
      </Section>

      <Section title="Avoid" sub={p.engine === 'midjourney' ? 'Becomes --no for Midjourney' : p.engine === 'flux' ? 'Flux ignores negatives: known ones are rewritten as positive instructions, others are left out' : 'Becomes an “Avoid …” sentence'}>
        <div className="chips">
          {NEGATIVE_PRESETS.map((n) => <Chip key={n} active={p.negatives.includes(n)} onClick={() => update((d) => { d.prompt.negatives = toggleIn(d.prompt.negatives, n); })} testid={`neg-${n}`}>{n}</Chip>)}
        </div>
        <textarea rows={2} value={p.negativeText} placeholder="Anything else to avoid, comma separated" onChange={(e) => update((d) => { d.prompt.negativeText = e.target.value; })} data-testid="negative-text" />
        {fluxDropped.length > 0 && <p className="muted small" data-testid="flux-dropped">Left out for Flux: {fluxDropped.join(', ')}</p>}
      </Section>

      <Section title="Additional instructions">
        <textarea rows={3} value={p.additional} placeholder="e.g. Dewdrops on the petals catch tiny reflections of the sunrise" onChange={(e) => update((d) => { d.prompt.additional = e.target.value; })} data-testid="additional" />
      </Section>

      {p.engine === 'midjourney' && (
        <Section title="Midjourney parameters" id="mj" sub="Verified for V8.2 (default), V8.1, V7, Niji 7 and Niji 8">
          <label className="field">
            <span>Model version</span>
            <select value={p.mj.version} onChange={(e) => update((d) => { d.prompt.mj.version = e.target.value; })} data-testid="mj-version">
              {MJ_VERSIONS.map((v) => <option key={v.id} value={v.id}>{v.label}</option>)}
            </select>
          </label>
          {([['stylize', 0, 1000, 'Stylize', 10], ['chaos', 0, 100, 'Chaos', 1], ['weird', 0, 3000, 'Weird', 10], ['exp', 0, 100, 'Experimental (--exp)', 1]] as const).map(([k, min, max, label, step]) => (
            <label className="field" key={k}>
              <span>{label} <strong>{p.mj[k]}</strong></span>
              <input type="range" min={min} max={max} step={step} value={p.mj[k]} onChange={(e) => update((d) => { d.prompt.mj[k] = Number(e.target.value); })} data-testid={`mj-${k}`} />
            </label>
          ))}
          <label className="field">
            <span>Style reference (--sref): codes, “random” or image URLs</span>
            <input value={p.mj.sref} onChange={(e) => update((d) => { d.prompt.mj.sref = e.target.value; })} placeholder="e.g. 1234567890 https://…/ref.png" data-testid="mj-sref" />
          </label>
          {p.mj.sref.trim() && (
            <label className="field">
              <span>Style weight (--sw) <strong>{p.mj.sw}</strong></span>
              <input type="range" min={0} max={1000} step={10} value={p.mj.sw} onChange={(e) => update((d) => { d.prompt.mj.sw = Number(e.target.value); })} data-testid="mj-sw" />
            </label>
          )}
          <label className="field">
            <span>Seed (--seed, 0–4294967295)</span>
            <input inputMode="numeric" value={p.mj.seed} onChange={(e) => update((d) => { d.prompt.mj.seed = e.target.value.replace(/\D/g, ''); })} placeholder="optional" data-testid="mj-seed" />
          </label>
          <label className="toggle">
            <input type="checkbox" checked={p.mj.p} onChange={(e) => update((d) => { d.prompt.mj.p = e.target.checked; })} data-testid="mj-p" />
            <span>Personalization (--p)</span>
          </label>
          {p.mj.p && <input value={p.mj.pCode} onChange={(e) => update((d) => { d.prompt.mj.pCode = e.target.value; })} placeholder="Profile or moodboard code (optional)" data-testid="mj-pcode" aria-label="Personalization code" />}
          <label className="toggle">
            <input type="checkbox" checked={p.mj.raw} disabled={ver.niji} onChange={(e) => update((d) => { d.prompt.mj.raw = e.target.checked; })} data-testid="mj-raw" />
            <span>Raw (--raw): less automatic beautification{ver.niji ? ' · not added for Niji' : ''}</span>
          </label>
          <label className="toggle">
            <input type="checkbox" checked={p.mj.hd} disabled={!ver.hd} onChange={(e) => update((d) => { d.prompt.mj.hd = e.target.checked; })} data-testid="mj-hd" />
            <span>HD (--hd){ver.hd ? ': higher resolution, about 1.6× the GPU time' : ' · V8.1, V8.2 and Niji 8 only'}</span>
          </label>
        </Section>
      )}

      <Section title="Batch of 4 variations" sub="Swaps lighting, palette, composition or mood" right={<button type="button" className="btn ghost" onClick={() => setVariations(makeVariations(state, String(Date.now())))} disabled={!prompt} data-testid="variations-btn">Make 4</button>}>
        {variations && (
          <div className="compare" data-testid="variations">
            {variations.map((v, i) => (
              <div key={i} className="compare-item" data-testid="variation">
                <div className="compare-head"><strong>{v.label}</strong><span><CopyShare text={v.prompt} label={v.label} testid={`var-${i}`} /><button type="button" className="btn ghost small" onClick={() => { remember(); replace({ ...v.state, ui: { tab: 'final' } }); setVariations(null); toast('Variation loaded'); }}>Use</button></span></div>
                <p>{v.prompt}</p>
              </div>
            ))}
          </div>
        )}
      </Section>

      <Section title="Compare engines" right={<button type="button" className="btn ghost" onClick={() => setShowAll(!showAll)} data-testid="compare-toggle">{showAll ? 'Hide' : `Show all ${ENGINES.length}`}</button>}>
        {all && (
          <div className="compare">
            {ENGINES.map((e) => (
              <div key={e.id} className="compare-item" data-testid={`compare-${e.id}`}>
                <div className="compare-head"><strong>{e.label}</strong><CopyShare text={all[e.id]} label={`${e.label} prompt`} testid={`cmp-${e.id}`} onDone={remember} /></div>
                <p className="pre">{all[e.id] || '—'}</p>
              </div>
            ))}
          </div>
        )}
      </Section>

      <Section title="Studio">
        <button type="button" className="btn danger" onClick={onReset} data-testid="reset-btn">New empty studio</button>
        <p className="muted small">Your work saves automatically on this device. Starting fresh keeps everything in Library (History, Favourites, Projects, Series).</p>
      </Section>
    </div>
  );
}
