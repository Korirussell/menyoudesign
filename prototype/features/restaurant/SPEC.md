# Restaurant (profile)

**Status:** draft · **Owner:** Adil · **Files:** `restaurant.html`, `restaurant.js`

Your restaurant is your profile (the You tab). A friend's restaurant opens from their name anywhere.

## Layout

- Restaurant name in handwriting. Drawn storefront: awning in the owner's colour, a window with their chef head, tap to poke, a door.
- **Greeting** button: the chef says their greeting in their own gibberish with a bubble ("welcome to jennah's little oven"). Becomes **Stop**.
- Name, handle · kitchen name.
- **Yours only:** settings gear, simple counts: Dishes, Reviews, Best streak, Closet (tap → closet).
- **Friend's only:** back, **⋯** (More sheet: report / block), and the streak card: "12-day review streak", the state ("adil reviewed you · your turn, no rush", "you reviewed · waiting on …", "you both reviewed · kept ✓", or "Start a review streak"), hours left, and "1 streak freeze ready · saves you once if time runs out".
- **Today's menu** (N of 3 · resets at 4 am): today's dishes as tiles (tap → dish), empty slots say "+ Snap" on yours (opens the camera) and "Empty" on friends'.
- **Menu book:** the dish count, a search bar ("How did I make that?", or "What does jennah make?"), up to 3 chips for the foods made most ("pasta × 12"), and the 10 newest past dishes. Search, chips and count open the book; a dish opens its recipe card. See `menu-book/SPEC.md`.

## States

Yours, a friend's, greeting playing, no dishes today, streak states.

## Stand-ins

"21 Best streak" is a fixed demo number. Dish and review counts are counted from the mock data.

## New person

Stats are 0 and the menu book says "Every dish you post is kept here".
