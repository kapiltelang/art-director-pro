import { useState } from 'react';
import { useStudio, toggleIn } from '../store';
import { Section, Chip, SuggestionList, RegionFilter, Thumb, SearchBox, RemovableChip } from '../components/ui';
import { OnlineResults, OnlineEntryCard } from '../components/OnlineResults';
import { toEntry } from '../lib/onlineSearch';
import { uid } from '../lib/state';
import { QUICK_PRESETS, FESTIVAL_PRESETS, applyPreset, type Preset } from '../data/presets';
import { MOTIFS } from '../data/motifs';
import { REGION_INDEX } from '../data/regions';
import { inspire } from '../lib/inspire';
import { mapDescribe } from '../lib/describe';
import { addHistory } from '../lib/library';
import { buildPrompt } from '../lib/prompt';
import { AutoPromptButton, SurpriseHint, SuggestAllBar } from '../components/SuggestBar';

const STARTERS = [
  'A lone astronaut walking through a field of giant sunflowers',
  'A lighthouse on a cliff during a violent storm',
  'A koi dragon rising from a misty lotus pond',
  'An old bookshop on a rainy street at night',
  'A snow leopard on a high mountain ridge',
  'A neuron forest glowing like a bioluminescent jungle',
];

export function SubjectTab() {
  const { state, update, toast, setLib, t } = useStudio();
  const s = state.subject;
  const [motifRegion, setMotifRegion] = useState('all');
  const [describe, setDescribe] = useState('');
  const [needSubject, setNeedSubject] = useState(false);
  const set = (k: keyof typeof s, v: string) => update((d) => { d.subject[k] = v; });

  const usePreset = (p: Preset) => {
    // Non-destructive: the current studio goes to History before the preset loads.
    setLib((l) => addHistory(l, state, buildPrompt(state)));
    update((d) => applyPreset(d, p));
    toast(`${p.label} loaded · previous work saved in Library → History`);
  };
  const onInspire = () => {
    setLib((l) => addHistory(l, state, buildPrompt(state)));
    update((d) => inspire(d));
    toast('Fresh idea loaded · previous work saved in History');
  };
  const onDescribe = () => {
    const r = mapDescribe(describe);
    if (!r.suggestions.length) return toast('Nothing recognisable found: paste the four /describe prompts');
    update((d) => { d.suggestions = [...d.suggestions.filter((x) => x.source !== 'describe' || x.status !== 'pending'), ...r.suggestions]; });
    toast(`${r.suggestions.length} suggestions from /describe are waiting for approval`);
  };
  const pendingDescribe = state.suggestions.filter((x) => x.source === 'describe' && x.status === 'pending');
  const [mq, setMq] = useState('');
  const motifs = MOTIFS.filter((m) => (motifRegion === 'all' || m.region === motifRegion) && (!mq.trim() || mq.toLowerCase().split(/\s+/).every((w) => `${m.label} ${m.phrase}`.toLowerCase().includes(w))));

  return (
    <div className="tab-body">
      <div className="hero">
        <p className="eyebrow">Step 1 · The brief</p>
        <h2>What are we creating?</h2>
        <p className="muted">Describe the subject in plain words, or start from a preset. Everything you pick in the other tabs is woven around it into one clean prompt.</p>
      </div>
      <div className="btn-row">
        <button type="button" className="btn gold" onClick={onInspire} data-testid="inspire-btn">🎲 {t('inspire')}</button>
      </div>
      <Section title="Main subject" sub="Who or what is the image about? Tap ⚡ Auto prompt to build a whole prompt from it in one tap.">
        <div className="subject-row">
          <textarea data-testid="subject-main" rows={3} value={s.main} placeholder="e.g. A flamenco dancer mid-spin, skirt flaring" onChange={(e) => { set('main', e.target.value); if (e.target.value.trim()) setNeedSubject(false); }} />
          <AutoPromptButton onNeedSubject={() => setNeedSubject(true)} onDone={() => setNeedSubject(false)} />
        </div>
        {needSubject && !s.main.trim() && <SurpriseHint onDone={() => setNeedSubject(false)} />}
        <SuggestAllBar />
      </Section>
      {!state.subject.main.trim() && !state.subject.details.trim() && (
        <div className="quickstart" data-testid="quickstart">
          <span className="muted small">Quick start</span>
          <div className="chips">
            {QUICK_PRESETS.slice(0, 5).map((p) => <Chip key={p.id} onClick={() => usePreset(p)} testid={`quickstart-${p.id}`}>{p.emoji} {p.label}</Chip>)}
          </div>
        </div>
      )}
      <Section title="Key details" sub="Wardrobe, expression, action, props">
        <textarea data-testid="subject-details" rows={2} value={s.details} placeholder="e.g. eyes closed, holding a brass lantern" onChange={(e) => set('details', e.target.value)} />
      </Section>
      <Section title="Setting" sub="Where and when it happens">
        <input data-testid="subject-setting" value={s.setting} placeholder="e.g. a quiet harbour at dawn" onChange={(e) => set('setting', e.target.value)} />
      </Section>

      <Section title={t('presets')} sub="One tap sets up a whole look. Your current work is saved to History first." id="presets">
        <div className="preset-grid">
          {QUICK_PRESETS.map((p) => (
            <button key={p.id} type="button" className={`preset${p.img ? ' with-img' : ''}`} onClick={() => usePreset(p)} data-testid={`preset-${p.id}`}>
              {p.img ? <Thumb svg={`<span class="thumb-emoji">${p.emoji}</span>`} img={p.img} /> : <span className="preset-emoji" aria-hidden>{p.emoji}</span>}
              <strong>{p.label}</strong>
              <span className="muted small">{p.blurb}</span>
            </button>
          ))}
        </div>
      </Section>

      <Section title={t('festivals')} sub="Celebrations from many cultures, listed alphabetically" id="festivals">
        <div className="preset-grid">
          {FESTIVAL_PRESETS.map((p) => (
            <button key={p.id} type="button" className={`preset${p.img ? ' with-img' : ''}`} onClick={() => usePreset(p)} data-testid={`festival-${p.id}`}>
              {p.img ? <Thumb svg={`<span class="thumb-emoji">${p.emoji}</span>`} img={p.img} /> : <span className="preset-emoji" aria-hidden>{p.emoji}</span>}
              <strong>{p.label}</strong>
              <span className="muted small">{p.blurb}{p.region && REGION_INDEX[p.region] && p.region !== 'contemporary' ? ` · ${REGION_INDEX[p.region].label}` : ''}</span>
            </button>
          ))}
        </div>
      </Section>

      <Section title="Motifs & patterns" sub="Original motifs inspired by traditions worldwide. ❖ marks community-held traditions: described respectfully, never copied literally." id="motifs">
        <SearchBox value={mq} onChange={setMq} placeholder="Search motifs, or any subject idea online" testid="motif-search" />
        <RegionFilter value={motifRegion} onChange={setMotifRegion} available={Array.from(new Set(MOTIFS.map((m) => m.region)))} testid="motif-region" />
        <div className="chips">
          {motifs.map((m) => (
            <Chip key={m.id} active={state.motifs.includes(m.id)} onClick={() => update((d) => { d.motifs = toggleIn(d.motifs, m.id); })} testid={`motif-${m.id.replace('motif.', '')}`} title={m.care}>{m.care ? '❖ ' : ''}{m.label}</Chip>
          ))}
        </div>
        {!motifs.length && <p className="muted">No built-in motifs match.</p>}
        <OnlineResults
          q={mq}
          kind="subject"
          testid="online-motifs"
          isPicked={(r) => state.customMotifs.some((c) => c.ref === r.id)}
          onPick={(r) => {
            if (state.customMotifs.some((c) => c.ref === r.id)) return toast(`${r.title} is already added`);
            update((d) => { d.customMotifs.push(toEntry(r, 'subject', uid('o'))); });
            toast(`Added ${r.title}`);
          }}
        />
        {state.customMotifs.length > 0 && (
          <div className="gallery dense online-entries" data-testid="customMotifs-online">
            {state.customMotifs.map((c) => c.src
              ? <OnlineEntryCard key={c.id} entry={c} testid="customMotifs-online-card" onRemove={() => update((d) => { d.customMotifs = d.customMotifs.filter((x) => x.id !== c.id); })} />
              : <RemovableChip key={c.id} onRemove={() => update((d) => { d.customMotifs = d.customMotifs.filter((x) => x.id !== c.id); })}>{c.text}</RemovableChip>)}
          </div>
        )}
      </Section>

      <Section title="Paste Midjourney /describe" sub="Paste the four prompts from /describe. They are mapped onto the tabs as pending suggestions." id="describe">
        <textarea rows={4} value={describe} onChange={(e) => setDescribe(e.target.value)} placeholder="1️⃣ a woman in a red sari standing in a field of sunflowers, in the style of impressionism, golden hour --ar 2:3" data-testid="describe-input" />
        <button type="button" className="btn" onClick={onDescribe} disabled={!describe.trim()} data-testid="describe-map">Map to tabs</button>
        <SuggestionList items={pendingDescribe} testid="describe-pending" />
      </Section>

      <Section title="Need a spark?" sub="Tap a starter to use it as your subject">
        <div className="chips">
          {STARTERS.map((x) => (
            <Chip key={x} active={s.main === x} onClick={() => set('main', x)} testid="starter">{x}</Chip>
          ))}
        </div>
      </Section>
    </div>
  );
}
