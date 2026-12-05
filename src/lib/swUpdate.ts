// Service-worker update flow: detect a waiting worker, show a banner, and on tap tell it to
// skipWaiting, then reload once the new worker takes control. Fixes the old "reload twice" problem.

export interface SWLike {
  state: string;
  postMessage: (m: unknown) => void;
  addEventListener: (t: 'statechange', cb: () => void) => void;
}
export interface RegLike {
  waiting: SWLike | null;
  installing: SWLike | null;
  addEventListener: (t: 'updatefound', cb: () => void) => void;
  update?: () => Promise<unknown>;
}
export interface ContainerLike {
  controller: unknown;
  addEventListener: (t: 'controllerchange', cb: () => void) => void;
}

export function shouldRegisterSW(loc: { protocol: string; hostname: string; search: string }, single: boolean, hasSW: boolean): boolean {
  if (single || !hasSW || !/^https?:$/.test(loc.protocol)) return false;
  const local = /^(localhost|127\.0\.0\.1)$/.test(loc.hostname);
  return !local || /[?&]sw=1\b/.test(loc.search);
}

/** Wire update detection. `onUpdate` receives a function that applies the update when the user taps. */
export function watchForUpdates(reg: RegLike, container: ContainerLike, onUpdate: (apply: () => void) => void, reload: () => void) {
  let refreshing = false;
  container.addEventListener('controllerchange', () => {
    if (refreshing) return;
    refreshing = true;
    reload();
  });
  const offer = (w: SWLike) => onUpdate(() => w.postMessage({ type: 'SKIP_WAITING' }));
  // Only offer an update when a controller exists (first install is not an "update").
  if (reg.waiting && container.controller) offer(reg.waiting);
  reg.addEventListener('updatefound', () => {
    const w = reg.installing;
    if (!w) return;
    w.addEventListener('statechange', () => {
      if (w.state === 'installed' && container.controller) offer(w);
    });
  });
}
