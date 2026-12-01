# intrface

**Search interfaces for Indx.** Search as you type with typo tolerance, filters whose counts follow every
keystroke, and the first page rendered on the server, in components that take your own look.

[Documentation](https://v6.docs.indx.co), [examples](./examples) and [intrface on npm](https://www.npmjs.com/package/@indxsearch/intrface).

![A film search built with intrface: a misspelled title still finds the film, then a search is narrowed by genre and release years](docs/images/intrface-demo.gif)

<sub>Films from [TMDB](https://www.themoviedb.org). This demo uses TMDB data but is not endorsed or certified by TMDB.</sub>

```tsx
import { SearchProvider, SearchInput, ValueFilterPanel, RangeFilterPanel, SearchResults, Highlight } from '@indxsearch/intrface';
import '@indxsearch/intrface/styles.css';

<SearchProvider url={url} preAuthenticatedToken={searchKey} team="my-team" dataset="films" allowEmptySearch>
  <SearchInput />
  <ValueFilterPanel field="genres" label="Genre" />
  <RangeFilterPanel field="year" label="Year" control="slider" />
  <SearchResults<Film> fields={['title', 'year']}>
    {(film, { result }) => <h3><Highlight result={result} field="title" /> {film.year}</h3>}
  </SearchResults>
</SearchProvider>
```

## Why intrface

- **Every keystroke searches.** Results and facet counts follow the visitor as they type, typos included,
  with no debounce to wait for.
- **Your look, or ours.** The components draw in a neutral look that takes your page's font and theme
  (shadcn's variables when they are there). Import from `@indxsearch/intrface/indx` for Indx's own look,
  or use the hooks and draw everything yourself.
- **Rendered on the server.** One call, `loadSearchState`, runs the first search in Next.js, Remix or any
  server, and the page arrives with its results.
- **The filters a catalogue needs.** Values, ranges with histograms, buckets, category menus with a
  breadcrumb, distance from a place, and several kinds of records in one search.
- **Search or ask.** A question typed into the search field can be answered by an assistant over your
  records, with its picks shown as the list.
- **Ready for agents.** AI agents can read and operate the search page through `@indxsearch/intrface/agent`.
- **Statistics built in.** Every search reaches your dataset's statistics in Indx, and a click is one call
  (`select()`) in your result template.
- **No framework required.** `@indxsearch/intrface/core` is the search with no React at all.

## Packages

| Package | What it is | Licence |
|---|---|---|
| [`@indxsearch/intrface`](./packages/indx-intrface) | The search interface: components, hooks and a framework-free core | Apache-2.0 |
| [`@indxsearch/types`](./packages/indx-types) | TypeScript types for the Indx HTTP API | Apache-2.0 |
| [`@indxsearch/systm`](./packages/indx-systm) | Indx's design system, which draws intrface's Indx look | Apache-2.0 |
| [`@indxsearch/pixl`](https://www.npmjs.com/package/@indxsearch/pixl) | Pixel icons (its own repository) | MIT, marks excepted |

```bash
npm install @indxsearch/intrface                                         # the neutral look
npm install @indxsearch/intrface @indxsearch/systm @indxsearch/pixl      # with Indx's look
```

intrface needs React 19 for its components, and an Indx server, 2.0 or later. The
[intrface README](./packages/indx-intrface/README.md) is the full guide: setup, every component, server
rendering, the looks, Search or ask, agents, and the API reference.

## Examples

- [`examples/vite-films`](./examples/vite-films): a film search in React with Vite
- [`examples/next-films`](./examples/next-films): the same in the Next.js App Router, with the first
  search on the server

Both search the films dataset that ships with Indx, 25,000 films from Wikidata. See
[examples/README.md](./examples/README.md) to run them.

## Licensing

intrface, systm and the types are open source under the Apache License 2.0: use them, change them and
style them as your own, in commercial work too. The licences cover the code, not the Indx name and
marks; see [TRADEMARKS.md](./TRADEMARKS.md). [LICENSES.md](./LICENSES.md) has the details per package.

## Working on intrface

```bash
npm install
npm run dev          # builds the packages on change, and runs the component workbench
```

- `packages/`: the three packages
- `examples/`: the two film searches
- `apps/components`: the workbench, every component in both looks over a mock server
- `apps/vanilla`: a search page on `@indxsearch/intrface/core` alone, the check that it needs no React

---

Built by [Indx](https://indx.co)
