import { loadEnv } from 'vite';
import { defineConfig } from 'vitest/config';

// No framework plugin: the page is TypeScript and the DOM. INDX_PROXY (in .env.local) sends the
// dev server's /api on to an Indx server, so a local one needs no CORS origin for this page;
// leave VITE_INDX_URL out then, and the page talks to its own origin.
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  return {
    server: {
      port: 5180,
      ...(env.INDX_PROXY ? { proxy: { '/api': { target: env.INDX_PROXY, changeOrigin: true, secure: false } } } : {}),
    },
    test: { environment: 'jsdom' },
  };
});
