# Style

The look is HEYTEA-like: a clean white page with thin ink drawing and a few crayon scribbles. If a new screen looks like a normal app with rounded grey cards, it's wrong.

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

## Sizes

- Phone frame: 390×844. Status bar 47px. Top bar 50px. Tab bar 84px.
- Side padding 16–18px. Body text 15px. Small text 11.5–13px.
- Dish card: full width, 292px tall.

## Where the pieces live

- Shared CSS classes: `prototype/styles.css`.
- Art: `prototype/assets/art`, food photos `prototype/assets/photos` (credits in `CREDITS.md` there), faces `prototype/assets/faces`.
- Reference screenshots of every screen: `screenshots/`.
