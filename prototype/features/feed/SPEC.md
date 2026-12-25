# Feed

**Status:** draft · **Owner:** Kori · **Files:** `feed.html`, `post-card.html`, `feed.js`

The home tab. Today's dishes, newest first, then leftovers: everything before today.

## Header

- **MenYou** logo in handwriting, left.
- **Friends pill:** up to 3 friends' heads plus a flame and the weeks of your longest group streak. Opens the friends sheet.
- **What are you eating?** With no friends yet, a card above the welcome dish: "Snap it and send it to your group chat." **Snap it**, **Text my group link**. After the first post it becomes "Get the group in here". If you came from a group link it says "Waiting at the door" until someone lets you in.
- **Struggle meal night:** on those nights the table sits on top of the feed until 4 am (`meal-night/SPEC.md`).
- **Bell**, with a coral dot when something is new or waiting on you. Opens notifications.

- **The Sunday Roast**, from noon on Sunday until 4 am, one row per group. See `sunday-roast/SPEC.md`.

## Dish card (one per post)

- Row: author head, name ("you" for your own), restaurant · time ago, and the group if it's only for one. Tap the name → their restaurant (yours → You tab). Tap the head → it gets poked (see `review/SPEC.md`).
- **⋯** opens the More sheet (report / block).
- The dish as its owner styled it (view, background, stickers; see `camera/SPEC.md`). Tap → dish screen, double tap → chomp. Friends who chomped it munch on it as it scrolls in, then run off (see `chomp/SPEC.md`).
- Dish name (tap → dish screen), with a **Takeout** or **Dining hall** tag on the right if they said so.
- Reviewer heads (up to 4), "N chomps · N reviews", and **Play all**, which plays every review in order: each reviewer's head pops out of the plate with a speech bubble holding the whole review and a flapping mouth for about 3.5 seconds. During play the button says **Stop**.
- **Chomp** (big black pill), **Hold to review** (outline pill) and a round **Aa** button to type, on friends' dishes. "Hold to redo" once you've reviewed, "Chomped" once you've chomped. Starter lines sit under them. See `chomp/SPEC.md` and `review/SPEC.md`.
- Your own dish with no reviews shows a dashed box: "Your dish is on friends' home screens · waiting for the first chomp".
- With 3 or more reviews, up to 4 reviewers' heads peek out from around the plate and jostle, faster while a review plays. The one talking leaves the rim and pops out of the plate. In photo view, and on the cafeteria tray and tin foil, which fill the card, they peek up from the bottom edge.

## Today, then leftovers

- A day ends at 4 am local time (`shared/cook-day.js`), so late-night food still counts as today.
- Today's dishes come first and end with a line: "You're all caught up". If nobody has posted: "Nothing on the table yet today · yours could be the first".
- Then **leftovers**, "everything before today · still good", newest first, loading more as you scroll. They work exactly like today's: chomp, review, play.
- The very end says "That's every dish so far".

## States

- **Normal:** today, the caught up line, leftovers.
- **Quiet day:** no dishes today, leftovers still show.
- **Empty** (no posts at all, or the "Show the empty feed" demo switch in settings): a drawn table with your chef carrying a plate, "Your table's empty", **Invite friends** (opens the friends sheet), "or post your first dish", and your invite link with **Copy**.
- **New person:** the founders' welcome dish (kori & adil, "just for you"), with a review from Adil that says "hold below and you pop out here". You can play it, hold to review or type, like any dish. Below it, "Next up: your friends' dishes" with **Invite friends** and "or post your first dish". The friends pill says "+ Add" and the bell has no dot. The welcome dish leaves the feed once a friend's first dish arrives (not in the prototype).
- Your own dish while you have no friends says "On your menu · invite friends so they can review it".
- Blocked people's posts and posts you reported are never shown.

## Data

Posts (author, dish, caption and its kind, image, view, background, stickers, labels, reviews, bites, time, days ago), friends, the group, what you've seen.

## On iPhone: the light chain

- A bead chain hangs from the very top edge on the right, past the battery, with a little light bulb on the end. The group name sits to its left.
- The bulb is mango when the lights are on, and hollow when they're off.
- It hangs like a real one: tilt the phone and it swings to the low side. It sways a little when the app opens.
- Tap it or drag it down. It stretches, springs back, clicks softly, gives a light tap in your hand, and the colours fade over a quarter of a second. The click follows the ring switch and doesn't stop your music.
- Letting go after a tiny drag does nothing.
- With Reduce Motion on, only the colours fade.
- VoiceOver calls it "Lights", on or off.
- The app starts with the lights on and remembers your choice. The widget follows the phone's own setting.

## On iPhone: tilt

- Only three things feel the tilt: the chain, the crumbs on the plate, which slide to the low side, and the heads, which lean. The plate, the food, the things on the table and the words stay put.
- It stops at 40 degrees. The phone only measures tilt while you're looking at the feed, and never with Reduce Motion on. It needs no permission.

## On iPhone: opening and downloads

- The app opens on the last feed it saved, then swaps in the new one. With nothing saved, a small head chews while it loads. Deleting everything clears the saved feed.
- The app and the widget tell the server which version of the feed they have. If nothing changed, the answer is one short line instead of the whole feed. Picture links last an hour, so the app asks for the whole feed again when something isn't on the phone and the links are older than 50 minutes.

## On iPhone: full-screen tables

- One dish fills the screen on its cook's tablecloth, and you swipe up to the next. The cloth's colour comes from the cook's hat colour.
- The plate is in the middle, friends' faces sit around it, and the dish's name is in big letters at the bottom, with chomps counted under it.
- Things the cook put on the table (a receipt, a place, a taped photo) lie around the plate. Tap one to see it up close. Seats and speech bubbles stay clear of them.
- On a tall drink, bites and heads go down both sides of the glass, so you can still see it.
- When a dish stops in the middle, whoever is eating coughs and sits down, and then the cook tells the story once, with their head on the plate. It doesn't start on its own with VoiceOver on.
- With Reduce Motion on, faces and bites change place without moving, and no crumbs fly.

## On iPhone: friends in the feed

- One feed with every friend's food, 30 dishes at a time. The next 30 load before you reach the end. A new dish on top never makes an older one drop out or show twice.
- The count line has one line per group you share with the cook, up to 3: "Maple Street: 3 of 4 ate". The group's name is left out if you're only in one.
- No shared group: your friends by name and the rest as a number, "Noor and 2 of Sam's friends ate".
- No friends yet: "Nobody's eating yet" and **Find friends**.
