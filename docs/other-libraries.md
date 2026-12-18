# Other libraries

An app can draw its controls with another component library, often a headless one, and still look like Perron: the library keeps its behaviour and reads Perron's tokens for its look. This page is the setup. It assumes the library styles itself through CSS variables or classes the app writes; a library that bakes its colours into JavaScript needs a theme object filled from `@mylder/perron/tokens.ts` instead.

## Load the tokens

Import `@mylder/perron/perron.css` once at the app root. It brings the fonts, every token as a `--perron-*` custom property on `:root` in both themes, the typography classes and a few page defaults. Read a token as `var(--perron-color-text-primary)`, and never copy its value.

## Theme on `<html>`

The semantic tokens carry both themes. They follow the system's colour scheme until `data-theme="light"` or `data-theme="dark"` on `<html>` names one, so the theme lives in one attribute and nothing else switches it.

- Put `themeScript` from `@mylder/perron` in the document's `<head>`, ahead of the stylesheets. It sets the stored choice on `<html>` before the first paint, so a dark page never flashes light. In Next.js: `<script dangerouslySetInnerHTML={{ __html: themeScript }} />`, with `suppressHydrationWarning` on `<html>`.
- A toggle reads and sets the choice with `useTheme()`: `theme` is the theme that renders, `choice` is `'light'`, `'dark'` or `'system'`, and `setTheme(choice)` stores it and applies it. Outside React, `setTheme` and `themeChoice()` do the same.
- What CSS can't theme, such as a map style or a canvas, follows `onThemeChange(callback)`, which reports the theme that renders whenever it changes, whether from a choice or from the system. It returns what stops it.
- Turn the library's own theme switch off, or point it at the same attribute: a dark-mode class or provider of its own would disagree with the tokens whenever the system decides.

## Map the library's variables

Set the library's variables to Perron's tokens once, on `:root`. A token switches with the theme, so the variables switch with it, and the library needs no dark rules of its own. A typical mapping:

| The library's variable for | Perron token                                                    |
| -------------------------- | --------------------------------------------------------------- |
| Page background            | `color.surface.default`                                         |
| Card or input background   | `color.surface.raised`                                          |
| Muted or inset background  | `color.surface.inset`                                           |
| Popup or menu background   | `color.surface.overlay`, with `shadow.panel`                    |
| Text                       | `color.text.primary`, `color.text.secondary` for the quiet text |
| Disabled or placeholder    | `color.text.tertiary`                                           |
| Border                     | `color.border.subtle`; a control's edge `color.border.control`  |
| Focus ring                 | `color.border.focus`, `focus.width`, `focus.offset`             |
| Primary or accent fill     | `color.surface.brand`, its text `color.text.on-color.dark`      |
| Hover and selected rows    | `color.surface.hover`, `color.surface.selected`                 |
| Danger                     | `color.text.danger`, `color.surface.danger`                     |
| Radius                     | `radius.md`, `radius.lg` for popups                             |
| Font                       | `typography.body`, `font.family.body`                           |
| Overlay z-index            | `z-index.dialog`                                                |

```css
:root {
  --library-background: var(--perron-color-surface-default);
  --library-foreground: var(--perron-color-text-primary);
  --library-accent: var(--perron-color-surface-brand);
  --library-border: var(--perron-color-border-subtle);
  --library-radius: var(--perron-radius-md);
}
```

The names on the left are the library's; its docs list them. Pick each token by its job in [Semantic colours](foundations/semantic-colours.md), not by how close its colour looks.

## Put the library in a cascade layer

Import the library's stylesheet into a cascade layer, and keep the app's own rules after it: a rule in a later layer, or in no layer, beats any rule in an earlier one whatever its specificity, so the app's token rules win without `!important` or longer selectors.

```css
@layer library, app;
@import 'the-library/styles.css' layer(library);

@layer app {
  .menu-item[data-highlighted] {
    background-color: var(--perron-color-surface-hover);
  }
}
```

Custom properties are values, not rules, so the tokens reach every layer however it is ordered.

## Surfaces

A panel or popup the library renders takes Perron's surface looks as classes from `@mylder/perron/surfaces.css`: `perron-surface-raised`, `perron-surface-inset`, `perron-surface-glass` and `perron-surface-opaque`, each the same as the Surface component's variant of that name. The glass needs `backdrop-filter`; the opaque one is for a panel full of text on a phone.

## Breakpoints

A media query can't read a token. Import `@mylder/perron/media.css` and write `@media (--perron-below-phone)` or `@media (--perron-from-tablet)`, compiled by the app's CSS build with Lightning CSS's `customMedia` draft or `postcss-custom-media`. In script, `numeric['breakpoint.phone']` from `@mylder/perron/tokens.ts` is the same width in pixels. See [Layout](foundations/layout.md#breakpoints).

## Lint the CSS

`@mylder/perron/stylelint` is a stylelint config with the rules Perron holds its own CSS to: no raw length, duration or colour, a `var(--perron-…)` with no fallback, and only names a token defines. Install `stylelint` and extend it:

```js
// stylelint.config.js
export default { extends: ['@mylder/perron/stylelint'] }
```

A query's width may stay in pixels when the build can't compile `@custom-media`. A value no token holds, such as a full-height layout's `100dvh`, takes a `/* stylelint-disable-next-line unit-disallowed-list */` with its reason.
