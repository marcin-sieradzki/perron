---
'@mylder/perron': minor
---

`Button` takes the chips' toggle props: `defaultSelected` makes it a toggle that keeps its own state, and `onSelectedChange(event, selected, details)` reports each press that turns a toggle on or off, with `details.cancel()` to keep an uncontrolled one as it was. `selected` works as before, and a button given neither stays a plain button with no `aria-pressed`.
