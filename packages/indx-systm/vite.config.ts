import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import dts from 'vite-plugin-dts';
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'fs';
import { resolve, dirname } from 'path';

/** A page stylesheet as a shadow root's: `:root` and a bare `body` selector become `:host`. */
export function toShadow(css: string): string {
  return css
    .replace(/:root\b/g, ':host')
    .replace(/(^|[\s,}])body(?=\s*[{,])/g, '$1:host');
}

/** The stylesheet in the `systm` cascade layer; idempotent, so a rebuild never nests it twice. */
export function inLayer(css: string): string {
  return css.startsWith('@layer systm{') ? css : `@layer systm{${css}}`;
}

export default defineConfig({
  plugins: [
    react(),
    dts({
      // Tell it to emit declarations into dist/
      outDir: 'dist',
      // And create a dist/index.d.ts entrypoint for the package.json "types"
      insertTypesEntry: true,
      // Don't re-process the dist folder itself
      exclude: ['dist/**', 'node_modules/**'],
    }),
    {
      name: 'copy-global-css',
      // In a cascade layer of its own (27 Nov 2026): on a page with its own CSS (Tailwind, shadcn), the
      // page's styles win without !important, whatever the specificity. Alone, systm looks the same.
      // intrface's Indx-look styles sit in the same layer, so the two compete as before. Done to the
      // asset before it is written: the library builds two formats, and a rewrite of the file in
      // closeBundle was overwritten by the second format's copy.
      generateBundle: {
        // After Vite's own CSS plugin, which adds the stylesheet to the bundle in this same hook.
        order: 'post',
        handler(_, bundle) {
          const css = bundle['systm.css'];
          if (!css || css.type !== 'asset') throw new Error(`systm.css not in the bundle (${Object.keys(bundle).filter(k => k.endsWith('.css')).join(', ')})`);
          css.source = inLayer(String(css.source));
        },
      },
      closeBundle() {
        // Copy cursors.css to dist after build
        const cursorsSource = resolve(import.meta.dirname, 'src/globals/cursors.css');
        const cursorsDest = resolve(import.meta.dirname, 'dist/cursors.css');
        mkdirSync(dirname(cursorsDest), { recursive: true });
        copyFileSync(cursorsSource, cursorsDest);

        // Copy patterns.css to dist after build
        const patternsSource = resolve(import.meta.dirname, 'src/globals/patterns.css');
        const patternsDest = resolve(import.meta.dirname, 'dist/patterns.css');
        copyFileSync(patternsSource, patternsDest);

        // The same styles for a shadow root (the Indx widget, systm embedded in another site):
        // the tokens and the page rules sit on :root and body, which match nothing inside one, so
        // they move to :host. Everything else is the same stylesheet, in the same layer.
        const systm = inLayer(readFileSync(resolve(import.meta.dirname, 'dist/systm.css'), 'utf8'));
        writeFileSync(resolve(import.meta.dirname, 'dist/systm.shadow.css'), toShadow(systm));
      }
    }
  ],
  build: {
    lib: {
      entry: 'src/index.tsx',
      formats: ['es', 'cjs'],
      fileName: (format) => `index.${format}.js`,
    },
    rollupOptions: {
      // Externalize React (incl. sub-paths like react/jsx-runtime) and every runtime
      // dependency. Bundling a CJS dep (react-range, @indxsearch/pixl) would leave a
      // `require("react")` that Rolldown can't rewrite for ESM and throws in the browser.
      // Only the package's own source + relative CSS/assets get bundled.
      external: [
        /^react($|\/)/,
        /^react-dom($|\/)/,
        /^@radix-ui\//,
        /^react-range($|\/)/,
        /^@indxsearch\//,
      ],
      output: {
        assetFileNames: (assetInfo) => {
          // Keep SVG and PNG images in assets folder with their original names
          if (assetInfo.name?.endsWith('.png') || assetInfo.name?.endsWith('.svg')) {
            return 'assets/[name][extname]';
          }
          // Keep CSS with original name
          return '[name][extname]';
        },
      },
    },
  },
});
