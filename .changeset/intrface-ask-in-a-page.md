---
"@indxsearch/intrface": patch
---

Search or ask fits the page it is on. The number beside a result now sits just left of its text whatever padding the page gives the rows (`--result-row-padding`), where a page's own padding could put it under the text, and `SearchResults` takes `showIndex={false}` to leave it out. The assistant's column in `SearchOrAsk` follows the filter panels' look (`--filter-panel-background`, `--filter-panel-radius`, `--filter-panel-padding`), so on a page that restyles them it no longer shows as a dark block beside them. `SearchOrAsk`'s height for the assistant is `--search-or-ask-min-height` (600px by default), for a page that shows it smaller.
