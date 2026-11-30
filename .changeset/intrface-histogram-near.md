---
'@indxsearch/intrface': minor
---

Two new filter panels.

`HistogramFilterPanel` shows a number field as at most ten bars with their counts. A click on a bar filters to it and splits it into bars again: 50 years, then 5, then single years. A trail leads back up, and two boxes take a range typed by hand. The levels come from the numbers, so there is nothing to set up. Set `order="descending"` for newest first, `format` for its own words, `most` for fewer bars. The field must be filterable and facetable.

`NearFilterPanel` keeps the records within a distance of a point: the visitor's own location ("Near me", asked for only when clicked) or one of the page's `places`, with a choice of `distances`. The field holds a `latitude` and a `longitude`, both filterable. The filter stays while the visitor types. Once a point is chosen the panel draws the circle with the page's results as dots, those inside it filled. Give it an `outline` of your area, the water as rings of coordinates and a few place names, and it draws that underneath. `useDistance(result, field)` and `formatDistance` show how far each result is.
