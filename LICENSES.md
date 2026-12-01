# Licensing Overview

This repository is a monorepo containing multiple packages.
Each package is licensed **independently** under its own terms.

Please review the license in each package directory before use.

## Package Summary

| Package | Description | License | Commercial Use |
|---------|-------------|---------|----------------|
| @indxsearch/intrface | Search interface: components in the neutral look, hooks, a framework-free core | Apache License 2.0 | ✔ Allowed |
| @indxsearch/intrface/indx | intrface in Indx's own look, drawn with systm and pixl | Apache License 2.0, pixl's MIT | ✔ Allowed |
| @indxsearch/systm | Indx design system: components, tokens | Apache License 2.0 | ✔ Allowed |
| @indxsearch/types | TypeScript types for the Indx HTTP API | Apache License 2.0 | ✔ Allowed |
| examples | Film searches with Vite and Next.js | Apache License 2.0 | ✔ Allowed |
| components (app) | Component showcase application | Apache License 2.0 | ✔ Allowed |

## Important Notes

- intrface's main entry, `/react`, `/core` and `/parts` use neither systm nor pixl, and installing
  intrface installs neither: they are optional peer dependencies, needed only for `/indx`.
- The pixl icons (`@indxsearch/pixl`, a separate repository) are MIT, except the Indx and Observr
  marks, which stay Indx's, and other companies' logos, which stay their owners' trademarks.
- The licences cover the code, not the Indx name, logo or marks, nor the FunktionalGrotesk typeface,
  which is never part of these packages. See [TRADEMARKS.md](./TRADEMARKS.md).

Each package directory contains a `LICENSE` file with full terms.
