# Year

**Status:** draft · **Owner:** Kori · **Files:** `year.html`, `year.js` (the picture is drawn in `shared/year-canvas.js`)

"Your 2026 in food": a full-screen video of your year in food, about 20 seconds, made to send around. Opened from the You tab.

## The video

Same size and captions as a clip (see `share/SPEC.md`). It plays by itself:

1. The year in handwriting. "okay. my 2026 in food. be nice."
2. How many dishes, with your latest ones around the number. "23 dishes. 19 reviews. still cooking." With none: "not one review. cowards."
3. The food you made most. "pasta. 12 times. somebody check on me." Skipped under 3 times.
4. Your 3 best reviews: the friend's head pops out of the dish and says it. The best are the ones with the most comebacks, then a reaction, then the longest. One per dish, 2 per friend at most.
5. The dish most friends bit. "but this one? everybody bit it." Skipped if nothing got 2 bites.
6. "review my plate · menyou.app". "same time next year. bring napkins."

**Play it** replays, **Share it** records it as it plays and opens the phone's share sheet, or downloads it.

## Friends in it

The clip rule applies (`features/clip-okay`), and the okay is for this one video. Until a friend okays it they're a doodle in the house voice, named "a friend". Sharing sends them a buzz to okay their real face, and the next share uses it. Anyone who keeps out of clips or said no is left out, and so are blocked people and web guests. A line under the video says who is a doodle and who is left out.

## Rules

- Shows from December 1 to January 31, with 5 dishes or more in the year. It never buzzes.
- Only your own dishes.
- The monthly recap stays as it is, private to you.

## Simulated here

The year is fixed (`THIS_YEAR` in `shared/cook-day.js`), and the dishes only go back to September. Friends' reviews play as gibberish, like in clips.
