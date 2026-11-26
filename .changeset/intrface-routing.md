---
'@indxsearch/intrface': minor
---

The search in the address: with `routing` on `SearchProvider`, the text, filters, order and page are kept in the page's URL, as `?q=shoes&f.brand=Nike&r.price=50..150&sort=-rating&page=2`. Back and Forward step through searches, a reload keeps the visitor's place, and a link opens the same search. Typing is one step in the history, not one per letter, and the page's own parameters are left alone. Without React, `connectRouting(search)` does the same, and a page with its own router uses `routeOf`, `routeToParams`, `routeFromParams` and `applyRoute`.
