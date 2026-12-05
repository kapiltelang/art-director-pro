// Convert the AI sample images (made once with the free built-in image tool) into 256px WebP thumbnails.
// Usage: node scripts/make-thumbs.mjs <style|artist|material|preset|ad|all>
// Originals live outside the repo in $THUMB_SRC (default /workspace/adp-thumb-src/<rawId>.jpg).
import sharp from 'sharp';
import { mkdirSync, existsSync, statSync, readdirSync } from 'node:fs';
const SRC = process.env.THUMB_SRC || '/workspace/adp-thumb-src';
const want = process.argv[2] || 'all';
const route = (raw) => {
  const [p, ...rest] = raw.split('.');
  if (p === 'style') return ['style', raw];
  if (p === 'artist') return ['artist', raw];
  if (p === 'mat') return ['material', raw];
  if (p === 'preset') return ['preset', rest.join('.')];
  if (p === 'ad') return ['ad', rest.join('.')];
  return null;
};
let n = 0, bytes = 0;
for (const f of readdirSync(SRC).filter((x) => x.endsWith('.jpg')).sort()) {
  const r = route(f.slice(0, -4));
  if (!r || (want !== 'all' && r[0] !== want)) continue;
  const [kind, id] = r;
  mkdirSync(`public/thumbs/${kind}`, { recursive: true });
  const out = `public/thumbs/${kind}/${id}.webp`;
  await sharp(`${SRC}/${f}`).resize(256, 256, { fit: 'cover' }).webp({ quality: 62, effort: 6 }).toFile(out);
  n++; bytes += statSync(out).size;
}
console.log(`${want}: ${n} thumbnails, ${(bytes / 1024).toFixed(0)} KB total, avg ${(bytes / 1024 / Math.max(n, 1)).toFixed(1)} KB`);
