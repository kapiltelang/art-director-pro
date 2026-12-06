# ArtX · Art Director Pro · v9.5

ArtX (Art Director Pro) is a free, mobile-first **AI art prompt studio**. It writes prompts; it does not make images or video itself. You pick visual options across 11 tabs that share one state, and the app turns them into one clean prompt for **Universal**, **Midjourney**, **ChatGPT Image**, **Grok Imagine** or **Flux 2**. It also writes video prompts for eight video engines and captions for Instagram and X.

**Live app:** https://kapiltelang.github.io/art-director-pro/

## What changed in v9.5
- **✨ Suggest on every option tab** (Art Direction, Artists, Styles, Materials, Colours, Fusion, Motion, Captions). A local, offline scoring engine reads your subject (scene and mood words), the picks you already made and curated compatibility data (style ↔ artist, material, palette, lighting, composition; engine fit). No AI service, no network, no keys, and no randomness: the same input always gives the same picks.
- A toast says what was picked and why, with **Undo**. **↻ Try another** cycles to the next best alternative and only swaps the engine's own picks.
- **Your picks are never overwritten.** Suggest only fills empty slots. Art Direction ideas stay pending until you approve them (Approve all is available). Fusion is built as 3 styles at 50/30/20 (Primary/Secondary/Accent = 100%) and uses styles only; artists stay separate from movements.
- **✨ Suggest all** (Subject and Final tabs) fills every tab in one tap. With an empty subject it uses popular defaults and asks you to add a subject.
- **⚡ Auto prompt** beside the Subject box: one tap runs Suggest all, approves the Art Direction picks, builds the prompt for the current engine and opens the Final tab with Copy ready. Every further tap gives a different coherent variation, and each result is saved to History. With no subject it offers 🎲 Surprise me.
- **＋ New session** in the header on every tab: saves the current prompt to History, then starts clean on the Subject tab (engine, aspect, Midjourney settings, your library and settings are kept). Undo is in the toast. Custom online cards are cleared with the picks and come back with Undo or from History. Quick-start chips appear while the subject is empty.

## What changed in v9.4.1
* **Link preview.** Sharing https://kapiltelang.github.io/art-director-pro/ on X, WhatsApp or Instagram now shows a 1200×630 card: the ArtX wordmark, the subtitle “Art Director Pro · Free AI art prompt studio”, and a collage of the real AI sample thumbnails. The image lives at `og-image.jpg`. Open Graph and Twitter `summary_large_image` tags are in the static HTML with absolute URLs. The service worker does not intercept the image (network-only). X caches cards; if an old preview sticks, share the link with `?v=2` on the end.

## What changed in v9.4
* **Search fields now search the internet.** Artists, Styles, Materials, Colours, Fusion, Subject/motifs and Art Direction keep their instant local filter. About 400 ms after you stop typing (and only while online), an **Online results** section appears below it with up to 8 cards: thumbnail, title and a one-line description. Tapping a card adds it as a custom option card in that tab, selects it, saves it in local storage and feeds the prompt as natural language.
* **Sources (no API keys, no paid service):** the Wikipedia Action API (search, descriptions, thumbnails) and Wikidata `wbgetclaims` (the "instance of" class), both called from the browser with `origin=*` and an `Api-User-Agent` header. Wikidata class Q5 (human) with an art occupation is an **artist**; art movement, art style and art genre classes are a **style**; material and pigment descriptions are a **material**. Disambiguation and list pages are dropped. Commons and Openverse also work keyless but are not needed.
* **Artists stay separate from styles.** An online artist is offered only in Artists and Art Direction, never in Styles or Fusion; an online movement never goes in the artist list. Artists feed "Inspired by …", styles "In the style of …", materials "Created with …", motifs "Featuring …".
* **Fallbacks.** An "Open web search" link opens Google Images for the query in a new tab. Offline, error (with Retry) and timeout (8 s) show a small message and local results keep working. Results are cached in memory and `sessionStorage` (40 queries). The service worker never touches the API or image hosts (network only). If a remote thumbnail fails, the card shows its SVG.
* The Library "search history" filters your own saved prompts, so it stays local.
* **Branding:** the header, page title, manifest (`ArtX · Art Director Pro`, short name `ArtX`) and About text now say **ArtX**. Old saves load unchanged (new `customMotifs` list defaults to empty).

