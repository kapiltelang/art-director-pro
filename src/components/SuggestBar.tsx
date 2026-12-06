import { useStudio } from '../store';
import { runSuggest, runSuggestAll, runAutoPrompt, KIND_NOUN, type SuggestKind } from '../lib/autoSuggest';
import { surpriseSubject } from '../lib/inspire';
import { addHistory } from '../lib/library';
import type { StudioState } from '../types';

/** One place for every Suggest action: each takes an Undo snapshot first and explains what it picked. */
export function useSuggestActions() {
  const { state, replace, toast, setLib } = useStudio();
  const undoable = (msg: string, before: StudioState) => toast(msg, { label: 'Undo', run: () => replace(before) });

  const suggest = (kind: SuggestKind, reroll = false) => {
    const before = structuredClone(state);
    const out = runSuggest(state, kind, { reroll });
    if (!out.changed) return toast(out.summary);
    replace(out.next);
    undoable(out.summary, before);
  };

  const suggestAll = (reroll = false) => {
    const before = structuredClone(state);
    const out = runSuggestAll(state, { reroll });
    if (!out.changed) return toast(out.summary);
    replace(out.next);
    undoable(out.summary, before);
  };

  /** ⚡ One tap: Suggest all with Art Direction auto-approved, build the prompt, save to History, open Final Prompt. Returns false when a subject is needed. */
  const autoPrompt = (base: StudioState = state): boolean => {
    const before = structuredClone(state);
    const out = runAutoPrompt(base);
    if (out.needsSubject) return false;
    replace(out.next);
    setLib((l) => addHistory(l, out.next, out.prompt));
    undoable(out.summary, before);
    return true;
  };

  const surprise = () => {
    const sub = surpriseSubject(String(Date.now()));
    const base = structuredClone(state);
    base.subject = { ...base.subject, main: sub.main, setting: sub.setting };
    autoPrompt(base);
  };

  return { suggest, suggestAll, autoPrompt, surprise };
}

/** ✨ Suggest + ↻ Try another for one tab. */
export function SuggestBar({ kind, testid, hint }: { kind: SuggestKind; testid?: string; hint?: string }) {
  const { state } = useStudio();
  const { suggest } = useSuggestActions();
  const id = testid || `suggest-${kind}`;
  const started = !!state.ui.auto?.[kind];
  return (
    <div className="suggest-bar" data-testid={`${id}-bar`}>
      <button type="button" className="btn gold" onClick={() => suggest(kind)} data-testid={id}>✨ Suggest</button>
      <button type="button" className="btn ghost" onClick={() => suggest(kind, true)} disabled={!started} data-testid={`${id}-again`} title="Replace the suggested picks with the next best alternative">↻ Try another</button>
      <span className="muted small">{hint || `Picks the best-fitting ${KIND_NOUN[kind]} for your subject. Your own picks are never replaced.`}</span>
    </div>
  );
}

/** ✨ Suggest all + ↻ Try another for the whole studio. */
export function SuggestAllBar({ testid = 'suggest-all' }: { testid?: string }) {
  const { state } = useStudio();
  const { suggestAll } = useSuggestActions();
  const started = !!state.ui.auto?.all;
  return (
    <div className="suggest-bar" data-testid={`${testid}-bar`}>
      <button type="button" className="btn gold" onClick={() => suggestAll()} data-testid={testid}>✨ Suggest all</button>
      <button type="button" className="btn ghost" onClick={() => suggestAll(true)} disabled={!started} data-testid={`${testid}-again`}>↻ Try another</button>
      <span className="muted small">Fills every empty tab from your subject. Art Direction waits for your approval.</span>
    </div>
  );
}

/** ⚡ Auto prompt: the big one-tap button that sits beside the subject box. */
export function AutoPromptButton({ onNeedSubject, onDone }: { onNeedSubject: () => void; onDone: () => void }) {
  const { autoPrompt } = useSuggestActions();
  const { toast } = useStudio();
  return (
    <button
      type="button"
      className="btn gold auto-btn"
      onClick={() => { if (autoPrompt()) onDone(); else { onNeedSubject(); toast('Add a subject first, or tap Surprise me'); } }}
      data-testid="auto-prompt"
      aria-label="Auto prompt: build a full prompt from the subject"
    >
      <span aria-hidden>⚡</span>
      <b>Auto prompt</b>
    </button>
  );
}

/** Gentle hint shown when ⚡ is tapped with no subject: type one, or let the app pick an inspiring one. */
export function SurpriseHint({ onDone }: { onDone: () => void }) {
  const { surprise } = useSuggestActions();
  return (
    <p className="notice small auto-hint" data-testid="auto-hint">
      Type a subject first, then tap ⚡ again, or let the app pick one:{' '}
      <button type="button" className="btn small" onClick={() => { onDone(); surprise(); }} data-testid="auto-surprise">🎲 Surprise me</button>
    </p>
  );
}
