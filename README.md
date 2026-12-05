# ART DIRECTOR PRO · v9.0

ART DIRECTOR PRO is a free, mobile-first **AI art prompt studio**. It writes prompts; it does not make images or video itself. You pick visual options across 12 tabs that share one state, and the app turns them into one clean prompt for **Universal**, **Midjourney**, **ChatGPT Image**, **Grok Imagine** or **Flux 2**. It also writes video prompts for eight video engines and captions for Instagram and X.

**Live app:** https://kapiltelang.github.io/art-director-pro/

## Free and private
* There are **no accounts, API keys, paid services or tracking**. Nothing you type is sent to a server.
* Smart suggestions come from **local rules**.
* **Image analysis runs on your device:**
  * Colour, tone and composition are measured in the browser straight away.
  * The optional **deep analysis** uses the open-source CLIP model in your browser (transformers.js).
  * The optional **scene description** uses Florence-2 the same way.
  * Both models are free downloads from Hugging Face. They load only when you tap the button, you see the download size first, and they stay cached afterwards. Your image is never uploaded.
* Your work, library and settings are stored only in your browser (`localStorage`).

## What's inside

| Tab | What you do |
| --- | --- |
| 1 Subject | Main subject, details and setting. **Inspire me** fills a random studio. **One-tap presets**: Cinematic portrait, Dreamy landscape reel, Mughal fusion reel, Ink & gold minimal, Neuro art series, Retro-futurist city, Folk-art pattern, Product hero shot. **Festivals worldwide**: Carnival, Christmas, Día de Muertos, Diwali, Durga Puja, Eid, Halloween, Hanami, Hanukkah, Holi, Lunar New Year, Mid-Autumn, Nowruz, Kathakali, Songkran, Rangoli. You can also add **motifs** (47, filterable by region) and paste Midjourney **/describe** output, which is mapped onto pending suggestions. Presets save your current studio to History first. |
| 2 Analyse Image | Upload a picture or use the camera. You get the dominant palette (k-means) with hex values and colour names, and **Use as palette**. You also get brightness, contrast, saturation, warmth, aspect ratio and composition. Optional **Deep analyse** (CLIP, about 85 MB once) shows image type, style, medium, subject, lighting and mood. Optional **Describe the scene** (Florence-2, about 215 MB once, experimental) adds a sentence. Every result arrives as a **Pending** suggestion, and you also get a **recreated prompt**. |
| 3 Art Direction | 12 categories with 102 thumbnails, plus search, recently-used chips and custom entries. **Smart suggestions** are rule-based and stay Pending until you approve them. |
| 4 Artists | 33 "in the manner of" tiles drawn from scratch, plus custom artists. |
| 5 Styles | 98 movements and world traditions in 18 **regional packs with equal billing**:<br>• Western movements, Global contemporary<br>• South Asia, Japan, China, Korea, Persian & Islamic, Africa, Ethiopia<br>• Aboriginal Australia & Pacific, Mexico, Andes, Native North America<br>• Nordic & Celtic, Byzantine & Orthodox, Russia & Eastern Europe, Southeast Asia, Himalaya & Tibet<br>**Send to Fusion** passes your picks to the Fusion tab. |
| 6 Materials | 52 techniques, including a Heritage group: gold leaf, natural pigments, palm leaf, cloth scroll, silk, xuan paper, urushi, mud cloth, beadwork, yarn painting, amate, papel picado tissue, alpaca weave, bark cloth, gesso panel, lacquer box, cobalt glaze, batik wax, carved wood, vellum and thangka cotton. |
| 7 Colours | 46 palettes, including 24 regional ones, with region filter and search (also by hex). The palette builder keeps the hex values. |
| 8 Multi-Style Fusion | 2–5 styles whose weights must total exactly 100%, with Primary, Secondary and Accent roles. |
| 9 Final Prompt | The prompt for each of the 5 engines, with per-engine Copy and Share.<br>• Aspect ratio defaults to **9:16** (reels), with a safe-zone tip and toggle.<br>• **Tile** toggle, mood and per-engine negatives.<br>• **ChatGPT structured brief** (label-free paragraphs).<br>• Full **Midjourney panel** (see below).<br>• **Prompt checker** and a **batch of 4 variations**.<br>• Compare all engines, save as a project or series kit, export or import presets (JSON).<br>• **New empty studio**, which is non-destructive: the current work goes to History first. |
| 10 Motion | A video prompt that describes **only the change**: what moves, camera, pace and ending.<br>• Engines: Midjourney Video, Grok Imagine, Google Veo, Kling, Runway, Luma Ray, Hailuo/MiniMax and Seedance.<br>• For engines that ignore negatives, the wording is positive.<br>• Kling and Veo get a separate negative box.<br>• Sound is written into the prompt for engines that generate audio.<br>• Adds a 9:16 crop note when your still isn't 9:16. |
| 11 Captions | **Instagram**: hashtags hard-capped at **5** (a sixth is refused), an **AI-disclosure line**, a respectful credit line for traditions marked ❖, and your handle. **X**: a weighted **280-character counter** that fits the post automatically. |
| 12 Library | **History** (auto-saved 4 s after you stop editing; favourites are never evicted), **Favourites**, **Projects** (open or duplicate), **Series** kits (lock the look and change the subject) and a simple **Post planner** per account. |

