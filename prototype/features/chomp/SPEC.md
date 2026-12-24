# Chomp

**Status:** draft · **Owner:** Kori (proposed) · **Files:** `chomp.js`, `chomp-view.js` (your own bite), `munch-view.js` and `muncher.html` (friends munching in the feed). The button is in `review/review-bar.html`, the bite marks in `shared/bites.js`

The app's like. One tap and your head takes a bite out of your friend's dish.

## Chomping

- **Chomp** is the big black button on friends' dishes, in the feed and on the dish screen. **Hold to review** and **Aa** sit next to it as outlines. You can't chomp your own.
- Double-tapping a friend's dish chomps it too. A single tap in the feed still opens it.
- Tap: your head swings in with its mouth open, bites with a crunch, chews twice while crumbs fall, and swings out. About 1.4 seconds.
- The bite mark stays for everyone. Each new chomp takes the next spot around the food (8 spots), so a popular dish gets eaten. In photo view the bites come out of the edge of the photo.
- One chomp per person per dish. The button then says "Chomped", and tapping it says "One chomp each · leave some for the others".
- Chomps are counted first: "3 chomps · 2 reviews". The dish screen shows who chomped, with their heads.
- A chomp is not a review: no streak, no XP, and no notification of its own.
- The cook finds out quietly on their widget (`widgets/SPEC.md`), plus one silent count 30 minutes after posting (`notifications/SPEC.md`).

## Caught munching

In the feed, friends who chomped a dish are still at it when you scroll up on them.

1. **Munching:** as a dish comes in from below, up to 4 heads chew on it at their bite marks and crumbs fall. More chomps, more crumbs.
2. **Caught:** when the middle of the dish passes about 60% of the way down the feed, they freeze with full cheeks and spit crumbs. About 0.6 seconds.
3. **Gone:** they run off to their side and leave their bite marks. Labels come back.

- A small pile of crumbs stays along the bottom of the dish, 9 crumbs per chomp up to 46, so you can tell a popular dish at a glance.
- The first dish in the feed is caught about 1.6 seconds after you open the app.
- Scroll well away and back up on it, and they're munching again.
- No sound and no haptic while scrolling.
- With Reduce Motion on, heads and falling crumbs are left out. The bite marks and the pile stay.
- Only in the feed. Widgets, clips and links show the bite marks alone.

## Stand-in

The food's edge is a rough oval per picture. The real app uses the cut-out's own outline.

## Decide on device

The haptic on the bite, the crunch volume, where exactly in the scroll they get caught, and whether it's still funny on the fortieth dish.

## On iPhone

- **Bite sizes:** hold Chomp for 0.4 seconds and Nibble, Chomp and Devour appear above it. The bite mark and your head are smaller or bigger to match. A tap or a double-tap on the dish is a plain chomp.
- **Mouth full:** right after your chomp, "talk with your mouth full" shows for 3 seconds with one starter line, **Hold to talk** and **Aa**. It stays while you're recording. If the mic question comes up and you tap Allow, it stays 8 more seconds so you can use it. It is skipped if you already reviewed.
- **Swat:** on your own dish, up to 4 friends keep munching at their bite marks. Tap one and they fly off for good. Once per friend per dish, and the chomp still counts.
- **Clean plate:** when everyone in the group except the cook has chomped, and that's at least 3 people, the food is gone and the plate shines. Tap it to bring the food, bites and munching heads back, and tap again to clean it. A small "tap to peek" sits on the plate until the first tap, then never shows again. In smaller groups the food and heads always stay. The app works this out from the chomps.
- Not built yet: friends munching on other people's dishes, crumbs under the dish, and the silent count 30 minutes after posting.
