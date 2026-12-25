# Notifications

**Status:** draft · **Owner:** Adil · **Files:** `notifications.html`, `ask-sheet.html`, `ios-prompt.html`, `notifications.js`

Opened from the bell on the feed.

- Top bar with back and "Notifications".
- One row per notification: head, text, sub line (time, or a hint), › . Tap opens what it's about: a dish (`dish:<id>`), a recipe card (`recipe:<id>`), a restaurant (`rest:<who>`) or a group (`group:<id>`).
- Footer: what buzzes and what stays silent.

## The 7 notifications

Each has its own switch in settings.

| Kind | When | Example |
|---|---|---|
| Review or comeback | A friend reviews your dish or answers you in a thread, or reviews from your link wait for your okay (one buzz per dish) | "mahdy reviewed your Hot Honey Pancakes" |
| Someone wants in | A friend request, or someone using a group link. Once per person | "noor wants to be friends", "lena wants to join croffle crew" |
| Clip of you | A friend shared a clip or review link with you in it, or okayed their face in yours. Once per dish | "jennah shared a clip with you in it" |
| Sunday Roast | Noon on Sunday, once per group with 3 dishes that week | "The Sunday Roast is in" |
| New dish | A friend posts. At most 2 a day in total; later ones only show in the feed | "mahdy posted Spicy Garlic Ramen" |
| Struggle meal night | 6 pm on Sunday and any other day your group picked. One a night, however many groups (`meal-night/SPEC.md`) | "Struggle meal night", "adil's already eating. What have you got?" |
| Streak nudge | Once a week at most, midweek or later, never at night | "jennah cooked this week · one more keeps sunday brunch going", "no rush, 4 days left" |

## The chomp note

30 minutes after you post, one silent note if friends chomped that dish: "3 friends chomped your Banana Croffle". One per dish. No sound, no vibration, no bell dot, and nothing if nobody did. Its switch is "Chomps, 30 minutes after you post · silent". Chomps land on your widget as they happen, and the notifications screen shows the count so far.

Single chomps and used freezes never send one. You see them in the app.

## Waiting on you

Above the rest: reviews from your link (**Look**, see `weblink/SPEC.md`), friend requests (**Accept**), people at a group link (**Let in**), clips with you in them (**Look**, see `clip-okay/SPEC.md`) and, if you're still a doodle, a nudge to snap your face. They keep the bell dot on.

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

## On iPhone

- The app saves its address as `apns:sandbox:<token>` in builds from Xcode and `apns:live:<token>` in TestFlight builds, because Apple sends to them through different servers.
- Tapping a notification opens the dish named in its `dish` field. If you're in the middle of a dish, a review, a comeback or stickers, nothing is lost: it says "Got it · that dish opens when you're done here", and opens it after.
- If Apple doesn't answer in 10 seconds, it says "Notifications didn't turn on. Try again in a minute" and the buttons work again. The time you spend on Apple's own question doesn't count.
- **It asks once**, after your first post, review or chomp, whichever comes first, and only when nothing else is going on. If the widget guide is due too, that goes first and this waits for your next visit. Two sheets never open in one visit.
- Review, comeback and new dish are the only ones for now, under one switch. There's no notifications screen yet.
- **Friend requests, a yes and group invites** open Friends, scrolled to that person or invite, which lights up for a moment. If you're already in the group, its page opens. In the middle of something, it waits like a dish does.
