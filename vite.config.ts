import { defineConfig } from 'vite';
import { FEATURES } from './src/features';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';

// `npm run build`        -> dist/        (static site for Netlify / Vercel / GitHub Pages, with PWA manifest + service worker)
// `npm run build:single` -> dist-single/ (one self-contained ArtDirectorPro.html that opens offline from a phone's file manager)
export default defineConfig(({ mode }) => {
  const single = mode === 'single';
  return {
    base: './',
    plugins: [
      react(),
      ...(single
        ? [
            viteSingleFile(),
            {
              name: 'strip-pwa-links',
              transformIndexHtml: (html: string) =>
                html.replace(/<!--pwa-->[\s\S]*?<!--\/pwa-->/, '<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 100 100%22%3E%3Crect width=%22100%22 height=%22100%22 rx=%2220%22 fill=%22%230d0c10%22/%3E%3Cpath d=%22M50 14 86 50 50 86 14 50Z%22 fill=%22%23d9b26f%22/%3E%3C/svg%3E" />'),
            },
          ]
        : []),
    ],
    define: { __SINGLE_FILE__: JSON.stringify(single), __ADP_IMAGE_ANALYSIS__: JSON.stringify(FEATURES.imageAnalysis) },
    build: single
      ? { outDir: 'dist-single', copyPublicDir: false, assetsInlineLimit: 100000000, cssCodeSplit: false }
      : { outDir: 'dist' },
    test: { include: ['tests/unit/**/*.test.ts'], environment: 'node' },
  };
});
