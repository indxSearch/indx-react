---
'@indxsearch/intrface': minor
---

A filter over tens of thousands of values, such as a film's cast or a shop's brands, no longer slows every search. With `valuesOnDemand`, ValueFilterPanel's values are not counted in the page's searches: the panel asks the server for its own, the commonest few in the current search and whatever the visitor types in its search field, counted in that search. What is ticked stays at the top. AutoFilters turns this on by itself for a text field with more values than it lists. `limit={0}`, or `shown: 0` in a display setting, lists no values before the visitor types: the panel is its search field and what is ticked. The console's Filter panels tab offers the same, as 0 values listed.
