---
'@indxsearch/intrface': minor
---

AutoFilters lets you choose how each filter looks. A range is up to three layers: a histogram (now off unless you ask for it), the slider and the Min and Max inputs, so a range can be inputs only, a slider only, or a slider over its histogram. A list of values can be checkboxes, radio buttons or a grid of buttons, with how many are shown before "Show more", whether values stay listed when a search no longer holds them, a search field, and the counts. Set it per field with `display`, or for every range or list with `rangeDisplay` and `valueDisplay`. RangeFilterPanel takes `showInputs={false}` for a slider without Min and Max. `rangeControl="slider"` no longer adds the histogram: pass `rangeDisplay={{ histogram: true }}` to keep it.
