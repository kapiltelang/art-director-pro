import { useStudio, toggleIn } from '../store';
import { Section, Chip, CopyShare } from '../components/ui';
import { VIDEO_ENGINES, VIDEO_ENGINE_INDEX, MOVES, CAMERAS, PACES, ENDINGS } from '../data/motion';
import { buildMotionPrompt } from '../lib/motion';
import { SuggestBar } from '../components/SuggestBar';
import type { VideoEngine } from '../types';

export function MotionTab() {
  const { state, update, prompt } = useStudio();
  const m = state.motion;
  const eng = VIDEO_ENGINE_INDEX[m.engine];
  const out = buildMotionPrompt(state);
  const set = <K extends keyof typeof m>(k: K, v: (typeof m)[K]) => update((d) => { d.motion[k] = v; });

  return (
    <div className="tab-body">
      <div className="hero">
        <p className="eyebrow">Step 9 · Motion</p>
        <h2>Turn the still into a video prompt</h2>
        <p className="muted">Video engines already see your image. Describe only what changes: what moves, the camera, the pace and the ending beat.</p>
      </div>
      <SuggestBar kind="motion" hint="Fills only the empty motion slots (what moves, camera, pace, ending) from your subject." />
      {!prompt && <p className="notice">Tip: build your still first, then animate it here.</p>}

      <Section title="Video engine">
        <div className="segmented wrap" role="radiogroup" data-testid="video-engine">
          {VIDEO_ENGINES.map((e) => (
            <button key={e.id} type="button" role="radio" aria-checked={m.engine === e.id} className={m.engine === e.id ? 'on' : ''} data-value={e.id} onClick={() => update((d) => { d.motion.engine = e.id as VideoEngine; if (!e.durations.includes(d.motion.duration)) d.motion.duration = e.durations[0]; if (!e.resolutions.includes(d.motion.resolution)) d.motion.resolution = e.resolutions[e.resolutions.length > 1 ? 1 : 0]; })}>{e.label}</button>
          ))}
        </div>
        <p className="muted small">{eng.note}</p>
      </Section>

      <Section title="What moves" sub="Pick one or two: fewer moves look more natural">
        <div className="chips">
          {MOVES.map((x) => <Chip key={x.id} active={m.moves.includes(x.id)} onClick={() => update((d) => { d.motion.moves = toggleIn(d.motion.moves, x.id); })} testid={`move-${x.id}`}>{x.label}</Chip>)}
        </div>
        <input value={m.customMove} onChange={(e) => set('customMove', e.target.value)} placeholder="Your own motion, e.g. the lantern sways on its chain" data-testid="custom-move" />
      </Section>

      <Section title="Camera">
        <div className="chips">
          {CAMERAS.map((c) => <Chip key={c.id} active={m.camera === c.id} onClick={() => set('camera', c.id)} testid={`camera-${c.id}`}>{c.label}</Chip>)}
        </div>
      </Section>

      <Section title="Pace">
        <div className="chips">
          {PACES.map((c) => <Chip key={c.id} active={m.pace === c.id} onClick={() => set('pace', m.pace === c.id ? '' : c.id)} testid={`pace-${c.id}`}>{c.label}</Chip>)}
        </div>
      </Section>

      <Section title="Ending beat">
        <div className="chips">
          {ENDINGS.map((c) => <Chip key={c.id} active={m.ending === c.id} onClick={() => set('ending', m.ending === c.id ? '' : c.id)} testid={`ending-${c.id}`}>{c.label}</Chip>)}
        </div>
        <input value={m.customEnding} onChange={(e) => set('customEnding', e.target.value)} placeholder="Or describe your own final moment" data-testid="custom-ending" />
      </Section>

      {eng.audio && (
        <Section title="Sound" sub={`${eng.label} generates audio with the video`}>
          <input value={m.sound} onChange={(e) => set('sound', e.target.value)} placeholder="e.g. soft rain, distant temple bells and a low cello drone" data-testid="motion-sound" />
        </Section>
      )}

      {m.engine === 'mj' ? (
        <Section title="Midjourney video settings" id="mjvideo">
          <div className="segmented" role="radiogroup" data-testid="mj-motion">
            {(['low', 'high'] as const).map((v) => <button key={v} type="button" role="radio" aria-checked={m.mjMotion === v} className={m.mjMotion === v ? 'on' : ''} onClick={() => set('mjMotion', v)}>{v === 'low' ? 'Low motion' : 'High motion'}</button>)}
          </div>
          <label className="toggle"><input type="checkbox" checked={m.mjRaw} onChange={(e) => set('mjRaw', e.target.checked)} data-testid="mjv-raw" /><span>--raw: follow the text more literally</span></label>
          <label className="toggle"><input type="checkbox" checked={m.mjLoop} onChange={(e) => set('mjLoop', e.target.checked)} data-testid="mjv-loop" /><span>--loop: end on the start frame</span></label>
          {!m.mjLoop && <input value={m.mjEnd} onChange={(e) => set('mjEnd', e.target.value)} placeholder="--end frame image URL (optional)" data-testid="mjv-end" aria-label="End frame URL" />}
          <label className="field">
            <span>Batch size (--bs)</span>
            <select value={m.mjBs} onChange={(e) => set('mjBs', Number(e.target.value))} data-testid="mjv-bs">
              {[4, 2, 1].map((n) => <option key={n} value={n}>{n} video{n > 1 ? 's' : ''}{n === 4 ? ' (default)' : ''}</option>)}
            </select>
          </label>
          <label className="field">
            <span>Resolution (set in Midjourney’s settings panel)</span>
            <select value={m.resolution} onChange={(e) => set('resolution', e.target.value)} data-testid="mjv-res">
              {eng.resolutions.map((r) => <option key={r}>{r}</option>)}
            </select>
          </label>
        </Section>
      ) : (
        <Section title={`${eng.label} settings`} sub="Chosen in the engine’s own app, not pasted into the prompt">
          <label className="field">
            <span>Length</span>
            <select value={m.duration} onChange={(e) => set('duration', Number(e.target.value))} data-testid="video-duration">
              {eng.durations.map((d) => <option key={d} value={d}>{d} seconds</option>)}
            </select>
          </label>
          <label className="field">
            <span>Resolution</span>
            <select value={m.resolution} onChange={(e) => set('resolution', e.target.value)} data-testid="video-resolution">
              {eng.resolutions.map((r) => <option key={r}>{r}</option>)}
            </select>
          </label>
        </Section>
      )}

      <label className="toggle">
        <input type="checkbox" checked={m.crop916} onChange={(e) => set('crop916', e.target.checked)} data-testid="crop916" />
        <span>Keep action inside a 9:16 crop (added when your still is not already 9:16)</span>
      </label>

      {eng.negativeBox && (
        <Section title={`${eng.label} negative box`} sub="Kept out of the main prompt; paste into the engine’s separate negative field">
          <input value={m.negatives} onChange={(e) => set('negatives', e.target.value)} placeholder="e.g. morphing faces, flicker, extra limbs" data-testid="video-negatives" />
        </Section>
      )}

      <Section title="Video prompt" right={<CopyShare text={out.prompt} label="Video prompt" testid="motion" />}>
        {out.prompt ? <textarea className="prompt-out" readOnly value={out.prompt} rows={5} data-testid="motion-prompt" aria-label="Video prompt" /> : <p className="empty" data-testid="motion-empty">Pick what moves, a camera move or an ending to build the video prompt.</p>}
        {out.negativeBox && (
          <div className="neg-box" data-testid="motion-negbox">
            <p className="muted small">Negative box</p>
            <p>{out.negativeBox}</p>
            <CopyShare text={out.negativeBox} label="Negative prompt" testid="motion-neg" />
          </div>
        )}
        {out.settings.length > 0 && <ul className="settings-list" data-testid="motion-settings">{out.settings.map((s) => <li key={s}>{s}</li>)}</ul>}
      </Section>
    </div>
  );
}
