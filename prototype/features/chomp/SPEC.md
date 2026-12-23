# Chomp

**Status:** draft · **Owner:** Kori (proposed) · **Files:** `chomp.js` (the button is in `review/review-bar.html`, the bite marks in `shared/bites.js`)

The smallest way to react: one tap and your head takes a bite.

- **Chomp** sits left of Hold to review on friends' dishes, in the feed and on the dish screen. You can't chomp your own.
- Tap: your head swings in with its mouth open, bites with a crunch, chews twice while crumbs fall, and swings out. About 1.4 seconds.
- The bite mark stays for everyone. Each new bite takes the next spot around the food (8 spots), so a popular dish gets eaten. In photo view the bites come out of the edge of the photo.
- One bite per person per dish. The button then says "Bitten", and tapping it says "One bite each · leave some for the others".
- Bites are counted next to reviews: "2 reviews · 1 bite".
- A bite is not a review: no streak, no XP, and no notification of its own.
- The cook finds out quietly: their home screen widget shows the dish with the new bite mark and who took it. See `widgets/SPEC.md`. 30 minutes after posting they get one silent count (see `notifications/SPEC.md`).

## Stand-in

The food's edge is a rough oval per picture. The real app uses the cut-out's own outline.

## Decide on device

The haptic on the bite, and the crunch volume.
