# Takeout spots

**Status:** draft · **Owner:** Kori · **Files:** `spots.html`, `spots.js`

"Takeout, ranked": where your group orders from, best first. One list per group, made from the order cards people already fill in. Nobody maintains it.

## Opening it

- "Takeout, ranked by your group" (or "your groups") on the You tab, with who is winning.
- "Takeout, ranked" on a group's sheet, with that group's winner.
- "No. 1 on the croffle crew takeout list" on an order card, for the first group that has it.
- In several groups, chips at the top switch between them.

## A row

- Its place in handwriting, the spot, and what to get: the newest order someone would get again.
- One quote, the newest caption from there: mahdy: "worth the line, twice".
- Heads of everyone who said, faded if they said skip, then "2 would order again · 1 says skip" or "nobody's said yet", and "2 orders · last one yesterday".
- Tap → that order card.

## Ranking

- Each person counts once per spot, by their newest **Order again** or **Skip**. Again is +1, skip is −1.
- Ties: more people who'd order again, then more orders, then the newest.
- Below zero goes under "Don't", at the bottom.
- Only takeout with a place counts, from you and the people in that group. Someone who leaves takes their orders with them. Blocked people and reported dishes never count.
- Spots match by name, ignoring capitals and a "The" in front. The order sheet offers the group's spots to tap, so one place doesn't end up twice.

## Empty

"Nothing here yet. Tag a dish Takeout and say where it's from." With nothing to rank, the You tab row doesn't show.

## Data

Nothing new. It's worked out from takeout dishes: `recipe.place`, `recipe.text`, `caption` and `verdict`.
