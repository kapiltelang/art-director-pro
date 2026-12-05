// transformers.js loads the ONNX Runtime wasm from jsDelivr (version-pinned) and caches it;
// Vite still emits a 21 MB local copy that is never requested. Remove it to keep the deploy small.
import { readdirSync, rmSync, statSync } from 'node:fs';
const dir = 'dist/assets';
for (const f of readdirSync(dir)) {
  if (f.endsWith('.wasm')) { const mb = statSync(`${dir}/${f}`).size / 1e6; rmSync(`${dir}/${f}`); console.log(`pruned unused ${f} (${mb.toFixed(1)} MB)`); }
}
