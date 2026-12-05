import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { StudioState } from './types';
import { defaultState, loadState, saveState } from './lib/state';
import { buildPrompt } from './lib/prompt';

interface Ctx {
  state: StudioState;
  /** Immutable update: the recipe receives a deep copy it may mutate. */
  update: (recipe: (draft: StudioState) => void) => void;
  replace: (next: StudioState) => void;
  reset: () => void;
  prompt: string;
  toast: (msg: string) => void;
  toastMsg: string;
}

const StudioContext = createContext<Ctx | null>(null);

export function StudioProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<StudioState>(() => loadState());
  const [toastMsg, setToastMsg] = useState('');
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => {
    saveState(state);
  }, [state]);

  const update = useCallback((recipe: (d: StudioState) => void) => {
    setState((prev) => {
      const draft = structuredClone(prev);
      recipe(draft);
      return draft;
    });
  }, []);

  const replace = useCallback((next: StudioState) => setState(next), []);
  const reset = useCallback(() => setState({ ...defaultState(), ui: { tab: 'subject' } }), []);

  const toast = useCallback((msg: string) => {
    setToastMsg(msg);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setToastMsg(''), 2200);
  }, []);

  const prompt = useMemo(() => buildPrompt(state), [state]);

  const value = useMemo(() => ({ state, update, replace, reset, prompt, toast, toastMsg }), [state, update, replace, reset, prompt, toast, toastMsg]);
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
