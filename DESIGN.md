# Design

Borrowed from eatoutskg.gr and softened for daily reading: flat colour blocks, uppercase headlines whose letters drop into place, ink sketches that draw themselves, ruled lists whose active row turns dark, a coloured logo tab.

## Colour

Tokens live at the top of `css/app.css`. Reading areas stay pale; colour marks the block you are in.

| Token | Day | Evening |
|---|---|---|
| page | `#f1f5ef` | `#161916` |
| ink | `#20231f` | `#edf0e8` |
| apricot / blush / butter / mint | `#f6b48f` `#f7d3d6` `#f5e6a1` `#a9dcc0` | `#55321f` `#4b2d34` `#433c19` `#1f4531` |
| go (main action) | `#1f6b4c` | `#86d5ae` |

Evening (dark) is the default; Day and Follow phone are in settings.

## Type

Familjen Grotesk, one variable file. Headlines uppercase, weight 500. Body 16px.

## Motion

Plays only when a page is newly opened or a state changes. Transform, opacity and stroke only. Everything is visible without it.

## Do not

Labels above headlines, coloured side stripes, hard offset shadows, emoji as icons.
