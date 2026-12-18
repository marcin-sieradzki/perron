# @mylder/perron

Perron is the design system of Mylder, a live map of Copenhagen's buses, S-tog, metro and regional trains. This package holds all of it: the design tokens as CSS custom properties and TypeScript, the fonts, the icons and the Mylder mark, and the React components and patterns built on Base UI. The docs are at [perron.marcinsieradzki.com](https://perron.marcinsieradzki.com/).

```sh
npm install @mylder/perron
```

Load the stylesheet once at the app root. It brings the fonts, the tokens for both themes and for reduced motion, the typography classes and a few page defaults.

```ts
import '@mylder/perron/perron.css'
import { theme } from '@mylder/perron/tokens'
```

`@mylder/perron/tokens` is compiled JavaScript with its types: every token's value per theme, typed by name, `numeric` for the plain numbers, `modifiers` for reduced motion, and `cssVar(name)` for `var(--perron-…)`. The older path `@mylder/perron/tokens.ts` gives the same module.

Components come from the package's root and patterns, built from them for Mylder's screens, from `@mylder/perron/patterns`.

```tsx
import { Button } from '@mylder/perron'
import { DepartureRow } from '@mylder/perron/patterns'
```

Each component and pattern has its own path too, `@mylder/perron/<Name>` and `@mylder/perron/patterns/<Name>`. An import from it loads that one component's code and stylesheet, where an import from the root can bring every component's stylesheet with it, since a stylesheet import is a side effect no bundler drops.

```tsx
import { Button } from '@mylder/perron/Button'
import { DepartureRow } from '@mylder/perron/patterns/DepartureRow'
```

Read a token in CSS as `var(--perron-color-text-primary)`, and never copy a value. The theme follows the system's light or dark setting, light when it states none; set `data-theme="light"` or `data-theme="dark"` on `<html>` to force one. Set it there and not on an inner element: popups, dialogs and toasts render in a portal on `<body>`, where an inner element's theme doesn't reach. The icons and the mark are SVG files under `@mylder/perron/icons/` and `@mylder/perron/logos/`.

Wrap the app in `PerronProvider` to set the language of the words Perron's components show on their own, such as a dialog's close label: `en` (the default), `da`, `sv` or `nb`. It also groups the tooltips inside it, so once one is open the next opens at once.

```tsx
import { PerronProvider } from '@mylder/perron'

;<PerronProvider locale="da">{app}</PerronProvider>
```

`strings` overrides any of those words for the whole app, and a component's own `*Label` prop, such as `closeLabel`, still wins on its instance. `dictionaries` adds a language Perron lacks: one dictionary of every owned string, typed by `OwnedStrings`, under its language tag, which `locale` can then name. A release that adds an owned string adds it to `OwnedStrings`, so TypeScript names each key to translate.

```tsx
import { PerronProvider, type OwnedStrings } from '@mylder/perron'

const de: OwnedStrings = { close: 'Schließen' /* …every other key */ }

;<PerronProvider locale="de" dictionaries={{ de }} strings={{ close: 'Fenster schließen' }}>
  {app}
</PerronProvider>
```

## Using Perron in Next.js and Vitest

Each component's built code imports its own stylesheet, and Perron's styles sit in cascade layers, `perron.base` for the page defaults and `perron.components` for the components, so any style of the app's that is in no layer wins over them. A library with layers of its own, such as Tailwind, wins over Perron when the app's first stylesheet orders `perron` first: `@layer perron, theme, base, components, utilities;`.

Next.js: load `@mylder/perron/perron.css` in the root layout. The components are client components (`'use client'`), so a server component imports them as they are, and Next.js takes a stylesheet a package imports. Import from each component's own path, or, to import from the root, let Next.js trim the barrel:

```ts
// next.config.ts
const config = { experimental: { optimizePackageImports: ['@mylder/perron'] } }
```

Vitest: Node can't import a stylesheet, so let Vitest run Perron through Vite, which can:

```ts
// vitest.config.ts
export default defineConfig({ test: { server: { deps: { inline: ['@mylder/perron'] } } } })
```

`@mylder/perron/tokens` is plain JavaScript and needs neither.

## Theme

The tokens follow the system's colour scheme until `data-theme` on `<html>` names a theme. Put `themeScript` in the document's `<head>`, ahead of the stylesheets, so a stored choice is set before the first paint, then read and change it with `useTheme()`. Outside React, `setTheme(choice)` stores a choice and `onThemeChange(callback)` reports the theme that renders whenever it changes, for what CSS can't theme, such as a map style.

```tsx
import { themeScript, useTheme } from '@mylder/perron'

// in <head>; in Next.js, give <html> suppressHydrationWarning
;<script dangerouslySetInnerHTML={{ __html: themeScript }} />

function ThemeToggle() {
  const { theme, setTheme } = useTheme() // theme: 'light' | 'dark'; choice: 'light' | 'dark' | 'system'
  return <button onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}>Theme</button>
}
```

## With another library

For CSS of your own, or a component library of another kind on Perron's tokens: `@mylder/perron/surfaces.css` has Surface's looks as classes (`perron-surface-raised`, `-inset`, `-glass`, `-opaque`), `@mylder/perron/media.css` the breakpoints as `@custom-media` queries (`--perron-below-phone`), and `@mylder/perron/stylelint` a stylelint config with Perron's token rules. The setup, from mapping a library's variables to cascade layers, is in [Other libraries](https://github.com/marcin-sieradzki/perron/blob/main/docs/other-libraries.md).

The rules for each foundation, and the source, are in the [Perron repository](https://github.com/marcin-sieradzki/perron).
