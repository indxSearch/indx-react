---
'@indxsearch/intrface': minor
---

AutoFilters puts a list of numbers in their own order: decades read 1970, 1980, 1990 rather than by how many records each holds. Text lists still show the values with the most records first. On a field where each record holds one value, such as a decade or a country, ticking two values now finds records with either of them. A field that holds several values per record, such as genres, still finds records with every value ticked. Three new display settings change this per field, or for every list with `valueDisplay`: `sort` ('count', 'alphabetical' or 'numeric'), `match` ('all' or 'any') and `keepOrder`, which keeps the values in the order they first came in. The category menu takes `sort: 'alphabetical'`. A switch panel now starts folded when it is set to. The same settings are in the console's Filter panels tab.
