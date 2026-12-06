import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { StudioState } from './types';
import { defaultState, freshSession, loadState, saveState } from './lib/state';
import { buildPrompt } from './lib/prompt';
import { addHistory, loadLibrary, saveLibrary, type Library } from './lib/library';
import { loadSettings, saveSettings, type Settings } from './lib/settings';
import { translate } from './i18n';

interface Ctx {
  state: StudioState;
  /** Immutable update: the recipe receives a deep copy it may mutate. */
  update: (recipe: (draft: StudioState) => void) => void;
  replace: (next: StudioState) => void;
  /** Clears the current studio only; the current work is saved to History first. Library is untouched. */
  reset: () => void;
  prompt: string;
  /** Show a short message; an optional action button (e.g. Undo) keeps it up a little longer. */
  toast: (msg: string, action?: ToastAction) => void;
  toastMsg: string;
  toastAction: ToastAction | null;
  /** Save the current prompt to History, then clear the studio (keeps engine, aspect and Midjourney/video settings). Returns an undo snapshot. */
  newSession: () => StudioState;
  lib: Library;
  setLib: (fn: (l: Library) => Library) => void;
  /** Save the current prompt to History now (copy, share, export). */
  remember: () => void;
  settings: Settings;
  setSettings: (patch: Partial<Settings>) => void;
  t: (key: string) => string;
}

export interface ToastAction { label: string; run: () => void }

const StudioContext = createContext<Ctx | null>(null);
export const HISTORY_DEBOUNCE_MS = 4000;

export function StudioProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<StudioState>(() => loadState());
  const [lib, setLibState] = useState<Library>(() => loadLibrary());
  const [settings, setSettingsState] = useState<Settings>(() => loadSettings());
  const [toastMsg, setToastMsg] = useState('');
  const [toastAction, setToastAction] = useState<ToastAction | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const stateRef = useRef(state);
  stateRef.current = state;

  useEffect(() => { saveState(state); }, [state]);
  useEffect(() => { saveLibrary(lib); }, [lib]);
  useEffect(() => {
    saveSettings(settings);
    const root = document.documentElement;
    root.classList.toggle('large-text', settings.largeText);
    root.classList.toggle('high-contrast', settings.highContrast);
    root.lang = settings.lang === 'en' ? 'en' : settings.lang;
  }, [settings]);

  const update = useCallback((recipe: (d: StudioState) => void) => {
    setState((prev) => {
      const draft = structuredClone(prev);
      recipe(draft);
      return draft;
    });
  }, []);

  const setLib = useCallback((fn: (l: Library) => Library) => setLibState((l) => fn(l)), []);
  const remember = useCallback(() => {
    const s = stateRef.current;
    setLibState((l) => addHistory(l, s, buildPrompt(s)));
  }, []);

  const replace = useCallback((next: StudioState) => setState(next), []);
  const reset = useCallback(() => {
    const s = stateRef.current;
    setLibState((l) => addHistory(l, s, buildPrompt(s)));
    setState({ ...defaultState(), prompt: { ...defaultState().prompt, engine: s.prompt.engine }, ui: { tab: 'subject' } });
  }, []);

  const toast = useCallback((msg: string, action?: ToastAction) => {
    setToastMsg(msg);
    setToastAction(action || null);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => { setToastMsg(''); setToastAction(null); }, action ? 7000 : 2400);
  }, []);

  const newSession = useCallback(() => {
    const s = stateRef.current;
    setLibState((l) => addHistory(l, s, buildPrompt(s)));
    setState(freshSession(s));
    return structuredClone(s);
  }, []);

  const prompt = useMemo(() => buildPrompt(state), [state]);

  // Auto-save prompts to History a few seconds after they stop changing.
  useEffect(() => {
    if (!prompt) return;
    const id = window.setTimeout(() => setLibState((l) => addHistory(l, stateRef.current, prompt)), HISTORY_DEBOUNCE_MS);
    return () => window.clearTimeout(id);
  }, [prompt]);

  const setSettings = useCallback((patch: Partial<Settings>) => setSettingsState((s) => ({ ...s, ...patch })), []);
  const t = useCallback((key: string) => translate(settings.lang, key), [settings.lang]);

  const value = useMemo(
    () => ({ state, update, replace, reset, newSession, prompt, toast, toastMsg, toastAction, lib, setLib, remember, settings, setSettings, t }),
    [state, update, replace, reset, newSession, prompt, toast, toastMsg, toastAction, lib, setLib, remember, settings, setSettings, t],
  );
  return <StudioContext.Provider value={value}>{children}</StudioContext.Provider>;
}

export function useStudio(): Ctx {
  const ctx = useContext(StudioContext);
  if (!ctx) throw new Error('useStudio outside provider');
  return ctx;
}

/** Toggle an id in a list with optional single-select behaviour. */
export function toggleIn(list: string[], id: string, single = false): string[] {
  if (list.includes(id)) return list.filter((x) => x !== id);
  return single ? [id] : [...list, id];
}
