// Lazy, on-device vision. Nothing here loads until the user taps "Analyse": no API keys, no uploads.
// Model weights come once from the free Hugging Face CDN and are cached by the browser for offline use.
import { VISION_LABELS, VISION_MODEL, VISION_DTYPE, type VisionCat } from './labels';
import { decodeBank, scoreImage, type LabelBank, type Scored } from './score';

export const TRANSFORMERS_CDN = 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1/dist/transformers.min.js';
export const CAPTION_MODEL = 'onnx-community/Florence-2-base-ft';
export { VISION_DOWNLOAD_MB, CAPTION_DOWNLOAD_MB } from './sizes';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type TF = any;
let tfPromise: Promise<TF> | null = null;

async function loadTransformers(): Promise<TF> {
  if (!tfPromise) {
    tfPromise = (async () => {
      const mod = __SINGLE_FILE__ ? await import(/* @vite-ignore */ TRANSFORMERS_CDN) : await import('@huggingface/transformers');
      mod.env.allowLocalModels = false;
      mod.env.useBrowserCache = true;
      return mod;
    })();
    tfPromise.catch(() => { tfPromise = null; });
  }
  return tfPromise;
}

export type Device = 'webgpu' | 'wasm';

export async function pickDevice(): Promise<Device> {
  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const gpu = (navigator as any).gpu;
    if (gpu && (await gpu.requestAdapter())) return 'webgpu';
  } catch { /* fall through */ }
  return 'wasm';
}

export interface Progress {
  loadedMB: number;
  totalMB: number;
  file?: string;
}

function progressTracker(cb?: (p: Progress) => void) {
  const files = new Map<string, { loaded: number; total: number }>();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (e: any) => {
    if (!cb || !e || !e.file) return;
    if (e.status === 'progress' || e.status === 'done') {
      const prev = files.get(e.file) || { loaded: 0, total: 0 };
      files.set(e.file, { loaded: e.loaded ?? prev.total ?? prev.loaded, total: e.total ?? prev.total });
      let l = 0, t = 0;
      for (const v of files.values()) { l += v.loaded || 0; t += v.total || 0; }
      cb({ loadedMB: l / 1048576, totalMB: t / 1048576, file: e.file });
    }
  };
}

let bank: LabelBank | null = null;
async function getBank(): Promise<LabelBank> {
  if (!bank) {
    const m = await import('./embeds.gen');
    bank = decodeBank(m.EMBED_B64, m.EMBED_KEYS, m.EMBED_SCALES, m.EMBED_DIM);
  }
  return bank;
}

interface VisionRuntime { processor: TF; model: TF; device: Device; tf: TF }
let vision: Promise<VisionRuntime> | null = null;

export function loadVision(onProgress?: (p: Progress) => void, force?: Device): Promise<VisionRuntime> {
  if (!vision) {
    vision = (async () => {
      const tf = await loadTransformers();
      const progress_callback = progressTracker(onProgress);
      const processor = await tf.AutoProcessor.from_pretrained(VISION_MODEL, { progress_callback });
      let device: Device = force || (await pickDevice());
      let model;
      try {
        model = await tf.CLIPVisionModelWithProjection.from_pretrained(VISION_MODEL, { dtype: VISION_DTYPE, device, progress_callback });
      } catch (err) {
        if (device === 'wasm') throw err;
        device = 'wasm'; // WebGPU failed: fall back to WebAssembly
        model = await tf.CLIPVisionModelWithProjection.from_pretrained(VISION_MODEL, { dtype: VISION_DTYPE, device, progress_callback });
      }
      return { processor, model, device, tf };
    })();
    vision.catch(() => { vision = null; });
  }
  return vision;
}

export interface VisionResult {
  device: Device;
  ms: number;
  scores: Record<VisionCat, Scored[]>;
}

export async function classifyImage(blob: Blob, onProgress?: (p: Progress) => void): Promise<VisionResult> {
  const rt = await loadVision(onProgress);
  const b = await getBank();
  const t0 = performance.now();
  const image = await rt.tf.RawImage.fromBlob(blob);
  const inputs = await rt.processor(image);
  const { image_embeds } = await rt.model(inputs);
  const scores = scoreImage(image_embeds.data as Float32Array, b, VISION_LABELS);
  return { device: rt.device, ms: Math.round(performance.now() - t0), scores };
}

interface CaptionRuntime { model: TF; processor: TF; tokenizer: TF; tf: TF }
let caption: Promise<CaptionRuntime> | null = null;

export function loadCaptioner(onProgress?: (p: Progress) => void): Promise<CaptionRuntime> {
  if (!caption) {
    caption = (async () => {
      const tf = await loadTransformers();
      const progress_callback = progressTracker(onProgress);
      const model = await tf.Florence2ForConditionalGeneration.from_pretrained(CAPTION_MODEL, {
        dtype: { embed_tokens: 'q8', vision_encoder: 'q4', encoder_model: 'q4', decoder_model_merged: 'q4' },
        device: 'wasm',
        progress_callback,
      });
      const processor = await tf.AutoProcessor.from_pretrained(CAPTION_MODEL, { progress_callback });
      const tokenizer = await tf.AutoTokenizer.from_pretrained(CAPTION_MODEL, { progress_callback });
      return { model, processor, tokenizer, tf };
    })();
    caption.catch(() => { caption = null; });
  }
  return caption;
}

/** Florence-2 detailed caption, fully on device. */
export async function captionImage(blob: Blob, onProgress?: (p: Progress) => void): Promise<{ text: string; ms: number }> {
  const rt = await loadCaptioner(onProgress);
  const t0 = performance.now();
  const image = await rt.tf.RawImage.fromBlob(blob);
  const task = '<DETAILED_CAPTION>';
  const prompts = rt.processor.construct_prompts(task);
  const inputs = await rt.processor(image, prompts);
  const ids = await rt.model.generate({ ...inputs, max_new_tokens: 70 });
  const raw = rt.tokenizer.batch_decode(ids, { skip_special_tokens: false })[0];
  const out = rt.processor.post_process_generation(raw, task, image.size);
  return { text: String(out[task] || '').trim(), ms: Math.round(performance.now() - t0) };
}

export function isVisionLoaded() {
  return !!vision;
}
