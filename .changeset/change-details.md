---
'@mylder/perron': minor
---

`MapControls`' `onPausedChange` and `onTiltedChange`, `VehicleTable`'s `onSortChange` and `SearchField`'s `onItemSelect` pass a `details` argument last, as `Sheet`'s `onSnapPointChange` and every `onChange` do: its `reason` (`'none'` for a press, `'item-press'` for a chosen suggestion) and the native `event`. For `onItemSelect`, `details.event` is the Enter key's `keydown` when Enter chose the item, and the click otherwise. The first two arguments are unchanged, so existing handlers keep working. The types are exported as `MapControlsChangeDetails`, `VehicleTableSortChangeDetails` and `SearchFieldItemSelectDetails`.
