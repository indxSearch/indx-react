---
"@indxsearch/intrface": minor
"@indxsearch/types": minor
---

A sort the visitor picks now orders the list by that field. Choose "Price: low to high" and the matching products come cheapest first, with exact matches above those found with a typo. Your boost rules and the reranker no longer decide the order before the field does; bury rules still apply, so sold-out items stay at the bottom.

For an order of your own that should stay inside relevance (among equally good matches, the newest first), pass `defaultSort={{ field, ascending }}` to `SearchProvider`. It is used until the visitor picks a sort and is not shown as their choice.

`RankingProxy` has `boostRules` and `buryRules`: send `false` to leave a dataset's stored rules out of one search.
