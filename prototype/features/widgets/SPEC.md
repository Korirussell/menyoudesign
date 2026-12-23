# Widgets

**Status:** draft · **Owner:** Adil · **Files:** `widgets.html`, `add-widget.html`, `widgets.js`

"Home screen preview", opened from settings. Shows the one launch widget live with demo data, in all three sizes. Small, Medium and Large switch the size. Tap it to do what it will do on the home screen. The chips New dish, Chomp and Review are for the demo: they show each moment without waiting for it.

## Fresh from the kitchen

| Size | What fits |
|---|---|
| **Small** (the default) | The dish on its table, and one line: the friend's name, "2 chomps" with heads, or the reviewer's name with their head popping out of the plate |
| **Medium** | The dish on the left; its name, who did what, and the whole review on the right |
| **Large** | The dish filling the widget, the whole review in a bubble over it, and a bar with the details |

It changes by itself and keeps the size you picked. The newest moment on your own dish wins for a few hours, then it goes back to friends' dishes.

- **New dish:** a friend's newest dish on their table, their head, name, "tap to take a chomp". Tap → that dish.
- **Chomp** (after someone chomps your dish): your dish with the bite marks on it, "mahdy and jennah just took a chomp" and their heads. It updates live, bite by bite, and stays quiet: no notification, no sound, no badge. Tap → your dish.
- **Review drop** (after someone reviews your dish): their head pops out of your plate, "<name> reviewed your dish", the whole review in a bubble, a play pill. Tap → the dish, playing the review. A review beats a bite.

In the demo, mahdy bites 3 seconds after you post and jennah reviews after 6.

## Putting it on the home screen

- A sheet shows up once, right after your first dish or when your first group gets its second person, whichever is first: a small moving home screen plays the three steps, and the step it's on lights up below.
- **Go do it** closes the app to the home screen. **Not now** leaves it, and "How to put it on my home screen" stays in the preview in settings.
- After a first dish, the notification ask comes once this sheet is closed.
- An iPhone app can't add its own widget, so a person has to do the three steps. The app can tell when the widget is there, and never asks if it is.

## Around them

Placeholder app icons (Photos, Music, MenYou, Notes) to show scale.

## Decide on device

Update speed, and whether faces read well at the small size.
