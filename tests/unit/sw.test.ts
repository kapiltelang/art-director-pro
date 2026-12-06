import { describe, it, expect, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { shouldRegisterSW, watchForUpdates, type SWLike } from '../../src/lib/swUpdate';

function fakeWorker(state = 'installing') {
  const ls: (() => void)[] = [];
  const w = { state, postMessage: vi.fn(), addEventListener: (_: string, cb: () => void) => ls.push(cb), fire(s: string) { w.state = s; ls.forEach((f) => f()); } };
  return w as SWLike & { fire: (s: string) => void; postMessage: ReturnType<typeof vi.fn> };
}
function fakeEnv(controller: unknown, waiting: SWLike | null = null) {
  const reg = { waiting, installing: null as SWLike | null, ls: [] as (() => void)[], addEventListener(_: string, cb: () => void) { this.ls.push(cb); } };
  const cont = { controller, ls: [] as (() => void)[], addEventListener(_: string, cb: () => void) { this.ls.push(cb); } };
  return { reg, cont };
}

describe('service worker registration rules', () => {
  it('registers on https hosting, never in the single-file build or file://', () => {
    expect(shouldRegisterSW({ protocol: 'https:', hostname: 'kapiltelang.github.io', search: '' }, false, true)).toBe(true);
    expect(shouldRegisterSW({ protocol: 'https:', hostname: 'kapiltelang.github.io', search: '' }, true, true)).toBe(false);
    expect(shouldRegisterSW({ protocol: 'file:', hostname: '', search: '' }, false, true)).toBe(false);
    expect(shouldRegisterSW({ protocol: 'https:', hostname: 'x.io', search: '' }, false, false)).toBe(false);
    expect(shouldRegisterSW({ protocol: 'http:', hostname: '127.0.0.1', search: '' }, false, true)).toBe(false);
    expect(shouldRegisterSW({ protocol: 'http:', hostname: '127.0.0.1', search: '?sw=1' }, false, true)).toBe(true);
  });
});

describe('one-tap update banner (fixes the two-reload problem)', () => {
  it('offers an update when a new worker finishes installing, posts SKIP_WAITING on tap, reloads once on controllerchange', () => {
    const { reg, cont } = fakeEnv({});
    const onUpdate = vi.fn();
    const reload = vi.fn();
    watchForUpdates(reg, cont, onUpdate, reload);
    const w = fakeWorker();
    reg.installing = w;
    reg.ls.forEach((f) => f());
    expect(onUpdate).not.toHaveBeenCalled();
    w.fire('installed');
    expect(onUpdate).toHaveBeenCalledTimes(1);
    onUpdate.mock.calls[0][0]();
    expect(w.postMessage).toHaveBeenCalledWith({ type: 'SKIP_WAITING' });
    cont.ls.forEach((f) => f());
    cont.ls.forEach((f) => f());
    expect(reload).toHaveBeenCalledTimes(1);
  });
  it('offers an already-waiting worker immediately', () => {
    const w = fakeWorker('installed');
    const { reg, cont } = fakeEnv({}, w);
    const onUpdate = vi.fn();
    watchForUpdates(reg, cont, onUpdate, vi.fn());
    expect(onUpdate).toHaveBeenCalledTimes(1);
  });
  it('first install (no controller) is not treated as an update', () => {
    const { reg, cont } = fakeEnv(null);
    const onUpdate = vi.fn();
    watchForUpdates(reg, cont, onUpdate, vi.fn());
    const w = fakeWorker(); reg.installing = w; reg.ls.forEach((f) => f()); w.fire('installed');
    expect(onUpdate).not.toHaveBeenCalled();
  });
  it('sw.js: v9 cache name, waits for the tap, listens for SKIP_WAITING', () => {
    const sw = readFileSync('public/sw.js', 'utf8');
    expect(sw).toMatch(/VERSION = '9\.5\.0'/);
    expect(sw).toMatch(/adp-v\$\{VERSION\}|adp-v9\.4\.0/);
    expect(sw).toContain('SKIP_WAITING');
    expect(readFileSync('package.json', 'utf8')).toContain('"version": "9.5.0"');
  });
});