**Settings (⚙):**
* English, हिन्दी or मराठी labels.
* Larger text and high-contrast modes.
* Your Instagram and X handles. They start empty because the app is public. Set **@artxoninsta** and **@ARTAIARTIST** once and they're remembered.

### Respect for living traditions
22 styles and motifs from sacred or community-held traditions are marked ❖. Examples include Aboriginal dot painting, Tibetan thangka, Pueblo pottery, Māori carving, Huichol yarn art, Byzantine icons, Ethiopian church painting and Balinese painting. Their prompt wording asks for work "in the manner of" or "inspired by" the tradition, with original motifs **rather than** literal sacred symbols. The Instagram caption adds a short thank-you to the communities behind them.

### Output rule
The prompt contains **only natural-language image instructions plus engine parameters**. It never contains headings, tab names, field labels or leftovers from empty fields. Engine flags typed into free text are removed, because the UI controls parameters.

**How each engine is written:**
* **Midjourney:** a compact description, then the parameters in this order:
  * `--ar`, `--stylize` (only if not 100), `--chaos`, `--weird`, `--exp`
  * `--sref` and `--sw` (only if not 100), `--p [code]`, `--seed`
  * `--raw` (V7 and V8.x, never Niji), `--hd` (only on V8.1, V8.2 and Niji 8), `--tile`
  * `--v 8.2` / `--niji 8`, then `--no …`
* **ChatGPT Image:** starts "Create an image of…". The optional structured brief splits it into label-free paragraphs.
* **Grok Imagine:** starts with the frame shape, e.g. "A tall vertical 9:16 image of…".
* **Flux 2:** negatives are never written. Each one becomes a positive phrase ("Rendered with crisp, sharply resolved details…"). Colours are given as **hex values tied to parts of the scene** (background, main subject, accents). Negatives with no positive equivalent are listed under the box as "left out for Flux".
* **Universal:** plain prose that works anywhere.

