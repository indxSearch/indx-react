---
"@indxsearch/intrface": minor
---

Facet counts now follow typing instead of waiting for a pause. While the visitor types, one search for the counts alone is always on its way, and the next goes as soon as it lands, so the filter panels move with the text a round trip behind. The results never wait for it. `facetTiming="debounce"` on `SearchProvider` keeps the earlier behaviour, one search with facets once typing pauses, for a page that wants fewer requests.
