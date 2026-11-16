---
"@indxsearch/intrface": minor
---

`useSearchOrAsk` says what each surface of Search or ask's offer should show, so a page drawing its own can follow the same rules: `door` (a quiet Ask in the field, wherever asking is allowed), `offerRow` (the row above the results, only when there is something to say: the early hint, the sure offer, or Thinking before a proactive answer), `offerKind` (what the sure offer can say: a question, what was asked about not being among the results, or a description to find matches for) and `enterAsks` (Enter asks on the sure offer only). `quick` and `askAnytime` are deprecated; the components move to the new fields in the next release.
