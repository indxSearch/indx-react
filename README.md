# intrface

**Search interfaces for Indx.** Everything you need to add full-text search, faceted filtering, and dynamic results to your React application.

 **[View live demo here](https://www.indx.co)** and **[View all components here](https://indx-components.vercel.app)**

![A film search built with intrface: a misspelled title still finds the film, then a search is narrowed by genre and release years](docs/images/intrface-demo.gif)

<sub>23,000 films from [TMDB](https://www.themoviedb.org), searched with the components below. Film data and posters from TMDB; this demo uses TMDB data but is not endorsed or certified by TMDB.</sub>

```typescript
<SearchProvider url={url} preAuthenticatedToken={token} team="my-team" dataset="products">
  <SearchInput />

  <ValueFilterPanel field="category" label="Category" />
  <RangeFilterPanel field="price" label="Price" expectedMin={0} expectedMax={1000} />

  <SearchResults fields={['name', 'price']} resultsPerPage={20}>
    {(item) => <ProductCard {...item} />}
  </SearchResults>
</SearchProvider>
```

## Why intrface?

- **Just Works** - Drop in components, connect to your Indx server, done
- **Real-time Facets** - Dynamic filter counts that update as users search
- **Fuzzy Search** - Handles typos and finds relevant results automatically
- **Fully Customizable** - Use our styles or bring your own
- **Type Safe** - Built with TypeScript for great DX

## Features

### Core Search
- Full-text search with typo tolerance
- Debounced search (optimized performance)
- Empty search support (browse all results)
- Custom result rendering

![A film search for "intersetllar", two letters swapped: Interstellar is the first result, with its poster, year, rating, genres and cast](docs/images/intrface-fuzzy.png)

### Filtering
- **Value Filters** - Checkbox or button-style facets with counts
- **Range Filters** - Numeric sliders for prices, dates, etc.
- **Active Filters** - Chip-based display of applied filters
- **Sort Options** - Configurable sorting with radio or dropdown

![The search "space" narrowed to Science Fiction from 1970 to 1999: both filters shown as chips under Active filters, genre buttons with counts for what is left, and an Actors filter with checkboxes](docs/images/intrface-filters.png)

### Developer Experience
- Bearer-token authentication
- Comprehensive error messages with fix suggestions
- TypeScript support with full type safety
- React 19 compatible

---

**📖 [README →](./packages/indx-intrface/README.md)**

Complete API reference, examples, authentication methods, troubleshooting, and more.

---

## Part of the Indx Search Ecosystem

This library is designed to work with the **Indx Search** platform:

- **[Indx](https://github.com/indxSearch/Indx)** - Fast search server with fuzzy matching, facets, and aggregations
- **[IndxSearchLib](https://www.nuget.org/packages/IndxSearchLib)** - The embedded C# search engine the server is built on
- **intrface** (this repo) - search interfaces: React components, hooks and a framework-free core, with the systm design system and the API types

**Compatibility:** This version targets **Indx v2** (powered by **IndxSearchLib v5**).

## Repository Structure

This is a monorepo containing multiple packages:

| Package | Description | License | npm |
|---------|-------------|---------|-----|
| **[@indxsearch/intrface](./packages/indx-intrface)** | Search UI components (featured above) | Apache-2.0 | `npm i @indxsearch/intrface` |
| **[@indxsearch/systm](./packages/indx-systm)** | Design system with tokens, UI components, patterns, cursors | [Custom¹](#licensing) | `npm i @indxsearch/systm` |
| **[@indxsearch/types](./packages/indx-types)** | TypeScript types for Indx v2 | Apache-2.0 | `npm i @indxsearch/types` |
| **[@indxsearch/pixl](https://www.npmjs.com/package/@indxsearch/pixl)** | Icon library (separate package) | Custom | `npm i @indxsearch/pixl` |

**¹ See [Licensing](#licensing) below**

## Licensing

This repository uses **multiple licenses**:

- **@indxsearch/intrface** - Apache License 2.0
  - ✅ Free for commercial use
  - ✅ Modify and redistribute
  - ✅ Use in your products

- **@indxsearch/systm** - Indx Design System License
  - ✅ Free for non-commercial use
  - ✅ Personal projects, education, open source
  - ❌ Cannot resell or use in competing commercial products

**See [LICENSES.md](./LICENSES.md) for full details.**

## Examples

- **[`examples/vite-films`](./examples/vite-films)** - a film search in React with Vite
- **[`examples/next-films`](./examples/next-films)** - the same in the Next.js App Router, rendered on the server

Both search the films dataset that ships with Indx. See [examples/README.md](./examples/README.md).

`apps/components` is the design workbench where every component is shown in both looks.

Run locally:
```bash
npm install
npm run dev
```

## Additional Resources

- **[Getting Started Guide](./GETTING_STARTED.md)** - Step-by-step tutorial for first-time setup
- **[API Guide](./INDX_API_GUIDE.md)** - Indx server API documentation

---

**Built by [Indx Search](https://indx.co)** • [Documentation](https://docs.indx.co) • [GitHub](https://github.com/indxSearch)
