---
'@indxsearch/intrface': minor
---

`AutoFilters` builds the filter column from the dataset: a list for text, a range for numbers, a switch for true and false, and the category menu for the levels you name. Fields that cannot be a useful filter (one value, or hundreds of titles) are left out, and names are made readable from the field names until you give your own with `labels`. The panels stay when a search comes back without facets. `planFilters` and `fieldLabel` in `@indxsearch/intrface/core` give the same plan to pages that draw their own panels. Where the dataset's owner has set its filters in the console (names, order, panels, what is shown), `AutoFilters` shows those instead.
