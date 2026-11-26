---
'@indxsearch/intrface': minor
---

`SearchPerPage` lets visitors choose how many results a page holds (10, 20 or 50 by default, plus your own `maxResults`). A choice searches again from the first page, `SearchResults` with `loadMore={false}` shows a page at the chosen size, and with `routing` the address keeps it as `per=20`. Without React, `state.pageSize` holds the choice and `defaultPageSize` the search's own size.
