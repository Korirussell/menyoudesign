# Where to eat

**Status:** draft · **Owner:** Kori · **Files:** `spots.html`, `spots.js`

"Where to eat, ranked": the takeout spots and dining halls your group goes to, best first. One list per group, made from dishes people already posted. Nobody maintains it.

## Getting on the list

Posting never asks. **Ate out? Rank it** sits on the last camera step and on your own dish. It opens one sheet: **Takeout** or **Dining hall**, the place (the group's known places show as chips), what to get (optional), and **Order again** or **Skip** (**Get it again** for a dining hall). The dish then gets a Takeout or Dining hall tag and a small card with the same facts.

## Opening it

- "Where to eat, ranked by your group" (or "your groups") on the You tab, with who is winning.
- "Where to eat, ranked" on a group's sheet, with that group's winner.
- "No. 1 on the croffle crew list" on a dish's card, for the first group that has it.
- In several groups, chips at the top switch between them. Under them, **All · Takeout · Dining halls**.

## A row

- Its place in handwriting, the spot, and what to get: the newest order someone would get again.
- Heads of everyone who said, faded if they said skip, then "2 would go again · 1 says skip" or "nobody's said yet".
- "Dining hall · 2 visits · last one 4 days ago".
- Tap → that dish's card.

## Ranking

- Each person counts once per spot, by their newest answer. Again is +1, skip is −1.
- Ties: more people who'd go again, then more visits, then the newest.
- Below zero goes under "Don't", at the bottom.
- Only dishes with a place count, from you and the people in that group. Someone who leaves takes theirs with them. Blocked people and reported dishes never count.
- Spots match by name, ignoring capitals and a "The" in front.

## Empty

"Nothing here yet. On a dish you ate out, tap "Ate out? Rank it"." With nothing to rank, the You tab row doesn't show.

## Data

Nothing new. It's worked out from dishes: `source`, `recipe.place`, `recipe.text` and `verdict`.
