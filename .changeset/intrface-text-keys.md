---
"@indxsearch/intrface": minor
---

Records whose keys are text, such as SKUs or ISBNs, are looked up and reported by their key. Each result carries `key`, the key as the data writes it, beside `documentKey`, and selects, conversions and the assistant's picks are sent by it. `convertResult` takes the key as text as well as the number. A dataset with number keys works exactly as before. Needs Indx server 6.0.
