# Feed

**Status:** draft · **Owner:** Kori · **Files:** `feed.html`, `feed.js`

The home tab. Friends' dishes, newest first, ready to review.

## Header

- **MenYou** logo in handwriting, left.
- **Friends pill:** up to 3 friends' heads plus a flame and the number of friends where it's your turn. Opens the friends sheet.
- **Bell** with a coral dot. Opens notifications.

## Dish card (one per post)

- Row: author head (with level badge), name ("you" for your own), restaurant · time ago. Tap → their restaurant (yours → You tab).
- Flame and streak days if it's your turn with this friend.
- **⋯** opens the More sheet (report / block).
- The dish as the owner styled it (view, background, stickers; see `camera/SPEC.md`), with up to 4 ingredient labels. Tap → dish screen.
- Dish name (tap → dish screen) and plating dots (1–3 filled).
- Caption line, one line with an ellipsis. A mic icon and duration pill for a voice caption, a speech-bubble icon for a typed one. Tap it: the owner's head pops out of the plate and says it (voice note, or typed text in their gibberish).
- Reviewer heads (up to 4), "N voice reviews", and **Play all**, which plays every review in order: each reviewer's head pops out of the plate with a speech bubble and a flapping mouth for about 3.5 seconds. During play the button says **Stop**.
- **Hold to review** (black pill) on friends' dishes, with a round **Aa** button beside it to type a review instead. "Hold to re-record" once you've reviewed. See `review/SPEC.md`.
- Your own dish with no reviews shows a dashed box: "Your dish is on friends' home screens · waiting for reviews".
- End of list: "You're all caught up".

## States

- **Normal:** posts from friends and you, sorted by minutes ago.
- **Empty** (no posts, or the "Show the empty feed" demo switch in settings): a drawn table with your chef carrying a plate, "Your table's empty", **Invite friends** (opens the friends sheet), "or post your first dish", and your invite link with **Copy**.
- **New person:** the founders' welcome dish (kori & adil, "just for you"), with a review from Adil that says "hold below and you pop out here". You can play it, hold to review or type, like any dish. Below it, "Next up: your friends' dishes" with **Invite friends** and "or post your first dish". The friends pill says "+ Add" and the bell has no dot. The welcome dish leaves the feed once a friend's first dish arrives (not in the prototype).
- Your own dish while you have no friends says "On your menu · invite friends so they can review it".
- Blocked people's posts and posts you reported are never shown.

## Data

Posts (author, dish, caption and its kind, image, view, background, stickers, plating, labels, reviews, time), friends, streaks, what you've seen.

## Open questions

- Paging and "older than today" posts.
- Does a dish leave the feed at midnight?
