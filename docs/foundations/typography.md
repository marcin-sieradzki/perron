# Typography

Three families, self-hosted. Familjen Grotesk is for headings and the wordmark, Schibsted Grotesk for text and labels, and JetBrains Mono for data. Fonts load from this package, never from Google Fonts, which would send visitors' IP addresses to Google.

## Roles

Seventeen roles, one per job. Set every piece of text with a role, either as a class (`perron-typography-body`) or as a composite custom property (`font: var(--perron-typography-body)` plus `letter-spacing: var(--perron-typography-body-tracking)`).

- Anything people compare down a column is a `data` role: times, countdowns, counts, delays, percentages. They use tabular figures, so columns line up.
- `overline` sets its text in capitals: the class adds `text-transform: uppercase`, and with the custom property you add it yourself. Write the source text in sentence case.
- `lead` is for the paragraph under a page title, on the docs website and any long-form screen. `body` stays at 14 px for sentences and inputs, so a page intro never borrows a heading role or a raw size.
- On phones, `display` and `data-xl` step down to `font.size.800`, and `stat` to `font.size.600`. These are the only places a component reaches for a size directly.

<!-- tokens: typography.* -->

| Role                    | Family            | Weight | Size  | Line height | Tracking | Use                                                                         |
| ----------------------- | ----------------- | ------ | ----- | ----------- | -------- | --------------------------------------------------------------------------- |
| `typography.display`    | Familjen Grotesk  | 700    | 48 px | 1.15        | -0.96 px | Hero headline. Steps down to font.size.800 on phones.                       |
| `typography.heading-lg` | Familjen Grotesk  | 700    | 24 px | 1.15        | -0.48 px | Dialog and page titles                                                      |
| `typography.heading-md` | Familjen Grotesk  | 600    | 20 px | 1.15        | -0.3 px  | Panel titles: a stop or a destination. The wordmark is heading-md set bold. |
| `typography.heading-sm` | Schibsted Grotesk | 600    | 14 px | 1.3         | 0 px     | Card titles, such as a disruption                                           |
| `typography.lead`       | Schibsted Grotesk | 400    | 16 px | 1.5         | 0 px     | Page intros: the paragraph under a page title on long-form screens          |
| `typography.body`       | Schibsted Grotesk | 400    | 14 px | 1.5         | 0 px     | Sentences in panels and dialogs, and the text typed into inputs             |
| `typography.body-sm`    | Schibsted Grotesk | 400    | 13 px | 1.5         | 0 px     | Supporting sentences: the line under a title, disruption details            |
| `typography.caption`    | Schibsted Grotesk | 400    | 12 px | 1.5         | 0 px     | Notes, second lines in rows, legend descriptions, map credits               |
| `typography.label`      | Schibsted Grotesk | 600    | 13 px | 1.3         | 0 px     | Buttons, tabs, chips and names in lists                                     |
| `typography.label-sm`   | Schibsted Grotesk | 500    | 12 px | 1.3         | 0 px     | Legend items, field and stat labels, tooltips                               |
| `typography.overline`   | Schibsted Grotesk | 600    | 11 px | 1.3         | 0.88 px  | Section headings and tags, set in capitals                                  |
| `typography.badge`      | Schibsted Grotesk | 700    | 12 px | 1           | 0.12 px  | The line name inside a line badge, such as M1 or 5C                         |
| `typography.stat`       | Schibsted Grotesk | 600    | 28 px | 1.15        | -0.84 px | Key figures. Steps down to font.size.600 on phones.                         |
| `typography.data-xl`    | JetBrains Mono    | 600    | 48 px | 1           | -1.92 px | Kiosk clock. Steps down to font.size.800 on phones.                         |
| `typography.data-lg`    | JetBrains Mono    | 600    | 16 px | 1.15        | 0 px     | Top bar clock, departure countdowns                                         |
| `typography.data`       | JetBrains Mono    | 500    | 12 px | 1.3         | 0 px     | Times, delays, counts and percentages in lists and tables                   |
| `typography.data-sm`    | JetBrains Mono    | 500    | 11 px | 1.3         | 0 px     | Counts in chips and tabs, chart axes, the time under a countdown            |

<!-- /tokens -->

## Families and weights

<!-- tokens: font.family.* font.weight.* -->

| Token                  | Value                                                                       | Use                                                                                               |
| ---------------------- | --------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| `font.family.display`  | `Familjen Grotesk, Schibsted Grotesk, system-ui, sans-serif`                | Display: headings and the wordmark                                                                |
| `font.family.body`     | `Schibsted Grotesk, system-ui, -apple-system, Segoe UI, Roboto, sans-serif` | Sentences, labels, controls and small headings: every role but the large headings and the figures |
| `font.family.data`     | `JetBrains Mono, ui-monospace, SF Mono, Menlo, Consolas, monospace`         | Data: times, countdowns, counts and data ages. Always tabular figures.                            |
| `font.weight.regular`  | `400`                                                                       | Running text: lead, body and caption sentences                                                    |
| `font.weight.medium`   | `500`                                                                       | Controls, list titles, data                                                                       |
| `font.weight.semibold` | `600`                                                                       | Labels, small headings, overlines and key figures                                                 |
| `font.weight.bold`     | `700`                                                                       | Display titles, wordmark, line badges                                                             |

<!-- /tokens -->

## Sizes

Sizes come from one scale, numbered like the spacing scale: the number divided by 100 is the size in 4 px units, so `font.size.400` is 16 px. Roles use it.

<!-- tokens: font.size.* -->

| Token            | Value  | Use                                                                      |
| ---------------- | ------ | ------------------------------------------------------------------------ |
| `font.size.275`  | `11px` | Overlines and tags, counts in chips and tabs, chart axes                 |
| `font.size.300`  | `12px` | Captions, small labels, line badges and figures in lists and tables      |
| `font.size.325`  | `13px` | Labels of buttons, tabs, chips and list rows, and supporting sentences   |
| `font.size.350`  | `14px` | Body text in panels and dialogs, text typed into fields, and card titles |
| `font.size.400`  | `16px` | Page intros, the top bar clock and departure countdowns                  |
| `font.size.500`  | `20px` | Panel titles, such as a stop, and the wordmark                           |
| `font.size.600`  | `24px` | Dialog and page titles, and a stat's figure on phones                    |
| `font.size.700`  | `28px` | A stat's key figure                                                      |
| `font.size.800`  | `32px` | The hero headline and the kiosk clock on phones                          |
| `font.size.1200` | `48px` | The hero headline and the kiosk clock                                    |

<!-- /tokens -->

## Line heights

Four line heights. Use `none` for single lines in a fixed box, `tight` for headings and figures, `snug` for labels and data, and `normal` for running text.

<!-- tokens: font.line-height.* -->

| Token                     | Value  | Use                                                       |
| ------------------------- | ------ | --------------------------------------------------------- |
| `font.line-height.none`   | `1`    | Single lines in a fixed box: line badges, the kiosk clock |
| `font.line-height.tight`  | `1.15` | Headings, key figures and clocks                          |
| `font.line-height.snug`   | `1.3`  | Labels, small headings and data                           |
| `font.line-height.normal` | `1.5`  | Running text that wraps: lead, body and caption sentences |

<!-- /tokens -->
