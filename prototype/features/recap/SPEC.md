# Recap

> **Parked behind `?later`** since 2026-12-23. Built and working, but on no screen in the first version.

**Status:** draft · **Owner:** Kori · **Files:** `recap.html`, `recap.js`

Your chef sums up last month in food. Opened from "Your November, by your chef" on the You tab.

## Pages

Your head sits at the bottom of every page and says its line in your gibberish. The page moves on by itself 1.5 seconds after the line ends. Tap the right side for the next page, the left for the one before, ✕ to close. Bars at the top show where you are.

1. **The month** in handwriting. "okay chef, let's talk about november"
2. **How many dishes,** the split by tag and up to 12 of them. "you put 7 dishes on the menu!"
3. **Most made,** "pasta × 4". "pasta, 4 times. we get it." Skipped if nothing was made twice.
4. **Who talked the most,** their head, their longest review and how many. "mahdy had the most to say". Skipped with no reviews.
5. **The favourite,** the dish with the most reviews and bites. "everybody wanted this one. make it again?" Skipped if nothing got any.
6. **The month as a menu,** up to 9 dishes and "and 3 more". "that was november. what's next?" Stays until **Done**.

## Rules

- Arrives on the 1st and stays until the next one. Needs 3 dishes in the month, otherwise the row doesn't show.
- Only your own dishes. Blocked people and web guests are left out.
- No notification, and nobody else can see it. It has no share button. The one to share is the yearly video (see `year/SPEC.md`).

## Simulated here

"Last month" is a fixed November (`LAST_MONTH` in `shared/cook-day.js`).
