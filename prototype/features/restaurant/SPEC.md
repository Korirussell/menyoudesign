# Restaurant (profile)

**Status:** draft · **Owner:** Adil · **Files:** `restaurant.html`, `restaurant.js`

Your restaurant is your profile (the You tab). A friend's restaurant opens from their name anywhere.

## Layout

- Restaurant name in handwriting. Drawn storefront: awning in the owner's colour, a window with their chef head, tap to poke, a door.
- **Greeting** button: the chef says their greeting in their own gibberish with a bubble ("welcome to jennah's little oven"). Becomes **Stop**.
- Name, handle · kitchen name.
- **Yours only:** settings gear, simple counts: Dishes, Reviews, Best streak, Closet (tap → closet).
- **Friend's only:** back, **⋯** (More sheet: report / block), and the streak card: "6-week streak", the state ("adil cooked this week · post, review or reply to keep it", "you're in this week · waiting on …", "you're both in this week · kept ✓", or "Start a streak"), days left this week, and "1 streak freeze ready · saves you once if you miss a week".
- **Today's menu** (how many dishes, no maximum): today's dishes as tiles, 3 to a row (tap → dish). Yours ends with "+ Snap" (opens the camera). A friend with none says "Nothing from jennah yet today". It starts over at 4 am.
- **Your November, by your chef** (yours only): plays last month's recap. See `recap/SPEC.md`.
- **Menu book:** the dish count, a search bar ("How did I make that?", or "What does jennah make?"), up to 3 chips for the foods made most ("pasta × 12"), and the 10 newest past dishes. Search, chips and count open the book; a dish opens its recipe card. See `menu-book/SPEC.md`.

## States

Yours, a friend's, greeting playing, no dishes today, streak states.

## Stand-ins

"9 Best streak, weeks" is a fixed demo number. Dish and review counts are counted from the mock data.

## New person

Stats are 0 and the menu book says "Every dish you post is kept here".
