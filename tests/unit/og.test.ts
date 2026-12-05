import { describe, it, expect } from 'vitest';
import { existsSync, readFileSync, statSync } from 'node:fs';

const SITE = 'https://kapiltelang.github.io/art-director-pro';
const IMG = `${SITE}/og-image.jpg`;
const DESC = 'ArtX · Art Director Pro is a free, mobile-first AI art prompt studio. Build prompts for Midjourney, ChatGPT Image, Grok Imagine, Flux and more.';

/** Read width/height from a baseline JPEG SOF marker. */
function jpegSize(buf: Buffer): { width: number; height: number } {
  let i = 2;
  while (i + 8 < buf.length && buf[i] === 0xff) {
    const marker = buf[i + 1];
    const len = (buf[i + 2] << 8) + buf[i + 3];
    if (marker >= 0xc0 && marker <= 0xc3) {
      return { height: (buf[i + 5] << 8) + buf[i + 6], width: (buf[i + 7] << 8) + buf[i + 8] };
    }
    i += 2 + len;
  }
  throw new Error('no JPEG frame header');
}

function meta(html: string, key: string): string | undefined {
  const re = new RegExp(`<(?:meta|link)\\s[^>]*(?:property|name|rel)="${key}"[^>]*>`, 'i');
  const tag = html.match(re)?.[0];
  return tag?.match(/\s(?:content|href)="([^"]*)"/i)?.[1];
}

const TAGS: Record<string, string> = {
  description: DESC,
  'og:title': 'ArtX · Art Director Pro',
  'og:description': DESC,
  'og:image': IMG,
  'og:image:type': 'image/jpeg',
  'og:image:width': '1200',
  'og:image:height': '630',
  'og:image:alt': 'ArtX · Art Director Pro · Free AI art prompt studio',
  'og:url': `${SITE}/`,
  'og:type': 'website',
  'og:site_name': 'ArtX',
  'twitter:card': 'summary_large_image',
  'twitter:title': 'ArtX · Art Director Pro',
  'twitter:description': DESC,
  'twitter:image': IMG,
  'twitter:image:alt': 'ArtX · Art Director Pro · Free AI art prompt studio',
  canonical: `${SITE}/`,
};

function assertTags(html: string, label: string) {
  for (const [k, v] of Object.entries(TAGS)) {
    expect(meta(html, k), `${label} ${k}`).toBe(v);
  }
  expect(html, `${label} must use absolute image URLs`).toMatch(/https:\/\/kapiltelang\.github\.io\/art-director-pro\/og-image\.jpg/);
  expect(html).not.toMatch(/property="og:image" content="\.\//);
}

describe('open graph / Twitter card preview', () => {
  it('ships a 1200×630 JPEG under 1 MB', () => {
    const file = 'public/og-image.jpg';
    expect(existsSync(file)).toBe(true);
    const { size } = statSync(file);
    expect(size).toBeGreaterThan(20_000);
    expect(size).toBeLessThan(1024 * 1024);
    expect(jpegSize(readFileSync(file))).toEqual({ width: 1200, height: 630 });
  });

  it('puts absolute Open Graph and Twitter tags in the static HTML (not injected by JS)', () => {
    const src = readFileSync('index.html', 'utf8');
    assertTags(src, 'index.html');
    // The app JS must not be the source of these tags.
    expect(readFileSync('src/main.tsx', 'utf8') + readFileSync('src/App.tsx', 'utf8')).not.toMatch(/og:image|twitter:card/);
  });

  it('the production build (when present) keeps the tags and copies the image', () => {
    if (!existsSync('dist/index.html')) return;
    assertTags(readFileSync('dist/index.html', 'utf8'), 'dist/index.html');
    expect(existsSync('dist/og-image.jpg')).toBe(true);
    expect(jpegSize(readFileSync('dist/og-image.jpg'))).toEqual({ width: 1200, height: 630 });
    if (existsSync('dist-single/index.html')) {
      const html = readFileSync('dist-single/index.html', 'utf8');
      expect(meta(html, 'og:image')).toBe(IMG);
      expect(meta(html, 'twitter:card')).toBe('summary_large_image');
      expect(meta(html, 'og:site_name')).toBe('ArtX');
    }
  });

  it('the service worker leaves og-image network-only and does not precache it', () => {
    const sw = readFileSync('public/sw.js', 'utf8');
    expect(sw).toMatch(/const PREVIEW = /);
    expect(sw).toMatch(/if \(PREVIEW\.test\(url\.pathname\)\) return;/);
    expect(sw).toMatch(/VERSION = '9\.4\.1'/);
    expect(sw).not.toMatch(/SHELL = \[[^\]]*og-image/);
  });
});
