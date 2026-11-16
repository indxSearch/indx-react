---
"@indxsearch/intrface": minor
---

A value ticked from a `ValueFilterPanel`'s own search field is now reported to the dataset's statistics with the search the tick makes: the field, the value and what was typed, and whether the value came from the closest matches rather than an exact one. Statistics show it as a step of the visit in Journeys. `toggleFilter` takes the pick as an optional fourth argument for panels of your own. Nothing is sent for what is typed into a facet without a pick. Needs Indx server 6.0; an older server ignores it.
