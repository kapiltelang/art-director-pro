// Offline accuracy/speed check for the zero-shot label set on sample images (Node, same model as the browser).
import { AutoProcessor, CLIPVisionModelWithProjection, RawImage, env } from '@huggingface/transformers';
import { VISION_LABELS, VISION_MODEL, VISION_DTYPE } from '../src/vision/labels';
import { EMBED_B64, EMBED_DIM, EMBED_KEYS, EMBED_SCALES } from '../src/vision/embeds.gen';
import { decodeBank, scoreImage } from '../src/vision/score';
env.cacheDir = process.env.HF_CACHE || '/workspace/.hf-cache-adp';
const dir = process.env.IMG_DIR || '/workspace/adp-v2-research/img';
const files = (process.env.IMAGES || 'wave,mondrian,lilies,mughal,rembrandt,cat,tiger,city').split(',');
const bank = decodeBank(EMBED_B64, EMBED_KEYS, EMBED_SCALES, EMBED_DIM);
const proc = await AutoProcessor.from_pretrained(VISION_MODEL);
const model = await CLIPVisionModelWithProjection.from_pretrained(VISION_MODEL, { dtype: VISION_DTYPE as 'q4' });
for (const f of files) {
  const img = await RawImage.read(`${dir}/${f}.jpg`);
  const t0 = Date.now();
  const { image_embeds } = await model(await proc(img));
  const r = scoreImage(image_embeds.data as Float32Array, bank, VISION_LABELS);
  const top = (c: keyof typeof r, n = 3) => r[c].slice(0, n).map((x) => `${x.label} ${(x.score * 100).toFixed(0)}%`).join(', ');
  console.log(`\n${f} (${Date.now() - t0} ms)\n  kind: ${top('kind', 2)}\n  style: ${top('style')}\n  medium: ${top('medium')}\n  subject: ${top('subject')}\n  lighting: ${top('lighting', 2)}\n  mood: ${top('mood', 2)}`);
}
