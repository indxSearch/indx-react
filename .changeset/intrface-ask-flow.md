---
"@indxsearch/intrface": minor
---

New `useAskFlow`: what happens on a search page around Search or ask's answer, in one hook. Asking turns the page to the answer, and the page waits for the assistant, then for your search with the filters it read, until the list has settled, so the question's own list does not flash first. Typing hands the field back to the search, a proactive start leaves the page as the visitor has it, and Clear takes off an order the assistant put on. Spread `inputProps` on `SearchInput` and `panelProps` on `AskPanel`. `SearchInput` gains `onClear`.
