# FilterChip

A pill that turns one filter on and off, such as "Delays" in the top bar's filters, with an optional icon before its words and a count after them, drawn in ink when it is on.

<!-- run notes -->

The design is deferred (ADR 0010, `docs/adr/0010-unattended-runs-with-design-deferred.md`): there is no read-back, code map or export, and this spec decides what the drawing would, from the [contract](README.md), the [foundations](../foundations/README.md), the tokens, the Base UI reference for `Toggle` and the ROADMAP line that names it (`ROADMAP.md`, "Wave 3, interactive, on Base UI": "FilterChip and HighlightChip (Toggle)"). The extracted prototype component is not in any branch this run can reach, so nothing here rests on it. The foundations already name much of its look: [Layout](../foundations/layout.md#control-heights) gives `size.control-height.sm` to "a filter chip", [Semantic spacing](../foundations/semantic-spacing.md#radius) rounds "chips" with `radius.full`, [Typography](../foundations/typography.md#roles) sets "chips" in `typography.label` and "counts in chips" in `typography.data-sm`, and [Elevation](../foundations/elevation.md#surfaces) makes `color.surface.inverse`, with `color.text.inverse`, the fill of "pressed toggles".

## When to use

Use FilterChip for a filter people turn on and off on its own, in a row of filters, such as showing delays on the map.

| Use instead                              | When                                                                          |
| ---------------------------------------- | ----------------------------------------------------------------------------- |
| [SegmentedControl](segmented-control.md) | The choice is one of two to five views or modes, and only one holds at a time |
| [HighlightChip](highlight-chip.md)       | One highlight floats over the map, such as a line in focus                    |
| [Switch](switch.md)                      | The thing turned on and off is a setting, which takes effect at once          |
| [Tag](tag.md)                            | A property is marked and can't be pressed                                     |

## Anatomy

Penpot page `Components/FilterChip`. Family: none (the contract's [Families](README.md#families) have no chips; a chip is a pill-shaped toggle button, and takes Button's ink treatments on a `radius.full` edge, see Tokens). Shared parts: none (every word is the caller's, and the count is text the chip is named by).

The drawing has a `root` board holding, in reading order, a `startIcon` layer, a `label` text layer and a `count` layer, an instance of [Count](count.md). Its one variant property is `State`, with the values `default`, `hover`, `focus`, `selected` and `disabled`, so its variants are `Default`, `Hover`, `Focus`, `Selected` and `Disabled`. There is no `variant`, `color` or `size` property (see [Props](#props)).

| Part (Penpot layer) | What it is                                                                                                                                                                                 | Base UI part                                     | Class                     | `slotProps` key |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------ | ------------------------- | --------------- |
| `root`              | The native `<button>` with `aria-pressed`: an inline flex row, centred, on a pill edge, that holds the start icon, the label and the count in reading order                                | `Toggle`                                         | `pn-FilterChip`           | none            |
| `startIcon`         | A `<span>`, `aria-hidden`, that holds the caller's `startIcon` before the label; only rendered when `startIcon` is given                                                                   | none: a span inside `Toggle`, which has no parts | `pn-FilterChip-startIcon` | none            |
| `label`             | A `<span>` that holds the caller's `children`, the filter's name                                                                                                                           | none: a span inside `Toggle`                     | `pn-FilterChip-label`     | none            |
| `count`             | A [Count](count.md), neutral, after the label, that shows the `count` prop, given the class `pn-FilterChip-count` beside its own `pn-Count`; only rendered when `count` is a finite number | none: the Count component, inside `Toggle`       | `pn-FilterChip-count`     | none            |
| `focusRing`         | The keyboard focus ring: the `:focus-visible` outline `perron.css` draws on the root, not an element                                                                                       | `Toggle`                                         | none                      | none            |

The count composes Count rather than drawing a pill of its own, so every count in a chip has Count's one shape.

FilterChip takes `count?: number`, typed as Tab's `count` is, and renders it as a neutral Count, so `Count` joins its `dependsOn` in `packages/perron/components.json`: Count's own spec names "the '3' after 'Delays' in a filter chip" as its use, and a count the caller builds into `children` would differ from screen to screen.

## Base UI parts

Imported from `@base-ui/react/toggle`, at the version pinned in `packages/perron/package.json` (1.9.0 installed).

| Base UI part | Renders                                                                                                                                                                                                                | Perron sets                                                                                                                                                                                                                                                | Passed through                                                                                                     |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| `Toggle`     | `<button type="button">`, with `aria-pressed` (`"true"` or `"false"`), `data-pressed` while on and `data-disabled` and the native `disabled` while disabled; with `render` and `nativeButton={false}`, `role="button"` | `className` (`pn-FilterChip`, then the caller's), `style`, `ref`, `pressed` from `selected`, `defaultPressed` from `defaultSelected`, `onPressedChange` adapted from `onChange`, `disabled`, and the children: the icon span, the label span and the Count | `render`, `nativeButton`, `onClick`, `aria-label` and every other prop of a native `<button>`, through `{...rest}` |

Base UI already does: it renders a native `<button>` with `type="button"`, and drops a caller's `type` and `form`, so a chip never submits or joins a form; a click, or Enter or Space through the browser's click, flips the pressed state and calls `onPressedChange(pressed, details)` with `details.reason` `'none'` before it commits, so `details.cancel()` keeps the state as it was; `pressed` given controls the state and `defaultPressed` (default `false`) seeds it uncontrolled; it sets `aria-pressed` from the state and `data-pressed` while pressed; when disabled it sets the native `disabled` and `data-disabled`, so the chip leaves the tab order and its clicks are stopped (Toggle has no `focusableWhenDisabled`: the installed `Toggle` sets `focusableWhenDisabled: false` in its metadata); with `render` and `nativeButton={false}` it gives a non-button element `role="button"`, a `tabIndex` and Enter and Space activation; inside a Base UI `ToggleGroup` it reads the group's value by its `value` prop instead, which FilterChip does not offer (see [Props](#props)).

## Props

In MUI's layout. Every prop here gets this description as its JSDoc. No slots: Toggle is the root and has no inner parts, and the icon span, the label span and the Count are not Base UI parts.

FilterChip's state is `selected`, `defaultSelected` and `onChange(event, value, details)`, mapped onto Toggle's `pressed`, `defaultPressed` and `onPressedChange`, with none of Toggle's three names exposed: `selected` is MUI's ToggleButton prop and the contract's design state for a chosen item, where `pressed` is the contract's name for a momentary press (`:active`); `onChange` with `(event, value, details)` is the contract's event shape, its `value` the new `selected` state, a boolean, and `event` being `details.event`, as Tabs adapts `onValueChange`; the contract's [Names from other libraries](README.md#names-from-other-libraries) leave all three free, and `value` and `defaultValue` are kept for a string a group chooses.

FilterChip leaves out Toggle's `value`, which only identifies a toggle inside a Base UI `ToggleGroup`: Perron offers no group of filter chips, a top bar's chips each filter on their own, and outside a group `value` does nothing, so a caller who sets it would be misled; the API only grows, so a group can bring it later.

FilterChip takes `startIcon` alone, with no `endIcon`: the count is what follows the words, an icon after them would sit between the label and the count, and the disruption icons a filter shows go before its name, as the contract's `startIcon` does; `endIcon` can join later without a break.

The default chip is a pill at `size.control-height.sm`. Set `rectangular` for a tighter group of filters with a highlighted selected count. Use `touch` independently to increase the minimum target to `size.target-touch`.

FilterChip has no `name`: Base UI's Toggle drops `form` and has no hidden input, so a chip's state never reaches a native form, and the contract asks `name` only of a control whose value a form submits.

| Name                        | Type                                                                         | Default | Base UI prop      | Description                                                                                                                                                                                                              |
| --------------------------- | ---------------------------------------------------------------------------- | ------- | ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `touch`                     | `boolean`                                                                    | `false` | none              | Give each control a minimum target of 44 by 44 CSS pixels without changing its type or icon.                                                                                                                             |
| `rectangular`               | `boolean`                                                                    | `false` | none              | Use rounded corners, tighter spacing and a brand count when selected.                                                                                                                                                    |
| `selected`                  | `boolean`                                                                    | none    | `pressed`         | Whether the filter is on, when the caller controls it. Announced as pressed.                                                                                                                                             |
| `defaultSelected`           | `boolean`                                                                    | `false` | `defaultPressed`  | Whether the filter is on at first, when FilterChip keeps the state itself.                                                                                                                                               |
| `onChange`                  | `(event: Event, value: boolean, details: Toggle.ChangeEventDetails) => void` | none    | `onPressedChange` | Called when a click, Enter or Space turns the filter on or off, with the new state as `value`; `details.reason` is `'none'`, and `details.cancel()` keeps the state as it was. `event` is `details.event`.               |
| `disabled`                  | `boolean`                                                                    | `false` | `disabled`        | Whether the chip ignores the pointer and the keys. A disabled chip leaves the tab order and keeps its state.                                                                                                             |
| `startIcon`                 | `ReactNode`                                                                  | none    | none              | An icon before the label, in reading order, such as the disruption icon of the kind the chip filters. Hidden from screen readers: the label names the chip.                                                              |
| `count`                     | `number`                                                                     | none    | none              | How many the filter matches, shown after the label as a [Count](count.md), such as the "3" of "Delays 3". Heard after the label. Shown for `0` too; left out when `undefined` or not a finite number.                    |
| `nativeButton`              | `boolean`                                                                    | `true`  | inherited         | Inherited from Base UI with its JSDoc: whether the component renders a native `<button>` element when replacing it via the `render` prop. Set to `false` if the rendered element is not a button (for example, `<div>`). |
| `render`                    | Base UI's `render`                                                           | none    | inherited         | Inherited from Base UI with its JSDoc: allows you to replace the component's HTML element with a different tag, or compose it with another component.                                                                    |
| `children`                  | `ReactNode`                                                                  | none    | none              | The label: the name of what the filter shows, in sentence case, such as "Delays". It stays the same whether the filter is on or off.                                                                                     |
| `className`, `style`, `ref` | React's                                                                      | none    | none              | Reaches the root. `className` is merged after `pn-FilterChip`.                                                                                                                                                           |

No label-override props: FilterChip owns no strings.

## Tokens

One row per part, state and property. States are the contract's design states; the deferred design's `State` values map so: `default` is rest, `hover` is `:hover` inside `@media (hover: hover)`, `focus` is `:focus-visible`, `selected` is Base UI's `[data-pressed]`, `disabled` is `[data-disabled]`; pressed, which the design doesn't draw, is `:active`. Every `color` row but the `count` rows sets the root's `color`, which the label and the icon take, since icons draw in `currentColor`; a `count` row sets the Count's own `color` (CR-9).

The selected design state is read from Toggle's `[data-pressed]`, the momentary press from `:active` alone, and FilterChip sets no `data-selected` of its own: on Base UI's Toggle `data-pressed` means "on", not the press the contract's [Design states](README.md#design-states) table files it under, Base UI sets it in both controlled and uncontrolled use where a `data-selected` of Perron's would need the state FilterChip doesn't keep when uncontrolled, and the selector stays one class then an attribute, `.pn-FilterChip[data-pressed]`.

The chip takes Button's two neutral treatments on a pill: off, Button's `outline` (transparent, a `border.width.025` edge in `color.border.control`, `color.text.primary`, `color.surface.hover` on hover and `color.surface.selected` while pressed); on, Button's `solid` (`color.surface.inverse` with `color.text.inverse`, `color.surface.inverse-hover` on hover and `color.surface.inverse-pressed` while pressed); disabled, Button's disabled outline when off and disabled solid when on. [Elevation](../foundations/elevation.md#surfaces) gives `color.surface.inverse` to pressed toggles, `color.border.control` is the edge "that shows where a control is" and reaches 3:1 where an off chip on the top bar's glass would otherwise not show at all, and borrowing Button's rows keeps one ink language across the library.

The chip's icon is `icon.size.325`: [Icons](../foundations/icons.md#sizes) gives it to icons "inline with label and caption text: the disruption icons", the icons a filter of disruption kinds shows, drawn on that grid, and an icon is never scaled off its grid; a chip with a 16 px control icon is a later `size` or a new drawing.

A selected chip shows its state by its fill alone, with no tick before the label: the inverse fill moves the chip from about 1:1 to 17:1 against its surface, a change of lightness rather than hue, `aria-pressed` says the state to the ear, Windows' forced colours get a `Highlight` fill, or a `GrayText` one when the chip is disabled too (CR-11), and a tick that appears would widen the chip and move its neighbours, which CR-5 forbids.

All states:

| Part                 | State    | Property                    | Token                                                                                                                       |
| -------------------- | -------- | --------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| `root`               | rest     | `cursor`                    | none: the keyword `pointer`                                                                                                 |
| `root`               | disabled | `cursor`                    | none: the keyword `default`                                                                                                 |
| `root`               | rest     | `block-size`                | `size.control-height.sm`                                                                                                    |
| `root`               | rest     | `padding-inline`            | `space.300`                                                                                                                 |
| `root`               | rest     | `gap`                       | `space.150`                                                                                                                 |
| `root`               | rest     | `border-radius`             | `radius.full`                                                                                                               |
| `root`               | rest     | `border-width`              | `border.width.025`, `solid`                                                                                                 |
| `label`              | rest     | `font`, `letter-spacing`    | `typography.label`, with its tracking twin                                                                                  |
| `startIcon`          | rest     | `--perron-icon-size`        | `icon.size.325`                                                                                                             |
| `root` (`focusRing`) | focus    | `outline`, `outline-offset` | `focus.width` in `color.border.focus`, `focus.offset` (drawn by `perron.css`); the outline follows the root's `radius.full` |
| `count`              | disabled | `color`                     | `color.text.tertiary`                                                                                                       |

Off (no `data-pressed`):

| Part   | State    | Property           | Token                    |
| ------ | -------- | ------------------ | ------------------------ |
| `root` | rest     | `background-color` | `transparent`            |
| `root` | rest     | `border-color`     | `color.border.control`   |
| `root` | rest     | `color`            | `color.text.primary`     |
| `root` | hover    | `background-color` | `color.surface.hover`    |
| `root` | pressed  | `background-color` | `color.surface.selected` |
| `root` | disabled | `background-color` | `transparent`            |
| `root` | disabled | `border-color`     | `color.border.subtle`    |
| `root` | disabled | `color`            | `color.text.tertiary`    |

On (`data-pressed`, the selected design state):

| Part   | State              | Property           | Token                           |
| ------ | ------------------ | ------------------ | ------------------------------- |
| `root` | selected           | `background-color` | `color.surface.inverse`         |
| `root` | selected           | `border-color`     | `transparent`                   |
| `root` | selected           | `color`            | `color.text.inverse`            |
| `root` | selected, hover    | `background-color` | `color.surface.inverse-hover`   |
| `root` | selected, pressed  | `background-color` | `color.surface.inverse-pressed` |
| `root` | selected, disabled | `background-color` | `color.surface.inset`           |
| `root` | selected, disabled | `border-color`     | `transparent`                   |
| `root` | selected, disabled | `color`            | `color.text.tertiary`           |

Forced colours, inside `@media (forced-colors: active)`:

| Part                 | State              | Property                              | Token                                                                                                                                                         |
| -------------------- | ------------------ | ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `root`               | selected           | `background-color`, `color`           | the system colours `Highlight` and `HighlightText` (CR-11), on hover and press too                                                                            |
| `root`               | selected           | `forced-color-adjust`                 | none: the keyword `none`, so the system keeps the fill                                                                                                        |
| `root` (`focusRing`) | selected, focus    | `outline-color`                       | the system colour `CanvasText`, which `forced-color-adjust: none` would otherwise leave in the theme's ink (CR-7, CR-11)                                      |
| `root`               | disabled           | `color`, `border-color`               | the system colour `GrayText`                                                                                                                                  |
| `root`               | selected, disabled | `background-color`, `color`           | the system colours `GrayText` and `Canvas`, so the chip still shows it is on (CR-11)                                                                          |
| `root`               | selected, disabled | `border-color`, `forced-color-adjust` | `transparent`, and the keyword `none`, so the system keeps the fill                                                                                           |
| `count`              | selected           | `forced-color-adjust`                 | auto: the keyword `auto`, since `none` is inherited, so the system draws the Count as it draws every Count, a `Canvas` pill with Count's `CanvasText` outline |
| `count`              | disabled           | `color`, `outline-color`              | the system colour `GrayText`, the outline being the edge Count draws in forced colours                                                                        |

Outside forced colours, the Count keeps its own `color.surface.inset` pill and `color.text.primary` figure in every state but disabled: on the light theme's ink fill and the dark theme's pale one alike the inset pill stands apart, and its figure reads on it. A disabled selected chip's `color.surface.inset` fill meets the count's own, so only the tertiary figure and the space before it set the count apart. In forced colours the system draws the Count, on or off, as the Forced colours table says.

Highlighted, open and invalid don't apply: a chip takes focus rather than `data-highlighted`, and opens nothing and holds no form value.

## Keyboard and ARIA

From the Base UI reference for `Toggle` and the installed `Toggle` and `useButton`. "From" says who does it.

| Key                | Does                                                                                                       | From                                           |
| ------------------ | ---------------------------------------------------------------------------------------------------------- | ---------------------------------------------- |
| `Tab`, `Shift+Tab` | Moves focus to the chip and away; a disabled chip is skipped                                               | The browser, and Base UI's native `disabled`   |
| `Enter`            | Turns the filter on or off, through the button's click, and calls `onChange` with the new state            | The browser; Base UI for a non-button `render` |
| `Space`            | Turns the filter on or off on release, through the button's click, and calls `onChange` with the new state | The browser; Base UI for a non-button `render` |

FilterChip adds no keys of its own. A row of chips is a tab stop each, not one composite stop: they are separate filters, not one choice.

| Element     | Role                                                                                                                   | Accessible name from                                                                                                        | States announced                                         |
| ----------- | ---------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------- |
| `root`      | `button`, native, a toggle button by its `aria-pressed`; `role="button"` from Base UI when `render` gives a non-button | Its text content: the label's `children`, then the count, as "Delays 3"; the caller's `aria-label` or `aria-labelledby` win | `aria-pressed`, `true` or `false`; the native `disabled` |
| `startIcon` | none: `aria-hidden="true"`                                                                                             | none                                                                                                                        | none                                                     |
| `count`     | none: text inside the chip, Count's generic `<span>`                                                                   | Part of the chip's name                                                                                                     | none                                                     |

What axe won't catch, from the contract, each with how this component meets it:

- [ ] Everything the eye is told, the ear is told, for every shape each prop accepts: the selected fill is `aria-pressed`, heard as "pressed" or "not pressed" after the name; the count is text in the name, heard after the label; the icon is `aria-hidden`, since it sits beside the word it shows ([Icons](../foundations/icons.md#style)); a disabled chip's tertiary colour is the native `disabled`.
- [ ] Every landmark and named region has an accessible name: none here; a chip is neither. The group of chips that holds them is the pattern's, which names it.
- [ ] Every default label can be overridden: none here; FilterChip owns no strings.
- [ ] Every shape the type accepts renders, in every variant: `children` and `startIcon` render a string, an element and a list alike, on and off and disabled; `count` renders `0` and larger numbers alike, and nothing for `undefined`, `NaN` or `Infinity`.
- [ ] A hidden copy kept for animation is `aria-hidden`, and a collapsed region is `inert`: none here; FilterChip keeps no hidden copy and collapses nothing.
- [ ] Native semantics first: a native `<button>` with `aria-pressed` from Base UI's `Toggle`; with `render` and `nativeButton={false}`, Base UI's `role="button"`.
- [ ] Focus moves in reading order and returns on close: each chip is one tab stop in document order, focus stays on the chip it toggles, and it opens nothing to return from.
- [ ] Every target is at least `size.target-min` square: the smallest target is a chip with a one-word label and no icon or count, `size.control-height.sm` (32 px) tall and the word plus `space.300` on each side wide.
- [ ] Loops stop when the system asks for less motion: none here; FilterChip has no loop and no transition.

## Owned strings

No owned strings: every word comes from the caller, as `children`, the `count`, or an `aria-label`. FilterChip renders its Count only for a finite number (CR-9), so Count's own "Unknown" never shows inside a chip.

## Component rules

Rules for this component alone, numbered so the build and the review can cite them.

- **CR-1.** Base UI's Toggle already gives the native button, the click, Enter and Space toggling, `aria-pressed`, `data-pressed`, the controlled and uncontrolled state, the cancellable change and the disabled behaviour, so FilterChip rebuilds none of it and adds no key handlers.
- **CR-2.** FilterChip adapts Base UI's `onPressedChange(pressed, details)` into `onChange(details.event, pressed, details)` inside itself, passes `selected` on as `pressed` and `defaultSelected` as `defaultPressed`, and exposes none of `pressed`, `defaultPressed`, `onPressedChange` or `value`: its props type omits them from `Toggle.Props`, with the native `onChange`. It takes no `endIcon`, `variant`, `color`, `size` or `name`.
- **CR-3.** It takes `{...rest}` before its own attributes and its own props out of `rest` first (`selected`, `defaultSelected`, `onChange`, `disabled`, `startIcon`, `count`, `children`; an inherited Base UI prop such as `nativeButton` stays in `rest`, keeping Base UI's default), and merges `className` after `pn-FilterChip`; `ref` reaches the root.
- **CR-4.** The selected look reads Base UI's attribute, `.pn-FilterChip[data-pressed]`, and the momentary press `:active`; FilterChip sets no `data-selected`, `data-variant`, `data-color` or `data-size`, having none of those props.
- **CR-5.** The states keep the chip's geometry: hover, pressed, focus, selected and disabled change colours only, never the height, padding, gap, border width, radius, typography or weight, so turning a filter on never moves its neighbours. Every state draws the `border.width.025` border, `transparent` when selected, so on and off share one box. In Windows' forced colours an off chip's border takes the system's edge, while a selected one, which keeps its `transparent` border under `forced-color-adjust: none`, shows by its fill (CR-11). The selected state is the fill alone: no tick or other mark appears before the label.
- **CR-6.** Hover is read inside `@media (hover: hover)`; pressed (`:active`) takes the pressed tokens of the chip's state, off or on, a step past hover, in a rule after it and outside it, so a touch press shows. Neither applies to a disabled chip: both rules exclude `[data-disabled]`, since a native disabled button still matches `:hover`.
- **CR-7.** Focus uses the ring `perron.css` draws on `:focus-visible`; the component draws no ring of its own and never removes the outline.
- **CR-8.** The colour is set on the root's `color`; the label and the icon take it through `currentColor`, and no rule sets a colour on an icon. The icon span is `aria-hidden="true"`, rendered only when `startIcon` is given, and sets `--perron-icon-size` to `icon.size.325`.
- **CR-9.** The count is a [Count](count.md) with its default `color`, given `className="pn-FilterChip-count"`, rendered only when `count` is a finite number, `0` included, after the label with a space between in the markup, not only the CSS gap, so the chip's name is "Delays 3", which a `play` test checks. `.pn-FilterChip[data-disabled] .pn-FilterChip-count` sets its `color` to `color.text.tertiary`; besides it, only CR-11's forced-colours rules reach inside the Count, setting its `forced-color-adjust`, `color` and `outline-color`. `Count` joins FilterChip's `dependsOn` in `packages/perron/components.json`, and `npm run registry` runs after.
- **CR-10.** The label stays on one line (`white-space: nowrap`), the chip growing with it, rather than wrapping inside the fixed `size.control-height.sm` height: a chip sizes to its content beside others in a row, and the row that holds the chips wraps (`flex-wrap: wrap`), which is the caller's or the pattern's.
- **CR-11.** In `@media (forced-colors: active)`, a selected chip that is not disabled takes `Highlight` with `HighlightText` and `forced-color-adjust: none`, on hover and press too, since forced colours drop its inverse fill and the selected state would vanish ([Accessibility](../foundations/accessibility.md#what-a-person-checks)), and its focus ring takes `CanvasText`, since `none` would leave the ring in the theme's ink, which a dark contrast theme's `Canvas` hides, where that page asks the ring to show. A disabled chip that is off takes a `GrayText` edge and words on `Canvas`; a disabled chip that is on takes a `GrayText` fill with `Canvas` words, under `forced-color-adjust: none`, so the selected state still shows when the chip is disabled. Since `forced-color-adjust` is inherited, the count of a selected chip sets it back to `auto`, and the system draws it as every Count, in system colours; a disabled chip's count takes `GrayText` for its figure and the outline that is its edge in forced colours.
- **CR-12.** Changes of state are immediate: no `duration.*` token fits a chip's state change, so the CSS has no transition.
- **CR-13.** The chip sizes to its content (`display: inline-flex`, `align-items: center`), with `box-sizing: border-box`, so the border sits inside `size.control-height.sm`. Placing chips in the top bar and hiding the "Later" ones under `breakpoint.desktop` belong to the pattern that uses them.

## Stories

The deferred design draws one `State` property (`default`, `hover`, `focus`, `selected`, `disabled`); the visual stage renders each on `Default` with its args, and drives hover and focus itself, so those are `play` steps. `States` shows one chip per state a prop reaches and runs each one's test there. The test-only stories prove behaviour no reader needs to see.

| Story         | Shows                                                                                                                                                                                         | `play` test                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| ------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Default`     | Off, at rest: the warning icon, "Delays" and a count of 3; the subject story, every prop a control                                                                                            | Hovering lays `color.surface.hover` over the transparent fill and keeps the `color.border.control` edge; then Tab gives the chip `:focus-visible` and the ring; Shift+Tab leaves it; then The root is a `<button>` with class `pn-FilterChip`, `aria-pressed="false"` and no `data-pressed`, and the `ref` reaches it; its name is "Delays 3"; the icon span is `aria-hidden`; a click sets `aria-pressed="true"` and `data-pressed` and calls `onChange` once with `true`; Space sets it back and calls `onChange` with `false`; Enter turns it on and calls `onChange` with `true`, and Enter again turns it off and calls `onChange` with `false`, ending off |
| `States`      | On, off and disabled, and on and disabled, side by side                                                                                                                                       | Selected: the chip has `aria-pressed="true"` and `data-pressed`, and its computed background is `color.surface.inverse`; hovering sets `color.surface.inverse-hover`; its height and width match an off chip's with the same content (CR-5). Disabled: the chip has the native `disabled` and `data-disabled`, Tab skips it, and a click neither changes `aria-pressed` nor calls `onChange`. Selected, disabled: the chip keeps `aria-pressed="true"` and `data-pressed`, has `data-disabled`, its computed background is `color.surface.inset`, and a click changes nothing.                                                                                   |
| `LabelOnly`   | "Planned works", with no icon and no count                                                                                                                                                    | No icon span and no count render, nor does a count for a `count` of `NaN` or `Infinity`; the name is "Planned works"; the chip is at least `size.target-min` square                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `Row`         | Three chips in a 320 px container that wraps: "Delays" with a count of 3 and the `warning` icon, "Diversions" with 2 and the `diversion` icon, "Planned works" with 0 and the `calendar` icon | Each label stays on one line; the chips wrap onto a second row rather than overflow (the container's `scrollWidth` equals its `clientWidth`); the count of 0 shows; Tab moves through the three chips in reading order                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `Controlled`  | Test only: a chip given `selected` and `onChange` from the story's state                                                                                                                      | A click calls `onChange` with `true` and `details.reason` `'none'`; `aria-pressed` changes only once the story sets `selected`, and a chip whose caller ignores the change, given `selected` of `false`, stays off; an `onChange` that calls `details.cancel()` keeps the state; the story ends off                                                                                                                                                                                                                                                                                                                                                              |
| `Rectangular` | A selected rectangular chip with a count                                                                                                                                                      | Check its touch height and toggle it off.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |

## Do and don't

For a caller using the component, with the reason. Each row is a rule: a `must` row's Don't is never right, a `should` row's needs a reason, and Checked by says what catches the Don't in a caller's code.

| Rule | Level  | Do                                                                                                                                       | Don't                                                                                                                           | Checked by |
| ---- | ------ | ---------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- | ---------- |
| DD-1 | must   | Use FilterChip for a filter people turn on and off on its own, such as showing delays on the map                                         | Use it to pick one of several views or modes: that is one choice, a SegmentedControl's, and chips would let two be on at once   | review     |
| DD-2 | must   | Keep the label the filter's name, the same on and off, in sentence case: "Delays", "Planned works"                                       | Change the label to say the state ("Delays on"): `aria-pressed` and the fill already say it, and a changing label moves the row | review     |
| DD-3 | must   | Give the count as `count`, so every chip's count has Count's shape and is heard after the label                                          | Build a count into `children`, or pass a guess when the number is unknown: leave `count` out, and the chip shows none           | review     |
| DD-4 | should | Use the [content design](../content-design.md) words for kinds of disruption and data states, so the chips agree with the rest of Mylder | Coin a filter name of your own for a kind the table names                                                                       | review     |
| DD-5 | must   | Lay a row of chips out with `flex-wrap: wrap` and a gap, and name the group in the pattern that holds it                                 | Put chips in a [Toolbar](toolbar.md) or make them one tab stop: each is a filter of its own, reached with Tab                   | review     |
| DD-6 | must   | Use a [Tag](tag.md) to mark a property that can't be pressed                                                                             | Use a FilterChip as a label: a chip invites a press, and one that does nothing misleads                                         | review     |
| DD-7 | must   | Disable a chip only while its filter can't apply, and say why nearby                                                                     | Disable a chip to show a count of 0: show the 0, since a disabled chip leaves the tab order and can't explain itself            | review     |
| DD-8 | must   | Keep `onChange` for the filter's state, and cancel it with `details.cancel()` when the change must not happen                            | Set `aria-pressed` yourself or toggle a class: Base UI keeps the state and the attribute in step                                | review     |

## For agents

None known yet.
