---
"@indxsearch/intrface": minor
---

`ValueFilterPanel` gets a search field at the top of the panel for a field with thousands of values: actors, authors, brands. What a visitor types is matched on the server with Indx's own matching, typos and word starts included, and the matching values are listed with their counts in the current search, the most first. Ticked values stay at the top, and when nothing in the results matches, the panel says whether other records hold it. `searchable` is `'auto'` by default, which shows the field from 50 values; set it to `true` or `false` to decide yourself, and `searchPlaceholder` to word it. Needs Indx server 6.0 (`facets/{field}/search`); against an older server the field matches among the values the panel holds.
