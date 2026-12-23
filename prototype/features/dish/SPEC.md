# Dish

**Status:** draft · **Owner:** Kori · **Files:** `dish.html`, `dish.js`

One dish in full, with every review.

## Layout

- Top bar: back, dish name, **⋯** (More sheet).
- "From <restaurant> ›" (tap → their restaurant), dish name, caption (full text, tap to hear it, same as the feed).
- On a friend's dish, a line to its card: "How adil made it ›", "Where mahdy got it · order again ›", or "Recipe card ›" next to **Ask how they made it** when there's no recipe yet (see `menu-book/SPEC.md`).
- On your own dish with a review and no recipe, the box that asks for it (see `menu-book/SPEC.md`).
- Tags: Cooked, Takeout or Dorm hack, time ago, reviews and bites.
- The dish card, same as the feed. Playing a review pops the reviewer's head out of the plate here too.
- **Reviews** list with count. Each row: head (tap to poke), name, transcript, duration pill ("typed" for a typed review, which plays in the reviewer's gibberish). Tap the row to play just that review; the pill turns black with ■ while playing. The cook's reaction sits on the reviewer's head. Comebacks sit under the review, each with a small head and its own pill.
- **Comeback** adds a line to that review's thread (see `comeback/SPEC.md`). **Share** shows on reviews you can turn into a video (see `share/SPEC.md`).
- No reviews: "No reviews yet. Be the first to say something."

## Bottom bar

- Friend's dish: the group's week ("sunday brunch · jennah's in · one more keeps it · 4 days left") while a group you share still needs someone, then **Chomp**, **Hold to review** and **Aa**.
- Your dish: **Review my plate · share the link** (see `weblink/SPEC.md`), then **Recipe card** and **Play all reviews** (only **Recipe card** with no reviews).
- Reviews from your link wait in a box above the reviews, each with **Okay** and ✕. After an okay it's a normal row, still with **Remove** (see `weblink/SPEC.md`).

## States

Friend's dish, your dish, playing a review, no reviews. Opening the dish marks it seen.
