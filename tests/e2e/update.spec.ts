import { test, expect } from '@playwright/test';
import { cpSync, mkdtempSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { createServer, type Server } from 'node:http';
import { join, extname } from 'node:path';
import { tmpdir } from 'node:os';

// Serves a copy of dist/, registers the service worker (?sw=1), ships a "new version" of sw.js
// and checks the one-tap update banner: SKIP_WAITING → controllerchange → single reload.
const TYPES: Record<string, string> = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.png': 'image/png', '.wasm': 'application/wasm' };

test('update banner applies a new version with one tap', async ({ page }) => {
  test.skip(!existsSync('dist/sw.js'), 'run npm run build first');
  const dir = mkdtempSync(join(tmpdir(), 'adp-sw-'));
  cpSync('dist', dir, { recursive: true });
  const server: Server = createServer((req, res) => {
    const path = decodeURIComponent((req.url || '/').split('?')[0]);
    const file = join(dir, path.endsWith('/') ? `${path}index.html` : path);
    if (!existsSync(file)) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': TYPES[extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    res.end(readFileSync(file));
  });
  await new Promise<void>((r) => server.listen(4180, '127.0.0.1', () => r()));
  try {
    await page.goto('http://127.0.0.1:4180/?sw=1');
    await page.waitForFunction(() => navigator.serviceWorker?.controller != null, null, { timeout: 20_000 });
    const before = await page.evaluate(() => caches.keys());
    expect(before).toContain('adp-v9.0.0');
    await expect(page.getByTestId('update-banner')).toHaveCount(0); // first install is not an update

    const sw = readFileSync(join(dir, 'sw.js'), 'utf8').replace("VERSION = '9.0.0'", "VERSION = '9.0.1-test'");
    writeFileSync(join(dir, 'sw.js'), sw);
    let reloads = 0;
    page.on('framenavigated', (f) => { if (f === page.mainFrame()) reloads++; });
    await page.evaluate(() => navigator.serviceWorker.getRegistration().then((r) => r?.update()));
    await expect(page.getByTestId('update-banner')).toBeVisible({ timeout: 20_000 });
    await page.getByTestId('update-now').click();
    await page.waitForFunction(() => caches.keys().then((k) => k.includes('adp-v9.0.1-test')), null, { timeout: 20_000 });
    await page.waitForLoadState('load');
    await expect(page.getByTestId('panel-subject')).toBeVisible();
    await page.waitForTimeout(1500);
    expect(reloads).toBe(1); // exactly one automatic reload
    await expect(page.getByTestId('update-banner')).toHaveCount(0);
    await expect.poll(() => page.evaluate(() => caches.keys())).not.toContain('adp-v9.0.0');
  } finally {
    server.close();
  }
});