### Midjourney facts used (checked December 2026)
* **V8.2** is the default model (released 24 July 2026). V8.1 was released 14 April 2026, and V7 on 3 April 2025. Source: [Version](https://docs.midjourney.com/hc/en-us/articles/32199405667853-Version)
* **Niji 7** came out on 9 January 2026 and **Niji 8** (`--niji 8`) on 24 November 2026. Source: [niji・journey blog](https://nijijourney.com/blog/niji-8)
* Raw mode is **`--raw`**. Source: [Raw](https://docs.midjourney.com/hc/en-us/articles/32634113811853-Raw)
* **`--hd`** works on V8.1, V8.2 and Niji 8. HD costs about 1.3 GPU minutes, against 0.8 for SD. Source: [Parameter list](https://docs.midjourney.com/hc/en-us/articles/32859204029709-Parameter-List)
* **Video** (source: [Video](https://docs.midjourney.com/hc/en-us/articles/37460773864589-Video)):
  * Parameters are `--motion low|high`, `--raw`, `--loop`, `--end <image URL>` and `--bs 1|2|4`.
  * Clips are 5 s and can be extended 4 s at a time, up to 21 s.
  * Resolution is SD 480p or HD 720p.
* **Grok Imagine video:**
  * Length is 1–15 s, with 8 s as the default.
  * Resolution is 480p, 720p or 1080p.
  * Audio is on by default.
  * Image-to-video follows the shape of the input image.

## Using it on your phone (Android)
* **Install:**
  1. Open https://kapiltelang.github.io/art-director-pro/ in Chrome.
  2. Tap **⋮ → Add to Home screen / Install app**.
  3. It runs full-screen and works offline after the first visit. Deep analysis needs internet the first time, to download the model.
* **Updating:**
  * **From v8.x to v9.0:** open the app, close it completely (swipe it away from recent apps) and open it again. You only do this once.
  * **From v9.0 on:** when a new version is published, a gold **"A new version is available · Update now"** banner appears. Tap it and the app reloads once on the new version. You no longer need to reload twice.
* **Single file:** `ArtDirectorPro.html` (in the release folder) runs from the phone's storage without internet. Deep analysis in that file still downloads the free model the first time.
* **Back up:** use **Export preset** and **Import preset**, or the Library.

## On-device vision: honest numbers
**Model and download:**
* `Xenova/clip-vit-base-patch32`, vision tower quantised to q4: 63.6 MB.
* ONNX Runtime WASM, about 21 MB, from jsDelivr.
* transformers.js, about 0.9 MB.
* That is **about 85 MB once**. The text side is precomputed: 270 catalogue labels, shipped as a 189 KB file.

**Speed:**
* Tested in headless Chromium at the Pixel 7 viewport with no WebGPU, so it used the WebAssembly fallback.
* The first deep analysis, including the download, took 12–14 s on a fast connection. After that, about **0.5 s per image**.
* Phones are slower than this test machine, and the download depends on your connection.
* WebGPU is used automatically when the browser has it.

**Accuracy** (top-1 style, zero-shot):
| Image | Top style result |
| --- | --- |
| Hokusai's *Great Wave* | Ukiyo-e, 95% (browser) / 97% (Node) |
| Mondrian | De Stijl, 88% |
| Monet's *Water Lilies* | Impressionism, 76% |
| Rembrandt | Baroque, 40% |
| Mughal miniature | Pahari 38% first, Mughal 24% second |

* Subjects are strong: ocean and waves 98%, tiger 100%, cat 79%, portrait 82%.
* For **photos**, style guesses are not meaningful, so they are hidden whenever the model is more than 50% sure the image is a photo.

**Scene description (optional):**
* Model: `onnx-community/Florence-2-base-ft` (q4/q8 mix), **about 215 MB once**.
* Speed in headless Chromium on WASM: about **23 s per caption**.
* Good on photos: "a tiger which is in brown and white colour… on the ground". Often vague on stylised art: it called the *Great Wave* "a poster" or "a graphical image". That is why it's labelled experimental.

## Setup, tests, build
```bash
npm install
npm run dev            # http://localhost:5173
npm test               # Vitest: 164 unit tests
npm run build          # dist/ (PWA). Removes the unused local ORT wasm copy
npm run build:single   # dist-single/index.html (one self-contained file; vision loads from the CDN on tap)
npm run test:e2e       # Playwright, Pixel 7, installed Chrome (23 tests, includes the real CLIP model run)
SKIP_MODEL=1 npm run test:e2e   # offline: skip model downloads
CAPTION=1 npx playwright test analyse   # also run the 215 MB Florence-2 caption test
SHOTS_DIR=../art-director-pro-shots npx playwright test screenshots
```
* If Chrome isn't installed, use `PW_BUNDLED=1` after `npx playwright install chromium`.
* `scripts/build-embeddings.ts` regenerates the label embeddings.
* `scripts/eval-vision.ts` runs the accuracy check (`npx vite-node …`).

## Deploy
GitHub Pages serves the `gh-pages` branch, which holds the contents of `dist` plus `.nojekyll`. Asset paths are relative, so the app works under `/art-director-pro/`. Any static host works too: Netlify Drop, Vercel or Cloudflare Pages.

## Project structure
```
src/
  data/        catalogues + SVG thumbnails: styles, worldStyles, regions, colours, materials, motifs, presets, motion, artDirection, artists
  lib/         prompt (all engines), motion, captions, library, checker, variations, inspire, describe, suggest, imageStats, analysis, swUpdate, settings
  vision/      labels, precomputed embeddings, scoring, lazy transformers.js runtime
  tabs/        the 12 tabs
public/sw.js   offline cache + one-tap update flow (cache adp-v9.0.0)
tests/unit     Vitest   ·   tests/e2e  Playwright (Pixel 7)   ·   tests/fixtures  test images
```

## Limitations
* Suggestions are rule-based, not a language model. That is deliberate: it keeps the app free and offline.
* Vision labels come only from this app's catalogue. A tradition the catalogue doesn't have can't be recognised.
* Fusion percentages are wording that steers the engine. No engine guarantees exact proportions.
* Saved work lives in one browser on one device. Use export, import or the Library to move it.
