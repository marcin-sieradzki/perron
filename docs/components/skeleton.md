# Skeleton

A quiet shape that holds the place of content still loading, such as a stop's name or a stat's figure, drawn where that content will appear and in its size, so the screen keeps its layout when the content arrives.

<!-- run notes -->

The design is deferred (ADR 0010, `docs/adr/0010-unattended-runs-with-design-deferred.md`): there is no read-back, code map or export, and this spec decides what the drawing would, from the [contract](README.md), the [foundations](../foundations/README.md), [content design](../content-design.md), the tokens (read from this branch's `packages/perron/tokens/` files) and Base UI's `useRender` hook (`@base-ui/react` 1.9.0, installed). Skeleton has no Base UI component, nothing in `dependsOn`, and no ROADMAP line names it: it joined the registry under Feedback, beside EmptyState, Alert, Toast and Progress, with no design and no prototype reachable from this branch, so nothing here rests on either. MUI's `Skeleton` gave the shape of the API (`variant` with `'text'`, `'rounded'` and `'circular'`), as the contract's MUI-shaped props ask.

[DataStatePanel](../patterns/data-state-panel.md)'s spec chose a calm "Loading" message over a skeleton for a data view, since a skeleton would draw rows the data may not have. This spec keeps that choice for a whole view and gives Skeleton the narrower job where the shape is known before the data: one line, one figure, one mark (CR-1, DD-2).

## When to use

Use Skeleton in place of one piece of content whose place and size are known before its data arrives, such as a stop's name in a detail header or a stat's figure, so the layout holds while it loads.

| Use instead                                       | When                                                                                                                                 |
| ------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| [DataStatePanel](../patterns/data-state-panel.md) | A whole data view loads, such as a vehicle table, and how many rows it will have is not known: its "Loading" message takes its place |
| [Progress](progress.md)                           | The person waits on a task that ends, such as an export, and should hear that it is under way or how far it has got                  |
| [EmptyState](empty-state.md)                      | The data has arrived and there is nothing to show                                                                                    |

## Anatomy

Penpot page `Components/Skeleton`. Family: none, since it is a static shape that sits on its container's surface and joins no family's treatment: it is not pressed, takes no hover and is not one of the Rows, Fields, Popups, Panels or Tooltips. Shared parts: none; Skeleton says nothing to the ear (CR-3).

| Part (Penpot layer) | What it is                                                                                           | Base UI part                           | Class         | `slotProps` key |
| ------------------- | ---------------------------------------------------------------------------------------------------- | -------------------------------------- | ------------- | --------------- |
| `root`              | A `span` drawn as a filled block in the shape its `variant` names, hidden from screen readers, empty | None: `useRender`, a `span` by default | `pn-Skeleton` | none            |

Skeleton has one part, its root: no Base UI component has behaviour for it (no focus, keys, state or popup), so it renders through Base UI's `useRender` hook, as EmptyState and Text do, and takes `render`. Its root is a `span`, so it is valid inside a paragraph, a heading, a button's label or a [Text](text.md) of any role, where it takes that role's line (CR-2).

The drawing will have one board, `root`, and one variant property, `variant`, whose values `text`, `rounded` and `circular` are its variants `Text`, `Rounded` and `Circular` (`penpot/README.md`, "Conventions"). It has no `State` property: Skeleton has no design state but rest, and its pulse is a loop, not a state.

## Base UI parts

No Base UI component: the root renders through the `useRender` hook from `@base-ui/react/use-render`, and merges its props with `mergeProps` from `@base-ui/react/merge-props`, at the version pinned in `packages/perron/package.json` (1.9.0).

| Base UI part         | Renders | Perron sets                                                                                                  | Passed through                                                         |
| -------------------- | ------- | ------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------- |
| `useRender` for root | `span`  | `defaultTagName: 'span'`, `ref`, the class `pn-Skeleton`, `data-variant` from `variant`, `aria-hidden: true` | `render`, `className`, `style`, `ref` and the rest of the `span` props |

Base UI already does: swapping the element through `render` while keeping its class, data attributes and `ref`; joining `className` strings, merging `style` objects and chaining event handlers in `mergeProps`.

## Props

In MUI's layout. Every prop here gets this description as its JSDoc.

| Name        | Type                                | Default  | Base UI prop         | Description                                                                                                                                                                               |
| ----------- | ----------------------------------- | -------- | -------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `variant`   | `'text' \| 'rounded' \| 'circular'` | `'text'` | none                 | The shape it holds the place of: `'text'` a line of the text around it, `'rounded'` a box such as a badge, a chart or a card, `'circular'` a round mark such as a vehicle dot or an icon  |
| `render`    | Base UI's `render`                  |          | inherited            | Allows you to replace the component's HTML element with a different tag, or compose it with another component. Accepts a `ReactElement` or a function that returns the element to render. |
| `className` | `string`                            |          | none                 | Joined after `pn-Skeleton` on the root. Sizes it, with the tokens, where its variant's size does not fit                                                                                  |
| `style`     | `CSSProperties`                     |          | none                 | Reaches the root                                                                                                                                                                          |
| `ref`       | `Ref<HTMLElement>`                  |          | `ref` of `useRender` | Reaches the root element, whichever element `render` makes it                                                                                                                             |

`render`, `className`, `style`, `ref` and the other `span` props reach the root, as the contract's Root section says; `render` is inherited from `useRender` as it is, with Base UI's JSDoc, and `SkeletonProps` does not declare it again. No `slotProps`: Skeleton has no part but its root. No owned string, so no `*Label` prop.

- `variant` takes `'text'`, `'rounded'` and `'circular'`, MUI's names, with `'text'` the default, and leaves out MUI's `'rectangular'`: a line of text is the shape most often held, so it is first and the default, and every box in Perron has a radius, so a square-cornered one draws nothing Perron does; it can join later without a break.
- `SkeletonProps` omits `children`, so a Skeleton's size comes from its variant and the caller's `className` or `style`, never from hidden content inside it: content hidden in a skeleton copies words the data has not given yet, which the brand's honesty rules out.
- Skeleton leaves out MUI's `width`, `height` and `animation` props: a caller sizes it through `className` with the tokens, since raw lengths stay out of Perron's look, and every Skeleton pulses alike, which keeps loading calm across the screen.

## Tokens

One row per part, state and property. Skeleton is never interactive, so of the contract's design states it has rest alone; a row with no variant holds in all three.

| Part   | State                                    | Property           | Token                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| ------ | ---------------------------------------- | ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `root` | rest                                     | `background-color` | `color.surface.inset`: it stands apart from `color.surface.raised` by at least 1.15:1 in both themes, so a skeleton reads on a raised card, a default panel and glass without a border, and inset boxes are boxes waiting to be filled ([Elevation](../foundations/elevation.md)).                                                                                                                                                                                                                                                                                  |
| `root` | rest                                     | `display`          | none: the keyword `block`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `root` | rest, `[data-variant='text']`            | `inline-size`      | none: `100%`, the line its container gives it; a shorter last line takes a percentage through `className`                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `root` | rest, `[data-variant='text']`            | `block-size`       | none: `1lh`, one line of the typography it inherits, so a Skeleton inside a [Text](text.md) of any role is as tall as that role's line (CR-2)                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `root` | rest, `[data-variant='text']`            | `transform`        | `scaleY(0.6)`, a unitless number, centred on the line as MUI's text skeleton does: a bar the line's full height reads as a block, and scaling keeps the line's own height in the layout.                                                                                                                                                                                                                                                                                                                                                                            |
| `root` | rest, `[data-variant='text']`            | `border-radius`    | `radius.xs`, "small marks"                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `root` | rest, `[data-variant='rounded']`         | `inline-size`      | none: `100%`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `root` | rest, `[data-variant='rounded']`         | `block-size`       | none: `100%` of a container the caller sizes, with `min-block-size: 1lh` so it never collapses to nothing                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `root` | rest, `[data-variant='rounded']`         | `border-radius`    | `radius.md`, the radius of buttons, inputs and segments; a caller holding a card's place gives `radius.lg` through `className`.                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `root` | rest, `[data-variant='circular']`        | `inline-size`      | none: `1lh`, one line of the typography it inherits, so a round mark beside a line of text matches it                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `root` | rest, `[data-variant='circular']`        | `aspect-ratio`     | none: the unitless `1`, so it is round at any size the caller's `className` gives                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `root` | rest, `[data-variant='circular']`        | `border-radius`    | `radius.full`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `root` | rest                                     | `animation`        | `pn-Skeleton-pulse`: opacity eases from `1` to `0.5` and back, `infinite`, with `easing.standard`, over a new loop token `duration.skeleton-pulse` of `1600ms` ("Opacity pulse of a skeleton while its content loads"), added through the `design-tokens` skill and listed on [Motion](../foundations/motion.md). Like every loop it keeps its duration under reduced motion and stops inside `@media (prefers-reduced-motion: reduce)`. A still grey shape reads as empty or broken, where a slow pulse says "not yet", and 1600 ms is the selection pulse's pace. |
| `root` | rest, `(prefers-reduced-motion: reduce)` | `animation`        | none: the keyword `none`: when the system asks for less motion the pulse stops and the shape rests at full opacity, as the contract stops every loop (CR-5)                                                                                                                                                                                                                                                                                                                                                                                                         |
| `root` | rest, `(forced-colors: active)`          | `outline`          | `border.width.025` `solid` in the system colour `GrayText`, so the shape still shows where content will come once forced colours drop the fill.                                                                                                                                                                                                                                                                                                                                                                                                                     |

The root resets the margins its element may bring and holds no text, so it needs no long-word rule: it sets no typography role and inherits the one around it only to read `1lh`.

## Keyboard and ARIA

Skeleton has no keys of its own, is never focusable and is hidden from screen readers: its place is announced by the region around it (CR-3).

| Key  | Does                                                        | From   |
| ---- | ----------------------------------------------------------- | ------ |
| None | Skeleton is not focusable or operable, and the keys skip it | Perron |

| Element | Role                                                                 | Accessible name from | States announced |
| ------- | -------------------------------------------------------------------- | -------------------- | ---------------- |
| `root`  | Hidden: `aria-hidden="true"`, set by Perron after the caller's props | None                 | None             |

- Skeleton is always `aria-hidden` and owns no word. The caller says "Loading" once for the region it fills, with `aria-busy="true"` on the region and one polite status, such as DataStatePanel's: a skeleton per line announcing "Loading" would repeat the word over and over.

What axe won't catch, from the contract, each with how this component meets it:

- [ ] Everything the eye is told, the ear is told, for every shape each prop accepts: the eye gets a pulsing shape that says "not yet", and the ear the caller's region, `aria-busy` with its one "Loading" status (DD-1); the Skeleton itself is `aria-hidden` and owns no word (CR-3).
- [ ] Every landmark and named region has an accessible name: none here; the root is not a landmark or region.
- [ ] Every default label can be overridden: none here; Skeleton owns no string.
- [ ] Every shape the type accepts renders, in every variant: Skeleton takes no content; each of `'text'`, `'rounded'` and `'circular'` renders in a `p`, in a [Text](text.md) of a heading role and in a sized `div`, which the `Variants` and `InText` stories show.
- [ ] A hidden copy kept for animation is `aria-hidden`, and a collapsed region is `inert`: the shape that pulses is `aria-hidden` itself; nothing collapses.
- [ ] Native semantics first: a `span` with no role; the caller's region gives `aria-busy` and its status the native `role="status"`.
- [ ] Focus moves in reading order and returns on close: Skeleton takes no focus, sets no `tabindex` and opens nothing (CR-4).
- [ ] Every target is at least `size.target-min` square: no target; Skeleton is not pressed.
- [ ] Loops stop when the system asks for less motion: the pulse, the one loop, stops inside `@media (prefers-reduced-motion: reduce)` in a rule for `.pn-Skeleton` that sets its `animation` to `none` (CR-5).

## Owned strings

No owned strings: Skeleton is hidden from screen readers and shows no word; the caller's region says "Loading" once, with the `loading` key DataStatePanel already reads, or the caller's own words.

## Component rules

Rules for this component alone, numbered so the build and the review can cite them.

- **CR-1.** Skeleton holds the place of one piece of content whose shape is known before its data. It draws one shape per instance and never repeats itself into rows: a caller who knows there are three lines writes three Skeletons, and one who does not know how many rows will come uses DataStatePanel.
- **CR-2.** The root is a `span` by default, displayed as a block, so it is valid inside phrasing content (a `p`, a heading, a [Text](text.md)'s `span`, a button's label). Its `'text'` and `'circular'` sizes read `1lh` of the typography it inherits, so a Skeleton inside `<Text variant="heading-md">` is a heading's line tall with no prop of its own.
- **CR-3.** The root always carries `aria-hidden="true"`, among the component's own props, which `mergeProps` merges last, after the caller's rest, so no prop of the caller's can make it speak. A `render` element's own props are the caller's: `useRender` merges them last, as Base UI does, so a caller that swaps the element leaves `aria-hidden` off it.
- **CR-4.** Skeleton never moves focus, sets no `tabindex` and adds no role.
- **CR-5.** The pulse is the one loop, and it stops under `@media (prefers-reduced-motion: reduce)` in a rule that selects `.pn-Skeleton` and sets its `animation`, as the contract asks of every loop; the shape rests at full opacity.
- **CR-6.** `variant` and `render` are taken out of `rest` before the merge, so neither reaches the DOM as an attribute; the root carries `data-variant` with its value, the default `'text'` included, as the contract's Styling section asks.
- **CR-7.** Skeleton sizes to its container, with no width or height of its own beyond its variant's `100%` and `1lh`; a caller sizes it with the tokens through `className`.

## Stories

By the contract's [Stories](README.md#stories): `Default`, a showcase of the one axis, and the one feature a grid cannot show.

| Story      | Shows                                                                                                                                                                                                                                           | `play` test                                                                                                                                                                                                        |
| ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `Default`  | One `'text'` Skeleton alone, its one prop a control; the subject story, whose args pass every axe rule alone                                                                                                                                    | The root is `aria-hidden`, holds no text, carries `data-variant="text"` and is one line of its typography tall; Tab skips it (`expectNoFocus`); its `(prefers-reduced-motion: reduce)` rule sets `animation: none` |
| `Variants` | `'text'`, `'rounded'` and `'circular'` side by side in `Showcase`, each in a sized frame on `color.surface.default` and on `color.surface.raised`                                                                                               | Each cell carries its `data-variant`, renders the fill `color.surface.inset`, its variant's radius and a non-zero size; a `'circular'` one is as wide as it is tall                                                |
| `InText`   | Skeletons in the shape of a detail header while it loads, in a region with `aria-busy="true"` and a polite status reading "Loading": a `'circular'` mark beside a [Text](text.md) `heading-md` line, and two `body-sm` lines, the last at `60%` | Each `'text'` Skeleton is as tall as the line of the Text role around it, so the heading's is taller than a body line's; the region's accessible text is "Loading" alone, so no Skeleton is heard                  |

## Do and don't

For a caller using the component, with the reason. Each row is a rule: a `must` row's Don't is never right, a `should` row's needs a reason, and Checked by says what catches the Don't in a caller's code.

| Rule | Level  | Do                                                                                                                                                        | Don't                                                                                                                                                         | Checked by |
| ---- | ------ | --------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- |
| DD-1 | must   | Mark the region the Skeletons fill `aria-busy="true"` and say "Loading" once, in a polite status, until the content arrives                               | Leave the loading to the Skeletons alone: they are hidden from screen readers, so the ear hears nothing, or the content's old text read as fresh              | review     |
| DD-2 | must   | Draw only the shapes the content certainly has, such as one name and one figure in a header whose layout is fixed                                         | Draw rows, figures or badges the data may not have, such as five departure rows before the timetable says how many come: the screen claims more than it knows | review     |
| DD-3 | must   | Use [Progress](progress.md) for a task the person waits on, such as an export, which announces that it is under way                                       | Use a Skeleton for a task's progress: it says nothing to the ear and nothing of how far the task has got                                                      | review     |
| DD-4 | should | Use [DataStatePanel](../patterns/data-state-panel.md) for a whole data view, such as a vehicle table, whose length is not known                           | Fill a whole list or table with Skeletons: the calm "Loading" message is the brand's way for a view                                                           | review     |
| DD-5 | should | Size the Skeleton as the content it stands for, through the Text role around it or `className` with the tokens, so nothing moves when the content arrives | Give it a size the content won't have, so the layout jumps when it arrives                                                                                    | review     |
| DD-6 | should | Place it on `color.surface.default`, `color.surface.raised` or glass                                                                                      | Place it on `color.surface.inset`, its own fill, where it vanishes                                                                                            | review     |
| DD-7 | must   | Leave the Skeleton empty and inert, and put any control the person needs outside it                                                                       | Give it a click handler or `tabIndex`: it is hidden from screen readers, so a control on it has no name and can't be reached                                  | review     |
| DD-8 | must   | Leave it empty and let the content replace it when it arrives                                                                                             | Put text or elements inside it as `children`: the type leaves them out, and words hidden in a placeholder say what the data has not given                     | types      |

## For agents

None known yet.
