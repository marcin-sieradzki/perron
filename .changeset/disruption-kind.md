---
'@mylder/perron': minor
---

`SeverityLabel` and `DisruptionCard` take the kind of disruption as `kind`, with the same five values (`delay`, `data`, `diversion`, `planned`, `notice`). `severity` still works and is deprecated: use `kind` instead; `kind` wins when both are given. Left out, the kind is `notice`, so a kind no one gave is never guessed. The roots carry `data-kind` beside `data-severity`, which stays, and `SeverityLabelKind` replaces `SeverityLabelSeverity`, kept as a deprecated alias. The `color.transit.severity.*` tokens are unchanged.
