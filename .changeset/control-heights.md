---
'@mylder/perron': minor
---

One control-height scale, `size.control-height.sm` (32 px), `md` (36 px) and `lg` (40 px), sets the height of every control, so a Button, an IconButton, a SegmentedControl, a chip and a field in one row line up. `size.button`, `size.button-sm`, `size.input`, `size.control` and `size.segment` stay as deprecated aliases of a step; each one's description says what to use instead (`docs/renames.md`). Heights move to the scale: a medium Button stays 36 px, a small one goes from 30 to 32 px, an IconButton, a toolbar button and a highlight chip from 34 to 36 px, fields from 38 to 36 px, a SegmentedControl's track from 40 to 36 px, and a filter chip, the close button and NumberField's steppers from 34 to 32 px. IconButton's `size` now sets its box, as Button's does, and gains `small`: `large` keeps its 18 px icon in a 40 px square, where the square was 34 px, so a top bar holding one is 48 px tall rather than 46.
