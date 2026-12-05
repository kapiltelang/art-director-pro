# ART DIRECTOR PRO · v8.3

A mobile-first **AI art prompt-generation studio**. It writes prompts; it does not generate images or video. You pick visual options across eight tabs that share one state, and the app turns them into a single clean prompt for **Universal**, **Midjourney**, **ChatGPT Image** or **Grok Imagine**.

## What's inside

| Tab | What you do |
| --- | --- |
| 1 Subject | Main subject, key details, setting, plus starter ideas |
| 2 Art Direction | 12 categories with 102 thumbnail options: composition, focal point, visual flow, spatial design, perspective, storytelling, style integration, creative intention, lighting, texture, finish, constraints. Custom entries per category. **AI suggestions** (generated on the device by rules, no API key) stay **Pending** until you tap **Approve** |
| 3 Artists | 33 "in the manner of" tiles drawn from scratch (no copyrighted artwork), plus custom artists. Kept separate from art movements |
| 4 Styles | 40 art movements (Renaissance → Solarpunk, including Mughal Miniature, Madhubani, Bengal School), plus custom styles. **Send to Fusion →** |
| 5 Materials | 31 techniques grouped as Paint, Digital, Ink, Drawing, Paper, Photography, 3D, Craft and Print, plus custom entries |
| 6 Colours | 22 palettes with swatches, a 5-colour palette builder (hex values become colour names, e.g. "teal, gold and terracotta"), and colours described in words |
| 7 Multi-Style Fusion | Searchable visual catalogue. Pick 2–5 styles (custom ones too), set influence with sliders or number fields, assign Primary / Secondary / Accent roles, use **Equal distribution**, **Scale to 100%** or **Roles by weight**. **Finalize fusion** stays disabled until the total is exactly 100% |
| 8 Final Prompt | Engine, aspect ratio (8 presets), mood, negatives, additional instructions, Midjourney parameters (version, stylize, chaos, weird, raw), compare all four engines, **Copy**, **Save .txt**, **Export / Import preset (JSON)**, **Reset** |

Every gallery option has its own hand-authored SVG thumbnail, 228 in total, bundled in the code, so the app needs no image files and works offline. Tapping a thumbnail updates the shared state, the tab badge and the live prompt bar at once.

### Output rule
The prompt contains **only natural-language image instructions plus engine parameters**: no headings, tab names, field labels or empty-field artefacts.
* Empty fields are skipped. If nothing is selected, the prompt is empty, so no orphan `--ar` appears.
* A label the user types (e.g. `Subject: …`, `Style: …`) is stripped. Engine flags typed into free text (e.g. `--ar 16:9`) are removed, because the UI controls parameters.
* **Midjourney**: compact description (style and artist names only), then `--ar`, `--stylize` (only if it differs from 100), `--chaos`/`--weird` (if above 0), `--style raw`, `--v 7` or `--niji 6`, and `--no …`.
* **ChatGPT Image**: starts with "Create an image of…". The aspect ratio and exclusions are written as sentences ("Use a vertical 4:5 portrait format." / "Avoid …").
* **Grok Imagine**: starts with the frame shape ("A tall vertical 9:16 image of…"). Exclusions are written as an "Avoid …" sentence.
* **Universal**: plain descriptive prose that works anywhere.
* A **finalized** fusion replaces the individual Styles tab picks in the prompt. Any edit to the fusion re-opens it.

## Setup

Requires Node 18+ (tested with Node 24).

```bash
npm install
npm run dev          # http://localhost:5173 (also on your LAN, so you can open it on your phone)
```

## Tests

```bash
npm test             # Vitest unit tests: prompt builder, fusion rules, thumbnails, persistence, suggestions
npm run build && npm run build:single
npm run test:e2e     # Playwright on a Pixel 7 viewport (uses installed Google Chrome)
npm run test:all     # everything above in sequence
```
If Chrome isn't installed, run `npx playwright install chromium` and add `PW_BUNDLED=1` to the command, or set `CHROME_PATH=/path/to/chrome`.
Regenerate the screenshots with `SHOTS_DIR=../art-director-pro-shots npx playwright test screenshots`.

## Build

```bash
npm run build         # -> dist/          static site with PWA manifest, icons and offline service worker
npm run build:single  # -> dist-single/index.html   one self-contained HTML file (all JS/CSS/thumbnails inlined)
```

## Deploy

* **Netlify Drop**: run `npm run build`, open https://app.netlify.com/drop and drag the `dist` folder onto it.
* **Vercel**: `npx vercel` (framework: Vite, build command `npm run build`, output `dist`), or import the repo in the Vercel dashboard.
* **GitHub Pages**: push the repo, run `npm run build`, and publish the `dist` folder (e.g. with the `peaceiris/actions-gh-pages` action, or copy `dist` to a `gh-pages` branch). Asset paths are relative (`base: './'`), so it works under `/<repo>/`.
* **Any static host** (Cloudflare Pages, Firebase Hosting, S3): upload the contents of `dist`.

### On Android
* **Single file**: copy `ArtDirectorPro.html` to the phone (Drive, WhatsApp to yourself, USB). Open it in Chrome; if a file manager opens it in another app, use *Open with → Chrome*. It runs fully offline and saves your work in that browser.
* **Install as an app (PWA)**: open the hosted `dist` URL in Chrome, then use **⋮ → Add to Home screen / Install app**. It launches full-screen and keeps working offline after the first load.
* Your work is saved automatically on the device (`localStorage`). Use **Export preset** to back up or move a setup to another device, then **Import preset** to load it.

## Project structure

```
src/
  data/            option catalogues + their SVG thumbnails (artDirection, artists, styles, materials, colours, promptOptions)
  thumbs/svg.ts    tiny SVG toolkit (gradients, noise filters, strokes, dots, namespaced ids)
  lib/prompt.ts    the single shared prompt builder (all engines)
  lib/fusion.ts    fusion rules: 2–5 limit, 100% validation, equal / normalize, roles
  lib/suggest.ts   rule-based local suggestions (always pending)
  lib/state.ts     defaults, persistence, preset import/export
  lib/text.ts      clean-output helpers (label stripping, list joining, tidy)
  tabs/*.tsx       the eight tabs
  store.tsx        shared state (React context), auto-saved to localStorage
tests/unit         Vitest
tests/e2e          Playwright (Pixel 7)
public/            PWA manifest, icons, service worker
```

## Limitations
* The suggestions are local and rule-based (keyword, style, material and mood rules), not a large language model. This keeps the app offline and free of API keys.
* Thumbnails are stylised SVG illustrations of each option, not photographs or reproductions of real artworks.
* Saved state lives in that one browser on that device. Use preset export to move it.
* The weights and percentages in the fusion are wording that steers the model ("at 50% as the dominant style"). No engine guarantees exact proportions.

## Screenshots
Pixel 7 screenshots are in `docs/screenshots/`, and example prompts are in `docs/sample-prompts.txt`.
