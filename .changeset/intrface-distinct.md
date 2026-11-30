---
'@indxsearch/intrface': minor
---

One result per product. `<SearchProvider distinct="group_id">` shows the best match of each value of a field, so a shoe in ten sizes is one card rather than ten, or a book in four editions is one title. The order is the search's own, and pages never repeat a group. The field needs a role in the dataset (filterable, facetable, sortable or searched) and one value per record. The count and the filter counts still count every record.
