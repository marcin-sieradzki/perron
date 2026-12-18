# Primitive colours

The palette holds Perron's raw colour values. Every `color` token points at a palette step in each theme, so retuning a step moves every colour built on it. Components and apps never read the palette: they use the `color` tokens on [Semantic colours](semantic-colours.md), and a new need gets a new `color` token, never a palette value.

## Steps

A neutral ramp runs from `0` (white) to `950`. Five hues, blue, green, orange, red and yellow, have five steps each. Steps rise as the colour darkens, and each hue step has one job:

- **100**: light-theme tint.
- **300**: dark-theme fill and text.
- **500**: light-theme fill.
- **700**: light-theme text, 4.5:1 on every light surface.
- **900**: dark-theme tint.

Gaps in the neutral ramp are room for new steps. A translucent colour is written in full on its `color` token, with a palette step's components plus an alpha, and a test checks its RGB is a palette step.

## Neutral

<!-- tokens: palette.neutral.* -->

| Token                  | Value     | Use                                                                                                        |
| ---------------------- | --------- | ---------------------------------------------------------------------------------------------------------- |
| `palette.neutral.0`    | `#FFFFFF` | White: the light theme's raised surfaces and light label text on a dark fill                               |
| `palette.neutral.50`   | `#FAFBF9` | The light theme's page background, and the tint of its glass panels                                        |
| `palette.neutral.100`  | `#EBEEEB` | The light theme's inset wells; the dark theme's primary text and the ink of its hover layers and borders   |
| `palette.neutral.300`  | `#A2ADB1` | The dark theme's secondary text and the hover fill of its primary button                                   |
| `palette.neutral.350`  | `#909BA1` | Tertiary text in the dark theme: hints and captions at 4.5:1 on every dark surface                         |
| `palette.neutral.400`  | `#8B979E` | Pressed fill of a dark-theme primary button, between its hover step and the 500                            |
| `palette.neutral.500`  | `#74818A` | The middle of the grey ramp, held for a mid-tone no colour role needs yet                                  |
| `palette.neutral.550`  | `#606C74` | Tertiary text in the light theme: hints and captions at 4.5:1 on every light background                    |
| `palette.neutral.600`  | `#47535A` | The light theme's secondary text and the pressed fill of its primary button                                |
| `palette.neutral.700`  | `#283237` | The dark theme's inset wells and the light theme's primary-button hover fill                               |
| `palette.neutral.800`  | `#1D2428` | The dark theme's raised surfaces: panels, cards and fields                                                 |
| `palette.neutral.900`  | `#12181B` | Ink: the light theme's primary text, the dark theme's page background, and dark label text on a light fill |
| `palette.neutral.950`  | `#0A0E10` | The near-black under the scrim that dims the page behind a modal dialog                                    |
| `palette.neutral.1000` | `#000000` | Black, for label text on a mid-tone line colour that neutral 900 does not clear at 4.5:1                   |

<!-- /tokens -->

## Hues

<!-- tokens: palette.blue.* palette.green.* palette.orange.* palette.red.* palette.yellow.* -->

| Token                | Value     | Use                                                                                                                                               |
| -------------------- | --------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| `palette.blue.100`   | `#EEF4FF` | The light theme's info tint, behind an info alert                                                                                                 |
| `palette.blue.300`   | `#7FA6FF` | The dark theme's info fill and info text                                                                                                          |
| `palette.blue.500`   | `#2D5FC4` | The light theme's info fill: the edge and icon of an info alert                                                                                   |
| `palette.blue.700`   | `#2351AF` | The light theme's info text, 4.5:1 on every light background                                                                                      |
| `palette.blue.900`   | `#202D49` | The dark theme's info tint, behind an info alert                                                                                                  |
| `palette.green.100`  | `#E5FAEC` | The light theme's success tint, behind a success alert                                                                                            |
| `palette.green.300`  | `#3CCB80` | The dark theme's success fill and success text                                                                                                    |
| `palette.green.500`  | `#13915A` | The light theme's success fill: the edge and icon of a success alert                                                                              |
| `palette.green.700`  | `#067849` | The light theme's success text, 4.5:1 on every light background                                                                                   |
| `palette.green.900`  | `#133622` | The dark theme's success tint, behind a success alert                                                                                             |
| `palette.orange.100` | `#FEF1E4` | The light theme's warning tint, behind a warning alert                                                                                            |
| `palette.orange.300` | `#F0A43A` | The dark theme's warning fill and warning text                                                                                                    |
| `palette.orange.500` | `#B06A00` | The light theme's warning fill: the edge and icon of a warning alert                                                                              |
| `palette.orange.700` | `#965A00` | The light theme's warning text, 4.5:1 on every light background                                                                                   |
| `palette.orange.900` | `#3F280A` | The dark theme's warning tint, behind a warning alert                                                                                             |
| `palette.red.100`    | `#FEF0EC` | The light theme's danger tint, behind a danger alert                                                                                              |
| `palette.red.300`    | `#FF8655` | The dark theme's danger fill and danger text                                                                                                      |
| `palette.red.500`    | `#C2410C` | The light theme's danger fill: the edge and icon of a danger alert, an invalid field's edge                                                       |
| `palette.red.700`    | `#AD3600` | The light theme's danger text, 4.5:1 on every light background                                                                                    |
| `palette.red.900`    | `#452417` | The dark theme's danger tint, behind a danger alert                                                                                               |
| `palette.yellow.100` | `#FFF2DD` | The light theme's subtle brand tint, behind a highlighted row or note                                                                             |
| `palette.yellow.300` | `#F2B630` | The dark theme's brand fill, edge and text, and its bus colour                                                                                    |
| `palette.yellow.500` | `#D99A00` | The light theme's brand fill and bus colour; the dark theme's brand-button hover                                                                  |
| `palette.yellow.550` | `#C48A02` | Hover fill of a light-theme brand button, halfway from the fill to the pressed step                                                               |
| `palette.yellow.600` | `#B07B05` | Pressed fill of a light-theme brand button, the darkest yellow dark text still reads on at 4.5:1; also the dark-theme brand button's pressed fill |
| `palette.yellow.700` | `#896001` | The light theme's brand text and brand edge, 4.5:1 on every light background                                                                      |
| `palette.yellow.900` | `#3B2B07` | The dark theme's subtle brand tint, behind a highlighted row or note                                                                              |

<!-- /tokens -->
