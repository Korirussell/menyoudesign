# Settings

**Status:** draft · **Owner:** Adil · **Files:** `settings.html`, `delete-sheet.html`, `deleted.html`, `settings.js`

Opened from the gear on your restaurant.

## Rows

- **Your chef:** Restaurant name › (the name screen), Your face › "live camera only" (the face screen), Your chef's voice › with "house voice" (voice screen), Widgets on your home screen › (widgets preview), Blocked people › with count.
- **Notifications:** a switch each for Reviews and comebacks, People asking to be friends or join a group, Clips with you in them, New dishes (2 a day at most), The Sunday Roast, Gentle streak nudges, Struggle meal night, and the silent chomp note 30 minutes after you post. If notifications aren't allowed yet, one row instead: "Notifications are off · Turn on".
- **Sharing:** Clips with you in them, "a doodle until you say yes" or "never", with the groups where your face is always okay (see `clip-okay/SPEC.md`).
- **About:** Privacy (toast about faces and voices never being sold or used for training), Community rules (toast).
- **Demo:** Show the empty feed (toggle), Make it Sunday (toggle, for struggle meal night and the Sunday Roast), Make the next cut-out go wrong (toggle), Start as a new person and Start from a group link (onboarding), Reset the demo.
- **Account:** Delete account (red).

## Delete account

Sheet: "Delete your account?", what gets deleted, "It can't be undone." **Delete everything** (red) → a full screen "see you soon / Your account is deleted" with **Start the demo over**. **Keep my account** closes.

## Demo only

The Demo group does not ship.

## On iPhone

- **Delete everything** can be tapped again if the answer got lost. If your chef is already gone, that counts as done.
- Going back to the code screen, by leaving or because your chef key no longer works, also clears the photos saved on the phone.
- **Your chef's voice** is under your face: **Hear your chef**, **Record your sounds again** and **Delete your sounds**, which asks once and deletes them from the server right away. Without sounds of your own it says you have the house voice and offers **Record your own sounds**. While the server doesn't know about sounds, only **Hear your chef** is there.

## On iPhone: your stats

- On the You screen, under your face and the invite button, because the app has no list of your own dishes. It says "Only you see this", and the numbers come from the server's `stats`, which only ever sends your own.
- Your fastest plate with its dish, your usual plate (the middle one of the last 30 days), first bites, and Devours you got, with how many you gave out. Fastest and usual are left out until there is one.
- A white slip says when your food goes fastest: "Your evening posts get eaten twice as fast as your morning ones." Until there are 4 dishes at two times of day it says what's needed.
- With nothing to count: "Nothing to count yet. Post something and see how fast it goes."
- While the server doesn't know `stats`, the part isn't there.
