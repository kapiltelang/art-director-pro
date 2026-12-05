/** One-time download sizes (measured from the model files), shown before anything downloads. */
export const VISION_DOWNLOAD_MB = 85; // CLIP ViT-B/32 vision tower q4 (63.6 MB) + WebAssembly runtime (~21 MB)
export const CAPTION_DOWNLOAD_MB = 215; // Florence-2 base: vision q4 81 MB + encoder q4 30 MB + decoder q4 64 MB + embeddings 39 MB
