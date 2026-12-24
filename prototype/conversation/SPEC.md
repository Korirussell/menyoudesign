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

1. **Photo.** The dish lands on your own cloth.
2. **Set the table** (`set-table.js`). Type the name right on the cloth, then add real things if you want: Price, Place, Photo. Each lands in its own corner. Drag to move it, tap it once for the ✕, tap again to take it off. Next works with nothing added.
3. **The story.** Your head on the plate asks "What's the story?". Hold to talk, type, or skip.

- **Price:** type it, or snap the receipt. Only the place and the total are kept, on a small slip. The receipt photo is thrown away.
- **Place:** typed, or "It's homemade", on a round coaster. No location access.
- **Photo:** any photo, taped down as a polaroid. Only the group sees it, and it stays out of shared links and clips.

A drink can be posted as the dish itself, never as a side. Friends sip it instead of chomping it. That part is built in the iPhone app first and is not in this mockup yet, because Kori has not commented on its details (straws, sip sizes, the Food / Drink switch).

Tapping a thing on a friend's table brings it up close.

## The phone itself

- **Lights off** is mocha (`#4A342A`), switched by pulling a bead chain with a wooden knob.
- **Tilt** swings the chain, slides loose crumbs and leans the heads. The food and buttons stay still. Reduce Motion turns it off.

## The look

One dish fills the screen on a tablecloth, with a fine weave Kori wants kept as it is. The plate is big and the name sits below it in huge, tight, lowercase letters (45px instead of 56px over 24 letters, 32 letters at most). `conversation.html` wears it as `table-loud-below-mess`.

- **The cloth's colour is the poster's** (`cloth` on each person in the data), close to their chef hat.
- **The whole table:** pinch out, or tap the four squares, to see today's dishes side by side as one long patchwork cloth. Tap a plate, or pinch in on it, to drop back in.

## The mess

Stains belong to whoever is eating (`mess.js`). A faint mark shows up on the cloth while a person munches, and fades when they sit back down, so the cloth is clean once everyone is around the plate. It comes back, in the same spot, when they munch again. Your own chomp leaves one until you sit down. On your own dish, a friend's stain fades when you swat them off. In the whole table view everyone is munching, so the stains show. Bigger bites leave a bit more. Each person has their own kind of mess (`mess` in the data), in the food's sauce colour: crumbs, a cup ring, finger smears, a splat, oil drops, fork lines or a tooth print.

## Versions being compared

`tables.html` runs the six versions the look came from: Plain cloth, Picnic, Round table, Bright, Name below and Printed cloth. Names and options are in `tables.js`, styles in `tables.css`.

## The looks it was picked from

`looks.html` runs the same mockup in six looks: Tea shop, Sketchbook, Loud, Sticker book, Spray and Full table. Names and options are in `looks.js`, styles in `looks.css` under `data-look`. Nothing about how posts work changes between them, except that Full table shows one dish per screen. They stay only for comparing.

## Stand-ins

- Holding to talk uses a sample line. Typed words are real.
- The camera always takes the croffle and the same receipt, and three friends answer it.
- Tilt comes from a slider, or from the phone's own sensor where the browser allows it.
- Group photos are drawn from the chef heads.
- Mock days live in `data/conversation-days.json`.

## Open questions

- Claude's proposals, waiting for Kori: the receipt photo is never kept, group photos stay inside the group, and anyone in a photo can ask for it to come down (not mocked up).
- Voice reviews need their words written out on the phone for the bubbles. Which languages?
