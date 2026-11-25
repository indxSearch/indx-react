---
"@indxsearch/intrface": minor
---

New bindings for a search page built from components of your own: `useSearchTextBinding()`, `useFacetBinding(field)`, `useRangeBinding(field)`, `useSortBinding()` and `useResultsBinding(title)` each give a controlled component the search as a `value`, an `onValueChange` and its choices as `items`, so UI SDK's, Base UI's or Radix's components search, filter and sort as intrface's own parts do. With UI SDK's components inside `SearchAgent`, agents can use them too.
