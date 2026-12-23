# Notifications

**Status:** draft · **Owner:** Adil · **Files:** `notifications.html`, `ask-sheet.html`, `ios-prompt.html`, `notifications.js`

Opened from the bell on the feed.

- Top bar with back and "Notifications".
- One row per notification: head, text, sub line (time, or a hint), › . Tap opens what it's about: a dish (`dish:<id>`) or a restaurant (`rest:<who>`).
- Footer: "You get five kinds of buzz…"

## The 5 notifications

Each has its own switch in settings.

| Kind | When | Example |
|---|---|---|
| Review | A friend reviews your dish, or a web guest's review waits for your okay | "mahdy reviewed your Hot Honey Pancakes" |
| Friend request | Someone asks to be friends. Once per person | "noor wants to be friends" |
| Clip ask | A friend wants to share a clip of you. Once per clip | "jennah wants to share a clip of you" |
| New dish | A friend posts. At most 2 a day in total; later ones only show in the feed | "mahdy posted Spicy Garlic Ramen" |
| Streak nudge | Once a week at most, midweek or later, never at night | "adil cooked this week · keep your 6 weeks going", "no rush, 4 days left" |

Bites, replies, thank-yous, used freezes and clips shared by a friend you always say yes to never send one. You see them in the app.

## Waiting on you

Above the rest: a web guest's review to okay (**Listen**, see `weblink/SPEC.md`), friend requests (**Accept**) and friends who want to share a clip of you (**Watch**, see `share/SPEC.md`). They keep the bell dot on.

## Asking for permission

- After your **first post**, when you go back to the feed. Never during sign-up.
- Our own sheet first: "Hear it when adil reviews your dish?", what else buzzes, **Turn on notifications** and **Not now**.
- Only **Turn on notifications** opens the iPhone's own question, because iOS lets an app ask once.
- After Not now we don't ask again. Settings has a **Turn on** row. If the iPhone's question was refused, that row opens iPhone Settings.

- New ones go on top (the automatic review after posting adds one).

## Open questions

- Read/unread state and when the bell dot clears.
- Empty state.

## Empty

"Nothing yet. When a friend reviews your dish, it shows up here." The bell on the feed has no dot.
