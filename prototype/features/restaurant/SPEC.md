# Restaurant (profile)

**Status:** draft · **Owner:** Adil · **Files:** `restaurant.html`, `restaurant-name.html`, `name-word-sheet.html`, `restaurant.js`

Your restaurant is your profile (the You tab). A friend's restaurant opens from their name anywhere.

## Layout

- Restaurant name in handwriting, shrunk to fit on one line for long names. On yours it has a small pencil and tapping it opens the name picker. Drawn storefront: awning in the owner's colour, a window with their chef head (level badge), a door.
- **Greeting** button: the chef speaks their greeting in their chef voice with a bubble ("welcome to jennah's little oven"). Becomes **Stop**.
- Name, "Lv N · title" tag, handle · kitchen name.
- **Yours only:** settings gear, the level bar (tap → level screen), stats: Dishes, Reviews, Best streak, Closet (tap → level screen).
- **Friend's only:** back, **⋯** (More sheet: report / block), and the streak card: "12-day review streak" with the state ("adil reviewed you today · your turn to keep it", "waiting on …", "kept ✓", or "Start a review streak").
- **Today's menu** (N of 3): today's dishes as tiles (tap → dish), empty slots say "+ Snap" on yours (opens the camera) and "Empty" on friends'.
- **Menu book:** This week and Last week rows of past dishes.

## Restaurant name picker

A restaurant name is always the owner's name + two words: "Kori's" + a vibe + a place, e.g. "Kori's Croffle Corner", "Adil's Midnight Grill". Nobody types a free-text name.

- Opens from the name on your storefront, from **Settings › Restaurant name**, and as the name step of first-time setup.
- Top: a live preview of your storefront with the name in handwriting. Missing words show as "___".
- "Kori's" (fixed), then two dropdowns: **Pick a vibe** and **Pick a place**. Tapping one opens a bottom sheet listing every word A to Z with a check on the current one. Tapping a word picks it and closes the sheet.
- Words come from `data/restaurant-name-words.json` (`first` and `second`), a mix of normal and funny ones ("Midnight", "Fancy", "Disgusting" · "Grill", "Food Truck", "Lemonade Stand"). The app sorts them alphabetically whatever order the file is in.
- **Edit:** title "Restaurant name", both words filled in, **Save**. Save goes back; if the name changed, a toast says "You're now Kori's …". Back discards changes.
- **Setup (first time):** title "Name your restaurant", the line "Every chef needs a sign. Pick two words, you can change them later.", both dropdowns empty and dashed ("Pick a word"), **Open my restaurant**. Done opens the You tab with the toast "Kori's … is open".
- **Error:** pressing the button with a word missing outlines the missing dropdown in red and shows "Pick both words to open your restaurant".
- The name updates everywhere it shows: your storefront, your dishes in the feed and on the dish screen, the greeting, and Settings.

## States

Yours, a friend's, greeting playing, no dishes today, streak states. Name picker: edit, word sheet open, setup (empty), setup with a word missing (error), long name.

## Stand-ins

The rest of first-time setup is not designed yet; in the demo the setup step opens from **Settings › Demo**.

Menu book dishes, "21 Best streak", and the dish and review counts are fixed demo numbers.