## What changed in v9.3
* **Real AI sample thumbnails.** 265 gallery cards now show a real AI-generated sample instead of a hand-drawn icon: all **98 styles**, **33 artists**, **52 materials**, **24 one-tap and festival presets**, and **58 Art Direction options** (composition, perspective, creative intention, lighting, texture, finish). Each category uses one consistent subject so you compare like with like: a grey heron by a river for styles, a pear and a small cup for materials, a lone tree and figure for composition and intention, a city tower for perspective, a marble bust for lighting, surface close-ups for texture and a small sculpted bird for finish. Artist samples are original scenes *in the manner of* each artist, not copies of real works. Culturally sensitive traditions use original motifs with no sacred figures.
* The images were made once with a free built-in image tool and ship as static 256 px WebP files in `public/thumbs/` (about 2.8 MB in total, about 11 KB each on average). They lazy-load and fade in over the original SVG. If an image fails to load, you see the SVG instead. Colour palettes keep their colour swatches. Focal point, visual flow, spatial design, storytelling, style integration and constraints keep their diagrams. The service worker caches thumbnails cache-first in their own cache, so they stay available offline and are not downloaded again after app updates.
* The **single-file HTML** (`ArtDirectorPro.html`) keeps the hand-drawn SVG thumbnails. It is opened straight from a phone's file manager, so it has no `thumbs/` folder, and inlining 265 images would make it about 4 MB larger.
* To regenerate: put the source images in `$THUMB_SRC` and run `node scripts/make-thumbs.mjs all`. This rewrites `public/thumbs/` and `src/thumbs/imageManifest.ts`.

## What changed in v9.2
* **Midjourney V7 fix.** v8.3 used V7 as its default and saved it in state version 1. V7 is still a valid choice, so the v9.0 migration (which only replaced *invalid* versions) kept it, and v9.0/9.1 then re-saved it, along with Library snapshots and Series locks. v9.2 adds a versioned migration (state v3, library v2): an inherited V7 from any earlier save becomes **V8.2** everywhere (Final prompt, presets, Series, Library history/projects, Compare and Motion). V7 stays only if you pick it again after updating.

## Free and private
* There are **no accounts, API keys, paid services or tracking**. Nothing you type is sent to a server.
* Smart suggestions come from **local rules**.
* Your work, library and settings are stored only in your browser (`localStorage`).
* The **Analyse Image** tab is hidden in v9.1 (see below). It does not appear in the UI, and no vision model or CDN code is loaded.

## What's inside

| Tab | What you do |
| --- | --- |
| 1 Subject | Main subject, details and setting. **Inspire me** fills a random studio. **One-tap presets**: Cinematic portrait, Dreamy landscape reel, Mughal fusion reel, Ink & gold minimal, Neuro art series, Retro-futurist city, Folk-art pattern, Product hero shot. **Festivals worldwide**: Carnival, Christmas, Día de Muertos, Diwali, Durga Puja, Eid, Halloween, Hanami, Hanukkah, Holi, Lunar New Year, Mid-Autumn, Nowruz, Kathakali, Songkran, Rangoli. You can also add **motifs** (47, filterable by region) and paste Midjourney **/describe** output, which is mapped onto pending suggestions. Presets save your current studio to History first. |
| 2 Art Direction | 12 categories with 102 thumbnails, plus search, recently-used chips and custom entries. **Smart suggestions** are rule-based and stay Pending until you approve them. |
| 3 Artists | 33 "in the manner of" tiles drawn from scratch, plus custom artists. |
| 4 Styles | 98 movements and world traditions in 18 **regional packs with equal billing**:<br>• Western movements, Global contemporary<br>• South Asia, Japan, China, Korea, Persian & Islamic, Africa, Ethiopia<br>• Aboriginal Australia & Pacific, Mexico, Andes, Native North America<br>• Nordic & Celtic, Byzantine & Orthodox, Russia & Eastern Europe, Southeast Asia, Himalaya & Tibet<br>**Send to Fusion** passes your picks to the Fusion tab. |
| 5 Materials | 52 techniques, including a Heritage group: gold leaf, natural pigments, palm leaf, cloth scroll, silk, xuan paper, urushi, mud cloth, beadwork, yarn painting, amate, papel picado tissue, alpaca weave, bark cloth, gesso panel, lacquer box, cobalt glaze, batik wax, carved wood, vellum and thangka cotton. |
| 6 Colours | 46 palettes, including 24 regional ones, with region filter and search (also by hex). The palette builder keeps the hex values. |
| 7 Multi-Style Fusion | 2–5 styles whose weights must total exactly 100%, with Primary, Secondary and Accent roles. |
| 8 Final Prompt | The prompt for each of the 5 engines, with per-engine Copy and Share.<br>• Aspect ratio defaults to **9:16** (reels), with a safe-zone tip and toggle.<br>• **Tile** toggle, mood and per-engine negatives.<br>• **ChatGPT structured brief** (label-free paragraphs).<br>• Full **Midjourney panel** (see below).<br>• **Prompt checker** and a **batch of 4 variations**.<br>• Compare all engines, save as a project or series kit, export or import presets (JSON).<br>• **New empty studio**, which is non-destructive: the current work goes to History first. |
| 9 Motion | A video prompt that describes **only the change**: what moves, camera, pace and ending.<br>• Engines: Midjourney Video, Grok Imagine, Google Veo, Kling, Runway, Luma Ray, Hailuo/MiniMax and Seedance.<br>• For engines that ignore negatives, the wording is positive.<br>• Kling and Veo get a separate negative box.<br>• Sound is written into the prompt for engines that generate audio.<br>• Adds a 9:16 crop note when your still isn't 9:16. |
| 10 Captions | **Instagram**: hashtags hard-capped at **5** (a sixth is refused), an **AI-disclosure line**, a respectful credit line for traditions marked ❖, and your handle. **X**: a weighted **280-character counter** that fits the post automatically. |
| 11 Library | **History** (auto-saved 4 s after you stop editing; favourites are never evicted), **Favourites**, **Projects** (open or duplicate), **Series** kits (lock the look and change the subject) and a simple **Post planner** per account. |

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
  3. It runs full-screen and works offline after the first visit.
