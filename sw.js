// ArtX moved to https://artxlabs.github.io/ . This worker replaces the old app's worker at the same path:
// it clears every old cache, unregisters itself and sends open tabs to the redirect page (which forwards to the new address).
const NEW = 'https://artxlabs.github.io/';
self.addEventListener('install', () => { self.skipWaiting(); });
self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    try { const keys = await caches.keys(); await Promise.all(keys.map((k) => caches.delete(k))); } catch (_) {}
    let clients = [];
    try { clients = await self.clients.matchAll({ type: 'window', includeUncontrolled: true }); } catch (_) {}
    try { await self.registration.unregister(); } catch (_) {}
    for (const c of clients) {
      try { c.postMessage({ type: 'ARTX_MOVED', url: NEW }); } catch (_) {}
      // Cross-origin navigate() is not allowed, so go to our own scope root; its page redirects to the new address.
      try { await c.navigate(new URL('./', self.registration.scope).href); } catch (_) {}
    }
  })());
});
