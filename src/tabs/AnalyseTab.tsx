/** Hidden unless FEATURES.imageAnalysis is true in src/features.ts. */
import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { useStudio } from '../store';
import { Section, SuggestionList, CopyShare } from '../components/ui';
import { analysePixels, type ImageAnalysis } from '../lib/imageStats';
import { analysisSuggestions, recreatePrompt, type AnalysisBundle } from '../lib/analysis';
import { paletteSentenceFromHex } from '../lib/colorNames';
import { PALETTE_INDEX } from '../data/colours';
import { uid } from '../lib/state';
import { applySuggestion } from '../lib/suggest';
import type { VisionCat } from '../vision/labels';
import type { Scored } from '../vision/score';
// Only types and constants are imported eagerly; the runtime (and transformers.js) loads on tap.
import { VISION_DOWNLOAD_MB, CAPTION_DOWNLOAD_MB } from '../vision/sizes';

interface Cache { url: string; blob: Blob; stats: ImageAnalysis; vision?: Record<VisionCat, Scored[]>; visionMs?: number; device?: string; caption?: string; captionMs?: number }
let cache: Cache | null = null; // kept in memory only: images are never stored or uploaded

const CAT_TITLES: [VisionCat, string][] = [['kind', 'Image type'], ['style', 'Style / movement'], ['medium', 'Medium'], ['subject', 'Subject'], ['lighting', 'Lighting'], ['mood', 'Mood']];

async function fileToPixels(blob: Blob): Promise<{ px: Uint8ClampedArray; w: number; h: number; ow: number; oh: number }> {
  const bmp = await createImageBitmap(blob);
  const max = 160;
  const s = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const w = Math.max(1, Math.round(bmp.width * s)), h = Math.max(1, Math.round(bmp.height * s));
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(bmp, 0, 0, w, h);
  const px = ctx.getImageData(0, 0, w, h).data;
  const out = { px, w, h, ow: bmp.width, oh: bmp.height };
  bmp.close?.();
  return out;
}

const pctBar = (v: number) => <span className="bar"><span style={{ width: `${Math.round(Math.max(0, Math.min(1, v)) * 100)}%` }} /></span>;

