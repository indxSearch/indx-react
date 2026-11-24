---
"@indxsearch/intrface": minor
---

Search or ask's offer has two surfaces, each with one job. `SearchInput`'s Ask is the door: a quiet button wherever the dataset's mode allows asking, with the same words every time. The new `AskOffer`, a row for above the results, appears only when there is something to say: the sure offer, an early hint, or Thinking before a proactive answer. It no longer repeats what was typed, and the sure offer says what the judge read: a question, something not among the results, or a description to explore. Its words are yours through `words`, which is given what the row is about to say. Enter now asks on the sure offer only and otherwise searches, in every mode. `askOffer="door"` is for a page that draws `AskOffer`; `askOffer="below"` and `QuickAnswer` are deprecated.
