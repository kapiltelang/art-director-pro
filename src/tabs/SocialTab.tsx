import { useStudio } from '../store';
import { Section, Chip, CopyShare } from '../components/ui';
import { SuggestBar } from '../components/SuggestBar';
import { buildInstagram, buildX, hashtagCandidates, selectedHashtags, toggleHashtag, xLength, IG_MAX_TAGS, X_LIMIT, parseTags } from '../lib/captions';

export function SocialTab() {
  const { state, update, toast, settings, setSettings } = useStudio();
  const sel = selectedHashtags(state);
  const cands = hashtagCandidates(state);
  const ig = buildInstagram(state, settings);
  const x = buildX(state, settings);
  const xLen = xLength(x);
  const customCount = parseTags(state.social.customTags).length;

  return (
    <div className="tab-body">
      <div className="hero">
        <p className="eyebrow">Step 10 · Share</p>
        <h2>Captions &amp; hashtags</h2>
        <p className="muted">Written on this device from your selections. Instagram is capped at {IG_MAX_TAGS} hashtags; the X post is fitted to {X_LIMIT} characters.</p>
      </div>
      <SuggestBar kind="captions" hint="Tops your hashtags up to Instagram’s limit of 5 with tags that fit your subject and picks." />

      <Section title="Your accounts" sub="Saved on this device only">
        <div className="two-col">
          <label className="field"><span>Instagram handle</span><input value={settings.igHandle} onChange={(e) => setSettings({ igHandle: e.target.value })} placeholder="@yourhandle" data-testid="ig-handle" /></label>
          <label className="field"><span>X handle</span><input value={settings.xHandle} onChange={(e) => setSettings({ xHandle: e.target.value })} placeholder="@yourhandle" data-testid="x-handle" /></label>
        </div>
        <label className="toggle"><input type="checkbox" checked={state.social.disclosure} onChange={(e) => update((d) => { d.social.disclosure = e.target.checked; })} data-testid="disclosure" /><span>AI-art disclosure line (recommended)</span></label>
        <label className="toggle"><input type="checkbox" checked={state.social.credit} onChange={(e) => update((d) => { d.social.credit = e.target.checked; })} data-testid="credit" /><span>Add “follow” handle line</span></label>
      </Section>

      <Section title={`Hashtags · ${sel.length}/${IG_MAX_TAGS}`} sub="Tap to choose. A sixth tag is refused.">
        <div className="chips" data-testid="hashtag-candidates">
          {cands.map((t) => {
            const on = sel.some((s) => s.toLowerCase() === t.toLowerCase());
            return <Chip key={t} active={on} onClick={() => { if (!on && sel.length >= IG_MAX_TAGS) { toast(`Instagram limit: ${IG_MAX_TAGS} hashtags`); return; } update((d) => { toggleHashtag(d, t); }); }} testid="hashtag">{t}</Chip>;
          })}
        </div>
        <input value={state.social.customTags} onChange={(e) => update((d) => { d.social.customTags = e.target.value; })} placeholder="Your own tags, e.g. #artxon #folkart" data-testid="custom-tags" />
        {state.social.hashtags.length + customCount > IG_MAX_TAGS && <p className="muted small" data-testid="tag-overflow">Only the first {IG_MAX_TAGS} tags are used.</p>}
      </Section>

      <Section title="Instagram caption" right={<CopyShare text={ig} label="Instagram caption" testid="ig" />}>
        <textarea value={state.social.igNote} onChange={(e) => update((d) => { d.social.igNote = e.target.value; })} rows={2} placeholder="Add a line in your own voice (optional)" data-testid="ig-note" />
        <pre className="caption-out" data-testid="ig-caption">{ig}</pre>
      </Section>

      <Section title="X post" right={<span className={`counter${xLen > X_LIMIT ? ' over' : ''}`} data-testid="x-counter">{xLen}/{X_LIMIT}</span>}>
        <textarea value={state.social.xNote} onChange={(e) => update((d) => { d.social.xNote = e.target.value; })} rows={2} placeholder="Add a line for X (optional)" data-testid="x-note" />
        <pre className="caption-out" data-testid="x-post">{x}</pre>
        <CopyShare text={x} label="X post" testid="x" />
      </Section>
    </div>
  );
}
