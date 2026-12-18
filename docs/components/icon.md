# Icon

One of Perron's icons, drawn inline in the colour of the text around it at an `icon.size` token, decorative unless it has a label.

<!-- run notes -->

Made with the design deferred (`docs/adr/0010-unattended-runs-with-design-deferred.md`), from [Icons](../foundations/icons.md), the files in `packages/perron/icons/` and their manifest, `packages/perron/icons/icons.json`. Icon draws no new artwork: each icon is its file, unchanged but for what every file shares, which Icon sets once on its `<svg>`. Until now a caller drew an icon by copying its file's paths, or by masking the file in CSS; Icon replaces both.

## When to use

Use Icon to show one of Perron's icons beside words, or inside a control that names itself, such as a button's `startIcon` or a chip, so the icon is the file in `icons/` at its size and in the text's colour.

| Use instead                    | When                                                                                       |
| ------------------------------ | ------------------------------------------------------------------------------------------ |
| [IconButton](icon-button.md)   | The icon is a button on its own: IconButton gives it a name, a target and its pressed look |
| [StationIcon](station-icon.md) | The mark stands for a stop, in its line's colour, beside the stop's name                   |

## Anatomy

Penpot page `Components/Icon`, not drawn yet: the design is deferred, and each icon's drawing is its file. Family: none. Shared parts: none.

| Part (Penpot layer) | What it is                                                                                                   | Base UI part                             | Class     | `slotProps` key |
| ------------------- | ------------------------------------------------------------------------------------------------------------ | ---------------------------------------- | --------- | --------------- |
| `root`              | An inline `<svg>` on the icon's own grid, its `viewBox`, stroke and shapes from the icon's file (`icons.ts`) | none: an `<svg>` rendered by `useRender` | `pn-Icon` | none            |

The drawings are `packages/perron/src/components/Icon/icons.ts`, generated from the files and `icons.json` by Icon's unit test, which fails while the two differ (CR-1). `IconName`, the type of `name`, is the union of the names `icons.json` lists, so a new file joins the type the moment its entry does.

## Base UI parts

Icon imports no Base UI component: the registry gives it no `baseUiParts`, and Base UI draws no icons. It uses two Base UI utilities, at the version pinned in `package.json`: `useRender` (`@base-ui/react/use-render`) for the root, which gives it the contract's `render` prop, and `mergeProps` (`@base-ui/react/merge-props`).

