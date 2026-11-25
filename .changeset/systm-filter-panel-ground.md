---
"@indxsearch/systm": patch
---

`FilterPanelBase` takes its background, padding, radius, the gap below it and an optional divider from CSS custom properties (`--filter-panel-background`, `--filter-panel-padding`, `--filter-panel-radius`, `--filter-panel-gap`, `--filter-panel-divider`), so a layout can draw filter panels as sections on a plain page rather than cards. Unset, they look as before.
