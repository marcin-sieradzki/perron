---
'@mylder/perron': minor
---

Theme switching ships with the package: `themeScript` sets a stored choice on `<html>` before the first paint, `useTheme()` gives the theme that renders, the stored choice and its setter, and `setTheme`, `themeChoice`, `resolvedTheme` and `onThemeChange` do the same outside React. With no choice the tokens follow the system's colour scheme, as before. For an app's own CSS or another component library on Perron's tokens: `@mylder/perron/surfaces.css` has Surface's four looks as `perron-surface-*` classes, `@mylder/perron/media.css` the breakpoint tokens as `@custom-media` queries (`--perron-below-phone`, `--perron-from-phone` and so on), and `@mylder/perron/stylelint` a stylelint config with Perron's token rules: no raw length, duration or colour, no `var()` fallback, and only `--perron-*` names a token defines. `stylelint` is an optional peer dependency. The new Other libraries guide covers the setup.
