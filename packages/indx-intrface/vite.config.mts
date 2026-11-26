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
      entry: { index: 'src/index.tsx', agent: 'src/agent/index.tsx', core: 'src/core/index.ts' },
      formats: ['es', 'cjs'],
      fileName: (format, name) => `${name}.${format}.js`,
    },
    rollupOptions: {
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
