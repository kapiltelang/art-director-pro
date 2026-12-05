import { test, expect } from '@playwright/test';
import { fresh } from './util';

const SITE = 'https://kapiltelang.github.io/art-director-pro';
const IMG = `${SITE}/og-image.jpg`;

test.describe('v9.4.1: Open Graph / Twitter card', () => {
  test('static meta tags are in the document and og-image.jpg is served correctly', async ({ page, request }) => {
    await fresh(page);
    const tags = await page.evaluate(() => {
      const g = (sel: string) => document.head.querySelector(sel)?.getAttribute('content') || document.head.querySelector(sel)?.getAttribute('href') || null;
      return {
        title: document.title,
        description: g('meta[name="description"]'),
        ogTitle: g('meta[property="og:title"]'),
        ogDescription: g('meta[property="og:description"]'),
        ogImage: g('meta[property="og:image"]'),
        ogWidth: g('meta[property="og:image:width"]'),
        ogHeight: g('meta[property="og:image:height"]'),
        ogAlt: g('meta[property="og:image:alt"]'),
        ogUrl: g('meta[property="og:url"]'),
        ogType: g('meta[property="og:type"]'),
        ogSite: g('meta[property="og:site_name"]'),
        twCard: g('meta[name="twitter:card"]'),
        twTitle: g('meta[name="twitter:title"]'),
        twDescription: g('meta[name="twitter:description"]'),
        twImage: g('meta[name="twitter:image"]'),
        twAlt: g('meta[name="twitter:image:alt"]'),
        canonical: g('link[rel="canonical"]'),
      };
    });
    expect(tags.title).toBe('ArtX · Art Director Pro');
    expect(tags.ogTitle).toBe('ArtX · Art Director Pro');
    expect(tags.ogSite).toBe('ArtX');
    expect(tags.ogType).toBe('website');
    expect(tags.ogUrl).toBe(`${SITE}/`);
    expect(tags.ogImage).toBe(IMG);
    expect(tags.twImage).toBe(IMG);
    expect(tags.ogWidth).toBe('1200');
    expect(tags.ogHeight).toBe('630');
    expect(tags.ogAlt).toMatch(/ArtX/);
    expect(tags.twCard).toBe('summary_large_image');
    expect(tags.twTitle).toBe('ArtX · Art Director Pro');
    expect(tags.description).toMatch(/free, mobile-first AI art prompt studio/i);
    expect(tags.twDescription).toBe(tags.ogDescription);
    expect(tags.canonical).toBe(`${SITE}/`);
    expect(await page.locator('.brand p').first().textContent()).toMatch(/v9\.4\.1/);

    const res = await request.get('./og-image.jpg');
    expect(res.status()).toBe(200);
    expect(res.headers()['content-type']).toMatch(/image\/jpeg/);
    const body = await res.body();
    expect(body.byteLength).toBeGreaterThan(20_000);
    expect(body.byteLength).toBeLessThan(1024 * 1024);
    expect(body[0]).toBe(0xff);
    expect(body[1]).toBe(0xd8);
  });
});
