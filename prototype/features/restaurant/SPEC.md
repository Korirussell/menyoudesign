# Restaurant (profile)

**Status:** draft · **Owner:** Adil · **Files:** `restaurant.html`, `restaurant.js`

Your restaurant is your profile (the You tab). A friend's restaurant opens from their name anywhere.

## Layout

- Restaurant name in handwriting. Drawn storefront: awning in the owner's colour, a window with their chef head, tap to poke, a door.
- **Greeting** button: the chef says their greeting in their chef voice with a bubble ("welcome to jennah's little oven"). Becomes **Stop**.
- Name, handle · kitchen name.
- **Yours only:** a small **Rename** above the sign, settings gear, simple counts: Dishes, Reviews, Weeks in a row, Closet (tap → closet).
- **Friend's only:** back, **⋯** (More sheet: report / block), and, if you share a group, the streak card: "6 weeks with croffle crew" and the week line.
- **Today's menu** (how many dishes, no maximum): today's dishes as tiles, 3 to a row (tap → dish). Yours ends with "+ Snap" (opens the camera). A friend with none says "Nothing from jennah yet today". It starts over at 4 am.
- **Your 2026 in food** and **Where to eat, ranked by your group** (yours only): see `year/SPEC.md` and `spots/SPEC.md`.
- **Before today:** every older dish as small tiles, 4 to a row (tap → dish), with the count.
- Parked behind `?later`: last month's recap (`recap/SPEC.md`) and the **Menu book:** the dish count, a search bar ("How did I make that?", or "What does jennah make?"), up to 3 chips for the foods made most ("pasta × 12"), and the 10 newest past dishes. Search, chips and count open the book; a dish opens its recipe card. See `menu-book/SPEC.md`.

## States

Yours, a friend's, greeting playing, no dishes today, in or not in this week.

## Stand-ins

Dish and review counts are counted from the mock data.

## New person

Stats are 0, with no older dishes.
