---
'@indxsearch/intrface': minor
---

Search pages can render on the server. `loadSearchState` from `@indxsearch/intrface/core` opens the dataset and runs the search the page's address asks for, on any server that runs JavaScript: Next.js, Remix, Astro, Express or a worker. Hand its result to `<SearchProvider serverState={state}>`, and the first HTML already holds the results, the filters and their counts, which suits category pages and search engines. In the browser the page takes over without fetching anything again, until the visitor types or ticks. Pass `highlight: true` when the page shows Highlights, so their marks come with it.

```tsx
// app/search/page.tsx, a Next.js server component
import { loadSearchState, routeFromParams } from '@indxsearch/intrface/core';
import { Search } from './Search'; // a client component with <SearchProvider serverState={state} routing>

export default async function Page({ searchParams }) {
  const state = await loadSearchState({
    url: process.env.INDX_URL, team: 'shop', dataset: 'products',
    preAuthenticatedToken: process.env.INDX_SEARCH_KEY, allowEmptySearch: true,
    route: routeFromParams(new URLSearchParams(await searchParams)),
  });
  return <Search state={state} />;
}
```

The entries with components are marked as client modules, so Next.js's App Router can render them from a server component; `/core` is not, so the server can call it.
