---
'@indxsearch/intrface': minor
---

New `HierarchicalFilterPanel`: a category menu over one field per level, like InstantSearch's hierarchical menu. Choosing a category filters the search to it and opens its children; choosing it again goes back to its parent. Every level along the way keeps its other categories with their counts, so visitors can move sideways as well as down. Each level can hold its own name, or the whole path with a `separator` such as `" > "`. Taking a level away in the active filters takes the levels below it too. The search behind it is in `@indxsearch/intrface/core` as `setHierarchy`, so it works without React as well.
