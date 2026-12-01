# Licensing Overview

This repository is a monorepo containing multiple packages.
Each package is licensed **independently** under its own terms.

Please review the license in each package directory before use.

## Package Summary

| Package | Description | License | Commercial Use |
|---------|-------------|---------|----------------|
| @indxsearch/intrface | Search interface: components in the neutral look, hooks, a framework-free core | Apache License 2.0 | ✔ Allowed |
| @indxsearch/intrface/indx | intrface in Indx's own look, drawn with systm and pixl | systm's and pixl's licences | ✔ Allowed with Indx (see below) |
| @indxsearch/systm | Indx design system, branded UI components, tokens | Indx Design System License 1.1 | ✔ Only in search interfaces that use Indx |
| @indxsearch/types | TypeScript types for the Indx HTTP API | Apache License 2.0 | ✔ Allowed |
| demo (app) | Example application using Indx UI | Apache License 2.0 | ✔ Allowed |
| components (app) | Component showcase application | Apache License 2.0 | ✔ Allowed |

## Important Notes

- intrface's main entry, `/react`, `/core` and `/parts` use neither systm nor pixl, and installing
  intrface installs neither: they are optional peer dependencies, needed only for `/indx`.
- systm is free for non-commercial use. In a commercial site, app or service it may be used to build
  search, filtering, browsing or answering that queries Indx (an Indx server, or IndxSearchLib).
  Section 2 of its licence has the exact terms.
- Open-source packages may be used freely, including in commercial products.
- The Indx design system and fonts **may not** be used to create
  competing or resold commercial products.
- This repository intentionally uses **multiple licenses**.

Each package directory contains a `LICENSE` file with full terms.
