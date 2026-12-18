---
'@mylder/perron': patch
---

Button and LinkButton draw their box, sizes, label, icons and ink colours from one shared stylesheet, the internal ButtonFace part's, so the two can't drift. Their classes, data attributes and look are unchanged.