export function AnalyseTab() {
  const { state, update, toast } = useStudio();
  const [data, setData] = useState<Cache | null>(cache);
  const [busy, setBusy] = useState<'' | 'stats' | 'vision' | 'caption'>('');
  const [progress, setProgress] = useState<{ loadedMB: number; totalMB: number } | null>(null);
  const [error, setError] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);
  const camRef = useRef<HTMLInputElement>(null);
  useEffect(() => { cache = data; }, [data]);

  const bundle = (d: Cache | null): AnalysisBundle | null => (d ? { stats: d.stats, vision: d.vision, caption: d.caption } : null);
  const pushSuggestions = (d: Cache) => {
    const sug = analysisSuggestions(bundle(d)!);
    update((s) => { s.suggestions = [...s.suggestions.filter((x) => !(x.source === 'image' && x.status === 'pending')), ...sug]; });
  };

  const onFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) return toast('Please choose an image file');
    setBusy('stats'); setError('');
    try {
      const { px, w, h, ow, oh } = await fileToPixels(file);
      const stats = analysePixels(px, w, h, ow, oh);
      if (data?.url) URL.revokeObjectURL(data.url);
      const next: Cache = { url: URL.createObjectURL(file), blob: file, stats };
      setData(next);
      pushSuggestions(next);
    } catch (err) {
      setError(`Could not read that image (${(err as Error).message}).`);
    } finally { setBusy(''); }
  };

  const deep = async () => {
    if (!data) return;
    setBusy('vision'); setError(''); setProgress(null);
    try {
      const rt = await import('../vision/runtime');
      const r = await rt.classifyImage(data.blob, (p) => setProgress(p));
      const next = { ...data, vision: r.scores, visionMs: r.ms, device: r.device };
      setData(next);
      pushSuggestions(next);
      toast(`Analysed on this device in ${(r.ms / 1000).toFixed(1)} s`);
    } catch (err) {
      setError(`Deep analysis needs a one-time download and could not finish: ${(err as Error).message}. Colour and composition analysis still work offline.`);
    } finally { setBusy(''); setProgress(null); }
  };

  const describe = async () => {
    if (!data) return;
    setBusy('caption'); setError(''); setProgress(null);
    try {
      const rt = await import('../vision/runtime');
      const r = await rt.captionImage(data.blob, (p) => setProgress(p));
      const next = { ...data, caption: r.text, captionMs: r.ms };
      setData(next);
      pushSuggestions(next);
    } catch (err) {
      setError(`Captioning could not finish: ${(err as Error).message}`);
    } finally { setBusy(''); setProgress(null); }
  };

  const usePalette = () => {
    if (!data) return;
    const hexes = data.stats.palette.slice(0, 5).map((p) => p.hex);
    update((d) => { d.customColours.push({ id: uid('p'), text: paletteSentenceFromHex(hexes), hexes }); });
    toast('Palette added to Colours');
  };
  const approveAll = () => {
    update((d) => {
      for (const s of d.suggestions.filter((x) => x.source === 'image' && x.status === 'pending' && !x.text.startsWith('Closest preset'))) applySuggestion(d, s);
      d.suggestions = d.suggestions.filter((x) => !(x.source === 'image' && x.status === 'pending'));
    });
    toast('All image suggestions applied');
  };

  const pending = state.suggestions.filter((s) => s.source === 'image' && s.status === 'pending');
  const b = bundle(data);
  const recreated = b ? recreatePrompt(b, state.prompt.engine) : '';
  const st = data?.stats;

  return (
    <div className="tab-body">
      <div className="hero">
        <p className="eyebrow">Image input</p>
        <h2>Analyse an image</h2>
        <p className="muted">Upload or shoot a reference. Colours, tone and composition are measured instantly on your device. Optional deep analysis runs a free open model in your browser. Your image never leaves your phone.</p>
      </div>

      <div className="btn-row">
        <button type="button" className="btn gold" onClick={() => fileRef.current?.click()} data-testid="analyse-upload">Choose image</button>
        <button type="button" className="btn" onClick={() => camRef.current?.click()} data-testid="analyse-camera">Use camera</button>
        <input ref={fileRef} type="file" accept="image/*" hidden onChange={onFile} data-testid="analyse-file" />
        <input ref={camRef} type="file" accept="image/*" capture="environment" hidden onChange={onFile} data-testid="analyse-camera-file" />
      </div>
      {busy === 'stats' && <p className="muted">Reading colours…</p>}
      {error && <p className="notice error" data-testid="analyse-error">{error}</p>}

      {data && st && (
        <>
          <div className="analyse-preview">
            <img src={data.url} alt="Your reference image" data-testid="analyse-preview" />
          </div>

          <Section title="Dominant palette" sub="k-means clustering of the pixels" id="palette" right={<button type="button" className="btn gold small" onClick={usePalette} data-testid="use-palette">Use as palette</button>}>
            <div className="swatch-row" data-testid="palette-swatches">
              {st.palette.slice(0, 6).map((p) => (
                <div key={p.hex} className="swatch-item" data-testid="swatch-item" data-hex={p.hex}>
                  <span className="swatch-chip" style={{ background: p.hex }} />
                  <strong>{p.hex}</strong>
                  <span className="muted small">{p.name} · {Math.round(p.share * 100)}%</span>
                </div>
              ))}
            </div>
            <p className="muted small">Closest preset: {PALETTE_INDEX[st.nearestPalette]?.label}</p>
          </Section>

          <Section title="Tone & composition" id="stats">
            <dl className="stats" data-testid="image-stats">
              <dt>Brightness</dt><dd>{pctBar(st.brightness)} {Math.round(st.brightness * 100)}%</dd>
              <dt>Contrast</dt><dd>{pctBar(st.contrast)} {Math.round(st.contrast * 100)}%</dd>
              <dt>Saturation</dt><dd>{pctBar(st.saturation)} {Math.round(st.saturation * 100)}%</dd>
              <dt>Warmth</dt><dd>{pctBar((st.warmth + 1) / 2)} {st.warmth > 0.15 ? 'warm' : st.warmth < -0.12 ? 'cool' : 'neutral'}</dd>
              <dt>Aspect</dt><dd data-testid="image-aspect">{st.width}×{st.height} → {st.aspect}</dd>
            </dl>
            <p className="muted small" data-testid="image-words">{st.words.join(' · ')}</p>
          </Section>

          <Section title="Deep analysis (optional)" id="vision" sub={`Free open-source CLIP model running inside your browser. One-time download of about ${VISION_DOWNLOAD_MB} MB, then cached for offline use. Recognises style, medium, subject, lighting and mood from this app’s catalogue.`}>
            <button type="button" className="btn gold" onClick={deep} disabled={!!busy} data-testid="deep-analyse">{data.vision ? 'Re-run deep analysis' : `Deep analyse (≈${VISION_DOWNLOAD_MB} MB once)`}</button>
            <button type="button" className="btn" onClick={describe} disabled={!!busy} data-testid="caption-btn">{data.caption ? 'Re-describe' : `Describe the scene (experimental, +≈${CAPTION_DOWNLOAD_MB} MB once)`}</button>
            <p className="muted small">Scene description uses Florence-2: good on photos, often vague on stylised art. Its sentence becomes a pending subject suggestion.</p>
            {(busy === 'vision' || busy === 'caption') && (
              <p className="muted" data-testid="vision-progress">
                {progress && progress.totalMB > 0 ? `Downloading model ${progress.loadedMB.toFixed(1)} / ${progress.totalMB.toFixed(1)} MB…` : busy === 'vision' ? 'Loading model and analysing…' : 'Loading caption model and describing…'}
              </p>
            )}
            {data.caption && <p className="caption-result" data-testid="caption-result">“{data.caption}” <span className="muted small">({((data.captionMs || 0) / 1000).toFixed(1)} s)</span></p>}
            {data.vision && (
              <div className="vision-grid" data-testid="vision-results">
                <p className="muted small">Ran on {data.device === 'webgpu' ? 'WebGPU' : 'WebAssembly'} in {((data.visionMs || 0) / 1000).toFixed(1)} s. Percentages are relative confidence within each group.</p>
                {CAT_TITLES.map(([cat, title]) => (
                  <div key={cat} className="vision-cat" data-testid={`vision-${cat}`}>
                    <h4>{title}</h4>
                    <ol>{data.vision![cat].slice(0, 3).map((x) => <li key={x.id}><span>{x.label}</span> <span className="muted small">{Math.round(x.score * 100)}%</span></li>)}</ol>
                  </div>
                ))}
              </div>
            )}
          </Section>

          <Section title="Suggestions from this image" sub="Pending until you approve each one" id="image-suggestions" right={pending.length > 1 ? <button type="button" className="btn ghost small" onClick={approveAll} data-testid="approve-all">Approve all</button> : undefined}>
            <SuggestionList items={pending} testid="image-pending" />
            {!pending.length && <p className="muted small">All handled.</p>}
          </Section>

          <Section title="Recreated prompt" sub="What this image would look like as a prompt for your chosen engine" right={<CopyShare text={recreated} label="Recreated prompt" testid="recreated" />}>
            <p className="pre recreated" data-testid="recreated-prompt">{recreated}</p>
          </Section>
        </>
      )}
    </div>
  );
}
