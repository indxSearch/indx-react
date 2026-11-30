---
'@indxsearch/intrface': minor
---

One result per product. `<SearchProvider distinct="group_id">` shows the best match of each value of a field, so a shoe in ten sizes is one card rather than ten, or a book in four editions is one title. The order is the search's own, and pages never repeat a group. The field needs a role in the dataset (filterable, facetable, sortable or searched) and one value per record. Make it facetable too, and intrface counts the products beside each search, without slowing the results: the page numbers and Load more then go by products, with no empty pages at the end, and `resultCount(state)` gives a page its own line ("312 products", or "1,000+" past a thousand). The filter counts still count every record.
