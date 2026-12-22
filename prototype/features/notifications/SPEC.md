# Notifications

**Status:** draft · **Owner:** Adil · **Files:** `notifications.html`, `notifications.js`

Opened from the bell on the feed.

- Top bar with back and "Notifications".
- One row per notification: head, text, sub line (time, or a hint), › . Tap opens what it's about: a dish (`dish:<id>`) or a restaurant (`rest:<who>`).
- Footer: "Only three things ever buzz you…"

## The only 3 notifications

| Kind | When | Example |
|---|---|---|
| Review | A friend reviews your dish | "mahdy reviewed your Hot Honey Pancakes" |
| New dish | A friend posts. At most 2 a day in total; later ones only show in the feed | "mahdy posted Spicy Garlic Ramen" |
| Streak nudge | Once per window, with time to spare, never at night | "adil's still waiting on you · 12 days", "no rush, 31 hours left" |

Bites, replies, thank-yous and used freezes never send one. You see them in the app.

- New ones go on top (the automatic review after posting adds one).

## Open questions

- Read/unread state and when the bell dot clears.
- Empty state.

## Empty

"Nothing yet. When a friend reviews your dish, it shows up here." The bell on the feed has no dot.
