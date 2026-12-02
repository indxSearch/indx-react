---
"@indxsearch/intrface": patch
---

A filter panel with `valuesOnDemand` on a field that is not Facetable no longer asks the server for the field's values. Each search used to add a request the server refused with a 400.
