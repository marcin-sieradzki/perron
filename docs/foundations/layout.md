# Layout

Where the layout switches, and what the map screen is built from.

## Breakpoints

Each breakpoint is the width below which the screen changes.

- Under `breakpoint.desktop`, the filters that are coming later go.
- Under `breakpoint.tablet`, the city name, the date and the legend go.
- Under `breakpoint.phone`, the sheet and the detail panel become bottom sheets, and the top bar shrinks to `size.top-bar-phone`.
- Under `breakpoint.compact-phone`, the brand mark goes.

<!-- tokens: breakpoint.* -->

| Token                      | Value    | Use                                                                              |
| -------------------------- | -------- | -------------------------------------------------------------------------------- |
| `breakpoint.compact-phone` | `380px`  | Hide the brand mark                                                              |
| `breakpoint.phone`         | `760px`  | Bottom sheets, compact top bar                                                   |
| `breakpoint.tablet`        | `1180px` | Hide city name, day and legend                                                   |
| `breakpoint.desktop`       | `1400px` | Below it, the filter chips marked "Later", for filters still to come, are hidden |

<!-- /tokens -->

In script, `tokens.ts` has each breakpoint as a string (`base['breakpoint.phone']`, `'760px'`) and in pixels (`numeric['breakpoint.phone']`, `760`). A media query can't read a custom property, so an app's CSS imports `@mylder/perron/media.css`, which defines each breakpoint as two `@custom-media` queries: `--perron-below-<name>`, the width under it (its value less 0.02 px), and `--perron-from-<name>`, from it up. No browser reads `@custom-media` yet, so the app's CSS build compiles them: Lightning CSS with its `customMedia` draft, or `postcss-custom-media`. Perron's own CSS ships unbuilt, so it writes the query out, as [Media queries](../components/README.md#media-queries) says.

## Page shell

The map fills the screen, and the page shell floats over it.

- A top bar of glass groups runs along the top: brand, clock, filters and settings.
- The overview sheet sits on the left and the detail panel on the right.
- Map controls and the scale sit at the bottom right, and the legend at the bottom centre.
- Toasts stand in one column at the bottom centre, `size.toast-width` wide and `size.panel-gap` above the bottom edge, over the legend for the few seconds they show.
- Panels keep `size.panel-gap` from the screen edge and from each other.

<!-- tokens: size.top-bar size.top-bar-phone size.sheet-width size.detail-width size.toast-width size.sheet-peek size.panel-gap -->

| Token                | Value   | Use                                                                  |
| -------------------- | ------- | -------------------------------------------------------------------- |
| `size.top-bar`       | `46px`  | Top bar group height (42 on phones)                                  |
| `size.top-bar-phone` | `42px`  | Height of a top bar group on phones                                  |
| `size.sheet-width`   | `376px` | Overview sheet width on desktop                                      |
| `size.detail-width`  | `364px` | Detail panel width on desktop                                        |
| `size.toast-width`   | `360px` | Toast width on wide screens                                          |
| `size.sheet-peek`    | `182px` | Bottom sheet height when closed on phones                            |
| `size.panel-gap`     | `12px`  | Distance between floating panels and the viewport edge (8 on phones) |

<!-- /tokens -->

## Stacking

From lowest to highest: map controls, the overview sheet, the highlight chip, the detail panel, the top bar, the tooltip, then a dialog over a `color.scrim` backdrop.

<!-- tokens: z-index.* color.scrim -->

| Token                  | Value                    | Use                                                                     |
| ---------------------- | ------------------------ | ----------------------------------------------------------------------- |
| `z-index.map-controls` | `3`                      | Legend, map controls, scale, attribution                                |
| `z-index.sheet`        | `4`                      | Overview sheet, kiosk bar                                               |
| `z-index.highlight`    | `5`                      | The highlight chip, above the overview sheet and under the detail panel |
| `z-index.detail`       | `6`                      | The detail panel, above the highlight chip and under the top bar        |
| `z-index.top-bar`      | `7`                      | Brand, filters and clock along the top of the map                       |
| `z-index.tooltip`      | `8`                      | Map hover card, above every panel                                       |
| `z-index.dialog`       | `10`                     | Modal dialog over everything                                            |
| `color.scrim`          | `rgba(10, 14, 16, 0.42)` | Backdrop behind modal dialogs                                           |

<!-- /tokens -->

## Control heights

Every control that can share a row with another takes its height from one scale, so a button, an icon button, a segmented control, a chip and a field side by side line up. A control's `size` prop is its box height, and the icon inside follows: `small` is `size.control-height.sm`, `medium` is `md` and `large` is `lg`. A field has no `size` and is `md`; a button inside a field, such as a stepper or a clear button, is `sm`, so it fits the field's box.

| Step | Icon inside     | Controls                                                                                                                                                                                               |
| ---- | --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `sm` | `icon.size.400` | Small Button, LinkButton and IconButton, FilterChip, the close button (CloseButton), NumberField's steppers                                                                                            |
| `md` | `icon.size.400` | Button, LinkButton and IconButton by default, SegmentedControl's track, ToolbarButton, HighlightChip, a tab, an accordion header, TextField, SearchField, NumberField, Select, TextArea's least height |
| `lg` | `icon.size.450` | Large IconButton, for an icon drawn on the 18 px grid                                                                                                                                                  |

A dense row, such as the top bar's filters and its language link, takes `sm`.

<!-- tokens: size.control-height.* -->

| Token                    | Value  | Use                                                                                                                                                                                                                  |
| ------------------------ | ------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `size.control-height.sm` | `32px` | Dense rows, such as the top bar's filters: a small button, link button or icon button, a filter chip, and a button inside a field (a stepper, the clear and close buttons)                                           |
| `size.control-height.md` | `36px` | The default: a button, link button, icon button, a segmented control's track, a toolbar, a highlight chip, a tab, an accordion header, and every field: text, search, number, select, and a text area's least height |
| `size.control-height.lg` | `40px` | A large icon button, round an icon drawn on the 18 px grid, such as the top bar's About                                                                                                                              |

<!-- /tokens -->

## Other layout properties

A measure lives here when two places must agree on it, such as a component and the list that virtualises its rows. A measure only one component's CSS reads stays in that CSS.

<!-- tokens: size.control size.button size.button-sm size.input size.segment size.badge size.badge-lg size.meter-track size.checkbox size.dialog-width size.vehicle-row size.target-min size.target-touch -->

| Token               | Value                           | Use                                                                                                                                                 |
| ------------------- | ------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| `size.control`      | `36px` (size.control-height.md) | Deprecated: Use size.control-height.md, or size.control-height.sm for a filter chip or a button inside a field. The old icon button and chip square |
| `size.button`       | `36px` (size.control-height.md) | Deprecated: Use size.control-height.md. The old medium button height                                                                                |
| `size.button-sm`    | `32px` (size.control-height.sm) | Deprecated: Use size.control-height.sm. The old small button height, 30 px before                                                                   |
| `size.input`        | `36px` (size.control-height.md) | Deprecated: Use size.control-height.md. The old field height, 38 px before                                                                          |
| `size.segment`      | `32px` (size.control-height.sm) | Deprecated: Use size.control-height.md for the segmented control's track; its segments fill it. The old segment height                              |
| `size.badge`        | `22px`                          | Height of a line badge; a disruption card header is at least this tall                                                                              |
| `size.badge-lg`     | `34px`                          | Large line badge height                                                                                                                             |
| `size.meter-track`  | `6px`                           | Height of a meter's, a progress bar's or a slider's track                                                                                           |
| `size.checkbox`     | `16px`                          | The box of a checkbox, and of a menu's checkbox item                                                                                                |
| `size.dialog-width` | `440px`                         | Widest a dialog or alert dialog gets: about 60 characters of body a line                                                                            |
| `size.vehicle-row`  | `52px`                          | Vehicle table row height (virtualised list relies on it)                                                                                            |
| `size.target-min`   | `24px`                          | Smallest touch or pointer target, from WCAG 2.2 target size (minimum)                                                                               |
| `size.target-touch` | `44px`                          | Minimum width and height of a control that opts into larger touch targets                                                                           |

<!-- /tokens -->
