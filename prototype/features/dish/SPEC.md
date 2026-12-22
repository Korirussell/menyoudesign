# Dish

**Status:** draft · **Owner:** Kori · **Files:** `dish.html`, `dish.js`

One dish in full, with every review.

## Layout

- Top bar: back, dish name, **⋯** (More sheet).
- "From <restaurant> ›" (tap → their restaurant), dish name, caption (full text, tap to hear it, same as the feed).
- Tags: time ago, reviews and bites.
- The dish card, same as the feed. Playing a review pops the reviewer's head out of the plate here too.
- **Reviews** list with count. Each row: head (tap to poke), name, transcript, duration pill ("typed" for a typed review, which plays in the reviewer's gibberish). Tap the row to play just that review; the pill turns black with ■ while playing. If the cook replied, their reaction sits on the reviewer's head and their thank-you is a small pill under the row.
- On your own dish each friend's review has **Reply** (see `reply/SPEC.md`). **Share** shows on reviews you can turn into a video (see `share/SPEC.md`).
- No reviews: "No reviews yet. Be the first to say something."

## Bottom bar

- Friend's dish: "adil reviewed you · 31 hours to review back" when it's your turn, then **Chomp**, **Hold to review** and **Aa**.
- Your dish: "Your dish · tap Reply to thank a friend" and **See your restaurant**.

## States

Friend's dish, your dish, playing a review, no reviews. Opening the dish marks it seen.
