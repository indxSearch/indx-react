---
"@indxsearch/intrface": minor
---

`SearchOrAsk` gets two more layouts, and `global` is now the default. In `global`, one field searches or asks, with Search and Ask beside it: asking turns the page into the answer, with what the assistant found beside it, and the same field asks the follow-ups. It never starts an answer on its own. In `picks`, the layout for proactive, the answer's picks take the filters' place beside it, and an answer the page started is a card until the visitor asks on. New parts for layouts of your own: `AskPicksList`; `AskPanel`'s `variant="card"` and a handle with `followUp(text)`; and `useSearchOrAsk({ proactive: false })`.
