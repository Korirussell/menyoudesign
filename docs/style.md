# Style

The look is HEYTEA-like: a clean white page with thin ink drawing and a few crayon scribbles. If a new screen looks like a normal app with rounded grey cards, it's wrong.

## The feed since 2026-12-24

Kori picked a new look for the feed, and it wins over the rules below wherever they differ. It lives in `prototype/conversation.html`.

- One dish fills the screen on a coloured cloth with a faint weave. Each person has their own cloth colour, close to their hat. In mocha, 24% of the cloth goes over `#3A271E`.
- Dish names are Archivo 900 at 88% width, 56px on an 84% line, letter spacing -0.058em, all lowercase. Over 24 letters they drop to 45px.
- The name sits below the plate.
- Things on the cloth look real: a white paper slip, a round coaster, a taped polaroid. Each starts in its own corner of the plate. Mess is the sauce colour at 36%, 30% in mocha. It shows in 0.3 seconds and fades in 0.7.
- The other text is Archivo 500 to 700. The logo is lowercase, heavy and slanted.
- Speech bubbles are black with white words, cream in mocha. The camera button is tomato `#FF4526`, `#F47A5E` in mocha.
- The chomp, mic and play buttons share one see-through pill.

Screens nobody has redrawn yet still follow the rules below.

## Rules

1. **White first.** The background is `#FFFFFF`. Cards are `#F7F7F7` with a 4px radius, or no card at all. No gradients, no drop-shadow cards, no coloured screens.
2. **Ink is `#1A1A1A`**, lines 1.2 to 1.6px, round caps and joins. Secondary text is `#8A8A8A`, tertiary `#9A9A9A` to `#B0B0B0`, dividers `#F0F0F0`.
3. **Buttons are black pills** (`.btn`: 50px tall, fully round, white text). Secondary actions are outline pills (`.obtn`, `.btn.ghost`). Small toggles and chips are outlined, filled black when on.
4. **Colour comes only from food and crayon.** Crayon scribbles sit behind dishes (`assets/art/blob_*.svg`). Awnings, hats and table cloths carry the soft palette: coral `#E8837A`, pink `#EFA3BD`, mango `#F7DA92`, matcha `#C6E0BE`, sky `#86B3DE`, charcoal `#5A5A5A`.
5. **Dishes are annotated.** Ingredients get labels joined to the dish by a thin grey leader line (`#B5B5B5`) ending in a small open circle. Small grey sub-label above, ingredient name below. Up to 4, in fixed slots (`data/label-slots.json`).
6. **People are chef heads.** A cut-out sticker of the real head, hair and ears included, with a thin white edge and an ink line around it, and a chef hat drawn on top, tilted −8°. Never a circle. Level badges are held until after launch. In big moments, the head gets a stick-figure body (poses: stand, carry, cheer, mic).
7. **Handwriting is rare.** `Nanum Pen Script` only for the logo and one-line moments ("on the menu", "level up"). Everything else is Inter at 300–500 weight.
8. **Motion is small and bouncy.** Heads pop (`.pop`), sheets slide up from the bottom, the mouth flaps while talking. Nothing slides in from the side.
9. **Sheets come from the bottom** with a grab bar and a dimmed scrim. Never side panels.
10. **Copy is lowercase-friendly and short.** "Hold to review", "Your table's empty", "everything before today · still good". Separators are " · ".

## Lights off

The iPhone app has a dark mode, switched by the light cord on the feed. It's a warm kitchen at night, not the light page inverted.

| Name | Light | Dark | Used for |
|---|---|---|---|
| `paper` | `#FFFFFF` | `#171411` | Backgrounds, text on black pills |
| `ink` | `#1A1A1A` | `#F3EDE4` | Text, lines, filled pills |
| `soft` | `#555555` | `#C2B9AD` | Softer text |
| `quiet` | `#8A8A8A` | `#A39A8E` | Secondary text |
| `faint` | `#9A9A9A` | `#91887D` | Counters, hints |
| `pale` | `#B0B0B0` | `#7A7268` | Icons that aren't picked |
| `edge` | `#D8D8D8` | `#4B443D` | Field and box outlines |
| `line` | `#EFEFEF` | `#2D2823` | Dividers |
| `card` | `#F7F7F7` | `#221E1A` | Behind dishes |
| `sheet` | `#F7F7F7` | `#E9E2D8` | Behind stickers in the picker, so ink ones show |
| `pen` | `#1A1A1A` | `#1A1A1A` | Lines drawn on real things |

- **Things stay the colour they are.** Plates, hats, stickers, food and the white edge on faces look the same day or night, and their outlines use `pen`, never `ink`.
- Every screen uses these names from `ios/MenYou/Core/Style.swift`. No loose colour codes in a screen.

## Sizes

- Phone frame: 390×844. Status bar 47px. Top bar 50px. Tab bar 84px.
- Side padding 16–18px. Body text 15px. Small text 11.5–13px.
- On the phone, text grows with the iPhone's own text size, up to about a quarter bigger. The dish card and speech bubbles don't. A bubble longer than 40 letters uses smaller text so it never covers a face.
- With Reduce Motion on, peeking and munching heads hold still and a swatted friend fades instead of flying off.
- Dish card: full width, 292px tall.

## Where the pieces live

- Shared CSS classes: `prototype/styles.css`.
- Art: `prototype/assets/art`, food photos `prototype/assets/photos` (credits in `CREDITS.md` there), faces `prototype/assets/faces`.
- Reference screenshots of every screen: `screenshots/`.
