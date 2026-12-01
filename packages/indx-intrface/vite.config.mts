import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import dts from 'vite-plugin-dts';

export default defineConfig({
  plugins: [
    react(),
    dts({
      // Tell it to emit declarations into dist/
      outDir: 'dist',
      // And create a dist/index.d.ts entrypoint for the package.json "types".
      // tsconfig.build.json sets rootDir: 'src' so declarations flatten to dist/*.d.ts
      // (not dist/src/*.d.ts) — matching the package.json "types" path.
      insertTypesEntry: true,
      // Don't re-process the dist folder, and never emit declarations for tests/mocks.
      exclude: ['dist/**', 'node_modules/**', 'src/**/__tests__/**', 'src/**/*.test.*'],
      // Use build tsconfig to avoid path mapping issues
      tsconfigPath: './tsconfig.build.json',
    }),
  ],
  build: {
    lib: {
      // Two entries: the package, and /agent (UI SDK's agent bridge, 25 Nov 2026), so a page that
      // does not use the agent loads none of UI SDK. What they share is one chunk, so the search
      // context is one instance whichever entry a component comes from.
      // And /core (25 Nov 2026): the search with no framework, createSearch, which imports no React
      // and no CSS; SearchProvider is React's adapter over it.
      // And /react (27 Nov 2026): the provider and the hooks with no components, no CSS and no systm,
      // for a page that draws its own UI. The main entry re-exports it, so one context instance.
      entry: { index: 'src/index.tsx', agent: 'src/agent/index.tsx', core: 'src/core/index.ts', react: 'src/react/index.ts',
        // /parts and /indx (27 Nov 2026, the facet list pilot): the unstyled parts over UI SDK primitives,
        // and the components in Indx's own look; the main entry's are the neutral ones.
        parts: 'src/parts/index.ts', indx: 'src/indx/index.ts' },
      formats: ['es', 'cjs'],
      // .mjs and .cjs, so Node reads each as what it is without a "type" in package.json (a server
      // rendering with /core warned on the .es.js it could not place).
      fileName: (format, name) => `${name}.${format === 'es' ? 'mjs' : 'cjs'}`,
    },
    rollupOptions: {
      output: {
        // React Server Components (29 Nov 2026): the entries with React are client modules, so a
        // Next.js server component can render them; /core is not, so a server can call
        // loadSearchState. On the entry files only: a shared chunk marked would make /core a client
        // module through its import.
        banner: (chunk) => (chunk.isEntry && chunk.name !== 'core' ? "'use client';" : ''),
      },
      // Externalize React (incl. sub-paths like react/jsx-runtime) and every runtime
      // dependency, including @indxsearch/* (systm + its /styles.css subpath, pixl, types).
      external: [
        /^react($|\/)/,
        /^react-dom($|\/)/,
        /^@radix-ui\//,
        /^react-range($|\/)/,
        /^@indxsearch\//,
        /^@ui-sdk\//,
      ],
    },
  },
});
