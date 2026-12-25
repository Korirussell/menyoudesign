# Style

The iPhone app looks like a table, not like an app: your food on a woven cloth, giant tight lettering, and real things lying around. The first look (white pages, thin ink lines, crayon) lives on only in the HTML prototype. Where the two differ, the iPhone app is right.

## Rules

1. **Every page is a tablecloth.** `Cloth`, with its fine weave, fills the whole screen. A page about someone uses that person's own cloth. Joining walks through a set: mango, matcha, pink, sky, then the cloth of the hat you pick. No white pages.
2. **Titles are giant.** Archivo at weight 900, tight and lowercase, left-aligned (`BigTitle` on a page, `SheetTitle` on a sheet). Everything else is Archivo at 500 to 800.
3. **One tomato button.** The one thing to do next is `.main`, a tomato pill. The other real choice is `.second`, a black pill. Everything else is `.clear`, a see-through pill. Never two tomato buttons on one page, apart from the camera in the dock.
4. **Real things, not boxes.** Text you have to read or fill in is on a paper slip held with tape (`onPaperSlip`). Hats sit on coasters, people sit on plates. No outlined boxes and no thin divider lines.
5. **See-through on cloth.** Rows and small controls are paper at 60%, so the weave shows. Corners are round: 20 for rows, 28 for pictures, 38 for sheets.
6. **People are chef heads.** A cut-out sticker of the real head, hair and ears included, with a white edge, an ink line and a chef hat. Never a circle.
7. **The chomp and the sip are the logo.** Solid, black, and the same height: teeth for food, a glass with a straw for drinks. Both turn tomato when you've had yours.
8. **Bubbles are black** with white words, cream with dark words when the lights are off.
9. **Handwriting is only for what someone wrote,** like the caption on a taped photo.
10. **Motion is small and bouncy.** Heads pop, sheets come up from the bottom with a dimmed page behind, the mouth flaps while talking.
11. **Copy is short.** "Hold to review", "everything before today · still good". Separators are " · ".

## Lights off

The iPhone app has a dark mode, switched by the light cord on the feed. It's the same table in a warm mocha kitchen: each cloth keeps a quarter of its colour.

| Name | Light | Dark | Used for |
|---|---|---|---|
| `paper` | `#FFFFFF` | `#4A342A` | Slips, sheets, text on black pills |
| `ink` | `#1A1A1A` | `#FBF1E4` | Text, black pills, the teeth and the glass |
| `soft` | `#555555` | `#E3D2C1` | Softer text on cloth |
| `quiet` | `#757575` | `#CDB7A4` | Hints in fields, softer text on paper |
| `tomato` | `#FF4526` | `#F47A5E` | The main button, chomped, the step you're on |
| `tray` | `#F7F7F7` | `#E9E2D8` | Behind stickers in the picker, so ink ones show |
| `coaster` | `#FFF9EC` | `#FFF9EC` | Coasters |
| `pen` | `#1A1A1A` | `#1A1A1A` | Lines drawn on real things |

- **Things stay the colour they are.** Plates, hats, stickers, food and the white edge on faces look the same day or night, and their outlines use `pen`, never `ink`.
- Every screen uses these names from `ios/MenYou/Core/Style.swift`. Cloth colours are in `Features/Table/Cloth.swift`.
- The widget has no light cord, so it follows the phone's own dark mode.

## Sizes

- Phone frame: 390×844. Status bar 47px. Top bar 50px. Tab bar 84px.
- Side padding 16 to 18. Body text 15 to 16, nothing smaller than 13 apart from a few labels (12). Buttons are 48 to 56 tall, and anything you tap is at least 44.
- On the phone, text grows with the iPhone's own text size, up to about a quarter bigger. The dish card and speech bubbles don't. A bubble longer than 40 letters uses smaller text so it never covers a face.
- With Reduce Motion on, peeking and munching heads hold still and a swatted friend fades instead of flying off.

## Where the pieces live

- The iPhone app's shared pieces: `ios/MenYou/Core/Style.swift` (buttons, titles, slips, bubbles, sheets) and `ios/MenYou/Features/Table` (cloth, giant names, things on the table). `ios/MenYouWidget/Shared` links to the ones the widget uses, so there is only one copy.
- Shared CSS classes: `prototype/styles.css`.
- Art: `prototype/assets/art`, food photos `prototype/assets/photos` (credits in `CREDITS.md` there), faces `prototype/assets/faces`.
- Reference screenshots of every screen: `screenshots/`.