| Base UI part                     | Renders | Perron sets                                                                                                                                                                                                                                              | Passed through                                                           |
| -------------------------------- | ------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| `useRender` (a hook, not a part) | `<svg>` | `defaultTagName: 'svg'`; `className` (`pn-Icon` first, then the caller's); `data-size`; the icon's `viewBox`, stroke width and shapes; `fill`, `stroke`, the round caps and joins; `focusable`; `aria-hidden`, or `role` and `aria-label` with a `label` | `render`, `ref`, `className`, `style` and the `<svg>`'s other attributes |

Base UI already does: swapping the root element for the one `render` gives, merging the caller's `ref` with the element's, and merging event handlers, `className` and `style` through `mergeProps`.

## Props

In MUI's layout. Icon takes no `children`: it draws its own shapes. It has no `slotProps`, since it has no inner part.

| Name        | Type                             | Default                         | Base UI prop | Description                                                                                                                                                                                                                     |
| ----------- | -------------------------------- | ------------------------------- | ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `name`      | `IconName`                       |                                 | none         | Which icon to draw: the name of its file in `icons/`, as `icons.json` lists it                                                                                                                                                  |
| `size`      | `'small' \| 'medium' \| 'large'` | The icon's own, from icons.json | none         | The icon's size, an `icon.size` token: `small` (13 px) beside label and caption text, `medium` (16 px) inside controls, `large` (18 px) in top bar buttons. Left out, the size the icon is drawn for, as `icons.json` gives it. |
| `label`     | `string`                         |                                 | none         | What the icon says when it stands alone and nothing beside it says it. Given, the icon is an image named by it; left out, the icon is decorative and hidden from screen readers.                                                |
| `render`    | Base UI's `render`               |                                 | inherited    | Allows you to replace the component's HTML element with a different tag, or compose it with another component. Accepts a `ReactElement` or a function that returns the element to render.                                       |
| `className` | `string`                         |                                 | none         | Merged after `pn-Icon` on the root                                                                                                                                                                                              |
| `style`     | `CSSProperties`                  |                                 | none         | Reaches the root                                                                                                                                                                                                                |
| `ref`       | `Ref<SVGSVGElement>`             |                                 | none         | Reaches the root                                                                                                                                                                                                                |

`name` is the contract's form-field name everywhere else, a `string` a form submits. Here it names the icon, as a file is named, and its type is the union of the files' names, so the code excuses the `props` rule on that member. `size` has no fixed default: an icon is drawn on the grid of its own step, and [Icons](../foundations/icons.md#sizes) keeps it there, so left out it takes the size its drawing is for, and `data-size` always carries the size it renders at.

## Tokens

Icon is not interactive, so its only design state is rest. Its colour is `currentColor`, the text's around it, as [Icons](../foundations/icons.md#style) says: no token sets it here.

| Part   | State                 | Property                    | Token                                                |
| ------ | --------------------- | --------------------------- | ---------------------------------------------------- |
| `root` | rest                  | `display`                   | none: `inline-block`                                 |
| `root` | rest                  | `flex`                      | none: `none`, so it never shrinks in a row           |
| `root` | rest                  | `vertical-align`            | none: `middle`, so it sits centred on a line of text |
| `root` | rest                  | `inline-size`, `block-size` | `--perron-icon-size`, the one set below              |
| `root` | rest, `size='small'`  | `--perron-icon-size`        | `icon.size.325`                                      |
| `root` | rest, `size='medium'` | `--perron-icon-size`        | `icon.size.400`                                      |
| `root` | rest, `size='large'`  | `--perron-icon-size`        | `icon.size.450`                                      |
| `root` | rest                  | `stroke`                    | none: `currentColor`, an attribute from the file     |

## Keyboard and ARIA

No Base UI part, so nothing from Base UI here. Icon takes no focus and no keys.

| Key  | Does                                                  | From   |
| ---- | ----------------------------------------------------- | ------ |
| None | The icon takes no focus and no keys; Tab passes it by | Perron |

| Element              | Role                               | Accessible name from             | States announced |
| -------------------- | ---------------------------------- | -------------------------------- | ---------------- |
| `root`               | None: `aria-hidden="true"`, hidden | None: the words beside it say it | None             |
| `root`, with `label` | `img`                              | `aria-label`, the `label`        | None             |

What axe won't catch, from the contract, each with how this component meets it:

- [ ] Everything the eye is told, the ear is told, for every shape each prop accepts: a decorative icon sits beside words that say it; an icon alone takes a `label`, which names it as an image
- [ ] Every landmark and named region has an accessible name: none here, an icon is not a region
- [ ] Every default label can be overridden: none, Icon owns no words; its `label` is the caller's
- [ ] Every shape the type accepts renders, in every variant: every name `icons.json` lists, at each size, decorative and labelled: the `AllIcons`, `Sizes` and `Labelled` stories, and the unit test draws each name
- [ ] A hidden copy kept for animation is `aria-hidden`, and a collapsed region is `inert`: none here, nothing animates
- [ ] Native semantics first: an `<svg>`, hidden, or `role="img"` with `aria-label`, the pattern for an inline SVG image
- [ ] Focus moves in reading order and returns on close: nothing takes focus; `focusable="false"` keeps old browsers from stopping on it
- [ ] Every target is at least `size.target-min` square: none here, an icon is no target; a button that holds one is the target
- [ ] Loops stop when the system asks for less motion: none here, nothing moves

## Owned strings

No owned strings: Icon shows no words, and its `label` comes from the caller.

## Component rules

- **CR-1.** `icons.ts` is generated, never written by hand: `Icon.test.tsx` writes it from every file in `packages/perron/icons/`, in `icons.json`'s order, and fails while the file on disk differs from it or while a file and the manifest disagree. A new or changed icon file is in Icon, and in `IconName`, once `npx vitest run --project unit packages/perron/src/components/Icon -u` writes it again. A file whose root differs from the others' `fill="none"`, `stroke="currentColor"` and round caps and joins, or that draws an element other than `path`, `circle` or `rect`, fails the generation rather than drawing wrongly.
- **CR-2.** The `<svg>` is the file's, unchanged but for its `width`, `height` and `xmlns`: its `viewBox` is the icon's grid, its stroke width the file's, its shapes the file's in order with their own attributes, such as a filled dot's `fill="currentColor"`. The CSS sizes it, never a `width` attribute.
- **CR-3.** Decorative by default: `aria-hidden="true"` and `focusable="false"`, with no role and no name. A non-empty `label` makes it `role="img"` with `aria-label`, and drops `aria-hidden`; an empty `label` is none.
- **CR-4.** `data-size` is always set, to `size` or, left out, the size `icons.json` gives the icon (`icon.size.325` is `small`, `icon.size.400` `medium`, `icon.size.450` `large`), and the matching rule sets `--perron-icon-size` on the icon itself, so the size of the element around it does not reach it. A larger icon is a new drawing, not a scaled one ([Icons](../foundations/icons.md#sizes)): pick a `size` other than the drawing's only where the icon sits among icons of that size.
- **CR-5.** The rest props come first, so the class, `data-size`, the drawing, `focusable` and the name or hiding win over the caller's; `className` joins after `pn-Icon`. A `name` no file has, which the type refuses, renders nothing.

## Stories

`Default` is the subject story, every prop a control; `Sizes` shows the three steps, `AllIcons` every icon at its own size by `icons.json`'s categories, and `Labelled` an icon that stands alone.

| Story      | Shows                                                                                               | `play` test                                                                                                                        |
| ---------- | --------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| `Default`  | `name='search'`, at its own size, decorative; the subject story, and its args pass every rule alone | The root is an `<svg>` with `pn-Icon`, `data-size="medium"`, `aria-hidden="true"` and the `ref`; it renders `icon.size.400` square |
| `Sizes`    | `search` at each size: small, medium and large, side by side                                        | Each cell's icon carries its `data-size` and renders its `icon.size` token square                                                  |
| `AllIcons` | Every icon in `icons.json`, by category, each at its own size and named beside it                   | Every name `icons.json` lists renders once, each `aria-hidden` and in the text's colour                                            |
| `Labelled` | `warning` alone with `label='Delays'`, beside a decorative one next to the word "Delays"            | The page has one image named "Delays"; the decorative icon is hidden, so "Delays" is heard once from each                          |

## Do and don't

For a caller using the component, with the reason. Each row is a rule: a `must` row's Don't is never right, a `should` row's needs a reason, and Checked by says what catches the Don't in a caller's code.

| Rule | Level  | Do                                                                                                                        | Don't                                                                                                                             | Checked by |
| ---- | ------ | ------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- | ---------- |
| DD-1 | must   | Give an icon that stands alone, with no words beside it, a `label` that says what it means                                | Leave an icon alone with no `label`, or give a `label` to one beside words that already say it, which says it twice               | review     |
| DD-2 | must   | Draw an icon from `icons/` by its `name`, one `icons.json` lists                                                          | Pass a name no file has: Icon draws nothing                                                                                       | types      |
| DD-3 | must   | Set the icon's colour on the text around it                                                                               | Colour the icon apart from its text with `className` or `style`, so colour alone carries a meaning the words don't                | review     |
| DD-4 | should | Leave `size` to the icon's drawing, or match the icons beside it                                                          | Scale an icon past the step it is drawn for with `size` or CSS: its strokes thicken and blur                                      | review     |
| DD-5 | must   | Use [IconButton](icon-button.md) for an icon that acts                                                                    | Put an `onClick` on an Icon: it takes no focus and no keys, and has no target                                                     | review     |
| DD-6 | must   | Add a new icon as a file and an `icons.json` entry, as [Icons](../foundations/icons.md) says, then write `icons.ts` again | Copy an icon's paths into your own `<svg>`, or mask its file in CSS, which drifts from the file and loses its size and its hiding | review     |

## For agents

None known yet.
