---
'@indxsearch/intrface': minor
---

Sections: one search field over several kinds of records. Put `<SearchSection>` parts inside `<SearchSections>`, each with a name, a heading and a filter that makes it (`type = "guide"`), and every keystroke asks all of them in one request. Each section lists its few best with its count, and shows "See all" when it holds more. A section with nothing steps aside, and `empty` shows when none has anything. Results sit as rows, a grid of cards (`layout="grid"`) or chips (`layout="chips"`), and the arrow keys move through every section's results. The page's own search stays the visitor's search in the statistics. In both looks, with `useSearchSection` for a page that draws its own.
