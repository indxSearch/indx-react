import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

// VITE_INDX_LOOK=indx draws the page in Indx's own look. In your own project you would not need this:
// import from '@indxsearch/intrface/indx' instead of '@indxsearch/intrface'. Here the setting swaps
// that one path, so the example's code stays what you would write.
export default defineConfig(({ mode }) => {
  const indxLook = loadEnv(mode, process.cwd(), 'VITE_').VITE_INDX_LOOK === 'indx';
  return {
    plugins: [react()],
    resolve: {
      alias: indxLook ? [{ find: /^@indxsearch\/intrface$/, replacement: '@indxsearch/intrface/indx' }] : [],
    },
  };
});