* **Updating:**
  * **From v8.x to v9.0:** open the app, close it completely (swipe it away from recent apps) and open it again. You only do this once.
  * **From v9.0 to v9.1, and later updates:** a gold **"A new version is available · Update now"** banner appears. Tap it and the app reloads once on the new version. You no longer need to reload twice.
* **Single file:** `ArtDirectorPro.html` (in the release folder) runs from the phone's storage without internet.
* **Back up:** use **Export preset** and **Import preset**, or the Library.

## Analyse Image (hidden in v9.1)
The on-device Analyse Image tab is turned off in this release. The source stays in the repo behind a single flag:

```ts
// src/features.ts
FEATURES.imageAnalysis = false  // set to true and rebuild to restore the tab
```

When the flag is off, the tab is not in the UI, no model or runtime chunk is in the bundle, and the app makes no Hugging Face or jsDelivr requests. Analysis tests are skipped automatically.

When you turn it back on, this is what it does: upload or camera; a k-means palette with hex values and colour names, plus “Use as palette”; brightness, contrast, saturation, warmth, aspect and composition; optional Deep analyse (CLIP, about 85 MB once) and an experimental scene description (Florence-2, about 215 MB once). Results arrive as Pending suggestions, with a recreated prompt. Your image never leaves the device.

**Honest numbers (from the v9.0 browser tests, for when the feature is re-enabled):**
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
npm test               # Vitest unit tests (analysis tests skip while the flag is off)
npm run build          # dist/ (PWA)
npm run build:single   # dist-single/index.html (one self-contained file)
npm run test:e2e       # Playwright, Pixel 7, installed Chrome
SHOTS_DIR=../art-director-pro-shots npx playwright test screenshots
```
* If Chrome isn't installed, use `PW_BUNDLED=1` after `npx playwright install chromium`.
* Image-analysis e2e tests (and the optional Florence-2 caption test) run again when `FEATURES.imageAnalysis` is true.
* `scripts/build-embeddings.ts` and `scripts/eval-vision.ts` are for that feature.

## Deploy
GitHub Pages serves the `gh-pages` branch, which holds the contents of `dist` plus `.nojekyll`. Asset paths are relative, so the app works under `/art-director-pro/`. Any static host works too: Netlify Drop, Vercel or Cloudflare Pages.

## Project structure
```
src/
  data/        catalogues + SVG thumbnails (AI sample images attached via thumbs/images.ts): styles, worldStyles, regions, colours, materials, motifs, presets, motion, artDirection, artists
  lib/         prompt (all engines), motion, captions, library, checker, variations, inspire, describe, suggest, imageStats, analysis, swUpdate, settings
  vision/      labels, precomputed embeddings, scoring, lazy transformers.js runtime
  features.ts  feature flags (FEATURES.imageAnalysis) and the visible tab list
  tabs/        the 11 visible tabs (AnalyseTab is kept, hidden by the flag)
public/sw.js   offline cache + one-tap update flow (cache adp-v9.5.0; API/image hosts and og-image.jpg are network-only; AI thumbnails in a separate adp-thumbs-v1 cache)
tests/unit     Vitest   ·   tests/e2e  Playwright (Pixel 7)   ·   tests/fixtures  test images
```

## Limitations
* Suggestions are rule-based, not a language model. That is deliberate: it keeps the app free and offline.
* Fusion percentages are wording that steers the engine. No engine guarantees exact proportions.
* Saved work lives in one browser on one device. Use export, import or the Library to move it.
