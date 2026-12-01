import type { NextConfig } from 'next';

// NEXT_PUBLIC_INDX_LOOK=indx draws the page in Indx's own look. In your own project you would not need
// this: import from '@indxsearch/intrface/indx' instead of '@indxsearch/intrface'. Here the setting
// swaps that one path, so the example's code stays what you would write.
const indxLook = process.env.NEXT_PUBLIC_INDX_LOOK === 'indx';

const config: NextConfig = {
  turbopack: {
    resolveAlias: indxLook ? { '@indxsearch/intrface': '@indxsearch/intrface/indx' } : {},
  },
};
export default config;
