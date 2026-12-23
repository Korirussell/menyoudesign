# Shell

**Status:** draft · **Owner:** Kori · **Files:** `status.html`, `tabs.html`, `scrim.html`, `toast.html`, `shell.js`

The frame every screen sits in: status bar, tab bar, navigation, sheets backdrop, and toasts.

## Navigation

- A stack of screens. `go` pushes, `back` pops, `root` resets to a tab.
- Tabs: **Feed**, the black **camera** button in the middle (opens the posting flow, it is not a tab), and **You**.
- The tab bar shows only on the Feed and You roots. Pushed screens (dish, friend's restaurant, level, settings…) hide it.
- Opening any screen closes any open sheet and stops any playing review.

## Sheets

- Slide up from the bottom over a 22% black scrim. Tapping the scrim closes the sheet.
- Only one sheet at a time.

## Toasts

- Black pill at the top, white text, centred. Stays 2.6 seconds. A new toast replaces the old one.
- Used for every small confirmation and every rule the user bumps into ("Hold a little longer · at least 2 seconds").

## XP (held)

`gainXp(amount, reason)` only shows the reason as a toast while levels are held. With `?levels` in the address it adds XP, shows "+N xp · reason" and opens the level-up screen.

## Data

Route stack, current tab, open sheet, toast.
