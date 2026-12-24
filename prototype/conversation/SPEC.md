# Posts that talk (mockup)

**Status:** waiting for Kori's okay · **Owner:** Kori · **Open:** `prototype/conversation.html`

A separate mockup of the feed and posting, from Kori's notes of 2026-12-24. Nothing here is in the iPhone app yet. Once it's okayed, it replaces the feed, chomp, review and comeback parts of the prototype.

## A dish scrolls in

1. Everyone who chomped is munching on it, with bites missing and crumbs falling.
2. When it settles in front of you, they cough it back up. The food is whole and they sit around the plate.
3. The poster's head flies from the header to the middle of the plate, says their piece out loud, word by word, and goes back. This plays by itself only the first time you see the dish.
4. You look at the dish.
5. As it scrolls away, they go back to munching.

A dish with nothing said skips step 3. Scrolling past fast skips steps 2 and 3.

## On a dish

- **Chomp mark**, a mouth with teeth in the middle, with no pill around it. It snaps shut and turns red once you chomp. Tap for a chomp, hold for a bigger bite: nibble, chomp, devour. Double tap on the plate works too. Your bite stays until you scroll away.
- **Mic** opens "Hold and say it": hold, pick a starter line, or type. It glows for 3 seconds after your first chomp.
- **Play** runs the whole conversation in order, each head from its own seat.
- **Tap a face** to hear it and the answers to it. A small "..." marks someone you haven't heard.
- **Tap the plate** to hear the poster again. **Press and hold the plate** to read everything said.
- **Press and hold your own face** to hear it, say it again or take it back.
- **Your own dish:** friends keep eating until you swat each one off. The poster's part doesn't play by itself.

## Posting

Photo, then one screen: your head on the plate asks "What's the story?". Hold to talk, type, or skip. Then the name, an optional Homemade tag and an optional typed place. No location access.

## The phone itself

- **Lights off** is mocha (`#4A342A`), switched by pulling a bead chain with a wooden knob.
- **Tilt** swings the chain, slides loose crumbs and leans the heads. The food and buttons stay still. Reduce Motion turns it off.

## The look

Kori picked **Full table with Loud's giant names** (`table-loud`), and `conversation.html` wears it. One dish fills the screen on its own tablecloth and you flick to the next. The name sits on top in huge, tight, lowercase letters, over the top of a big plate. A name over 24 letters gets smaller type. The place and chomps sit bottom left, and mic, chomp and play share a see-through pill bottom right. Bubbles are black, the camera button is tomato, and in mocha the cloths go dark.

## Versions being compared

`tables.html` runs six versions of that look: Plain cloth, Picnic, Round table, Bright, Name below and Printed cloth. Names and options are in `tables.js`, styles in `tables.css`. The iPhone app waits until Kori picks one.

## The looks it was picked from

`looks.html` runs the same mockup in six looks: Tea shop, Sketchbook, Loud, Sticker book, Spray and Full table. Names and options are in `looks.js`, styles in `looks.css` under `data-look`. Nothing about how posts work changes between them, except that Full table shows one dish per screen. They stay only for comparing.

## Stand-ins

- Holding to talk uses a sample line. Typed words are real.
- The camera always takes the croffle, and three friends answer it.
- Tilt comes from a slider, or from the phone's own sensor where the browser allows it.
- Mock days live in `data/conversation-days.json`.

## Open questions

- Voice reviews need their words written out on the phone for the bubbles. Which languages?
