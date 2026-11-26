---
'@indxsearch/intrface': minor
---

New `SearchPagination`: numbered pages for the result list. Each page fetches only its own records, so moving between pages is quick, and the count and filters stay as they are. A new search, filter or sort goes back to the first page. Pages stop at 5,000 results, and the last page says so when there are more. `SearchResults` takes `loadMore={false}` for pages that use numbered pages instead of Load more. Without React, `setPage` and `pageCount` are in `@indxsearch/intrface/core`. The number beside each result is now its place in the whole list, counted from 1, so page 3 of 20 starts at 41.
