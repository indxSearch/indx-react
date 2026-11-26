---
'@indxsearch/intrface': minor
---

New `@indxsearch/intrface/core`: the search without React. `createSearch` holds what a search page holds, the text, the filters, the order and the results, and knows when to search and which answer to keep, so you can build an Indx search in Vue, Svelte or a plain page and get the same behaviour intrface's components have. Subscribe to it, render its snapshot, and call its actions. It imports no React and no styles. `SearchProvider` now runs on it, and nothing changes for a React page.
