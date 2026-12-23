# Notifications

**Status:** draft · **Owner:** Adil · **Files:** `notifications.html`, `ask-sheet.html`, `ios-prompt.html`, `notifications.js`

Opened from the bell on the feed.

- Top bar with back and "Notifications".
- One row per notification: head, text, sub line (time, or a hint), › . Tap opens what it's about: a dish (`dish:<id>`), a recipe card (`recipe:<id>`), a restaurant (`rest:<who>`) or a clip a friend shared of you (`clip:<dish>/<who>`).
- Footer: what buzzes and what stays silent.

## The 5 notifications

Each has its own switch in settings.

| Kind | When | Example |
|---|---|---|
| Review or comeback | A friend reviews your dish or answers you in a thread, or a web guest's review waits for your okay | "mahdy reviewed your Hot Honey Pancakes" |
| Someone wants in | A friend request, or someone using your group link. Once per person | "noor wants to be friends", "lena wants to join your group" |
| Recipe ask | A friend taps "Ask how they made it". Once per dish, however many ask | "adil wants to know how you made your Hot Honey Pancakes" |
| New dish | A friend posts. At most 2 a day in total; later ones only show in the feed | "mahdy posted Spicy Garlic Ramen" |
| Streak nudge | Once a week at most, midweek or later, never at night | "adil and jennah are in this week · one more keeps your 6 weeks", "no rush, 4 days left" |

## The bite note

30 minutes after you post, one silent note if friends bit that dish: "3 friends bit your Banana Croffle". One per dish. No sound, no vibration, no bell dot, and nothing if nobody bit. Its switch is "Bites, 30 minutes after you post · silent". Bites land on your widget as they happen, and the notifications screen shows the count so far.

Single bites, used freezes and clips a friend shared of you never send one. You see them in the app.

## Waiting on you

Above the rest: a web guest's review to okay (**Listen**, see `weblink/SPEC.md`), friend requests (**Accept**), people at the group link (**Let in**) and, if you're still a doodle, a nudge to snap your face. They keep the bell dot on.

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
