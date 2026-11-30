---
'@indxsearch/intrface': minor
---

Snippets of long texts. `<Snippet result={result} field="description" />` shows about 30 words of a long field, cut where the search's words sit closest together, with them marked as `Highlight` marks them and "…" where the text is cut. It starts at a sentence when one starts nearby, and shows the text's beginning when nothing in it matched. `words` sets the length. In both looks, with `useSnippet` for a page that draws its own, and `snippetParts` in `/core`.
