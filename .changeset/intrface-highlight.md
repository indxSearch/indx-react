---
'@indxsearch/intrface': minor
---

Results can show the words of the search marked. `<Highlight result={result} field="title" />` in a result template marks each word the search found whole, or as the start of a longer word, in the field it was found in: "Toy" in Toy Story, "Melk" in Melkesjokolade. Accents and letters such as æ and ø are matched as the search matches them. A page with a Highlight asks the server how each word was found; a page without one asks for nothing extra. Words found within a typo, as part of a compound or by a synonym are not marked yet. In both looks, and `useHighlight` gives the parts for a page that draws its own marks.
