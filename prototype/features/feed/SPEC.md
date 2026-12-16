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
- The dish on its table, over a crayon scribble, with up to 4 ingredient labels. Tap → dish screen.
- Dish name (tap → dish screen) and plating dots (1–3 filled).
- Reviewer heads (up to 4), "N voice reviews", and **Play all**, which plays every review in order: each reviewer's head pops out of the plate with a speech bubble and a flapping mouth for about 3.5 seconds. During play the button says **Stop**.
- **Hold to review** (black pill) on friends' dishes. "Hold to re-record" once you've reviewed. See `review/SPEC.md`.
- Your own dish with no reviews shows a dashed box: "Your dish is on friends' home screens · waiting for reviews".
- End of list: "You're all caught up".

## States

- **Normal:** posts from friends and you, sorted by minutes ago.
- **Empty** (no posts, or the "Show the empty feed" demo switch in settings): a drawn table with your chef carrying a plate, "Your table's empty", **Invite friends** (opens the friends sheet), "or post your first dish", and your invite link with **Copy**.
- Blocked people's posts and posts you reported are never shown.

## Data

Posts (author, dish, caption, image, plating, labels, reviews, time), friends, streaks, what you've seen.

## Open questions

- Paging and "older than today" posts.
- Does a dish leave the feed at midnight?
