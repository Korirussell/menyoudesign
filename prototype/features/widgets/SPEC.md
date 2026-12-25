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

## On iPhone

- The first build has the small size only. It shows friends' newest dish, never your own yet, so the chomp and review moments on your dish come later.
- The dish's plate on the cook's own cloth. Under it, the cook's name, the dish's name in the feed's lettering, and the teeth from the feed as the **Chomp** button. Chomp takes a normal bite without opening the app. Devour stays in the app. On a drink the button is the glass, there are no bite marks, and the clean plate is an empty glass.
- After your chomp the bite mark shows and the teeth close and turn tomato (the glass drops and turns tomato). When the whole group has chomped, and that's at least 3 people besides the cook, it shows the clean plate, in gold if it's the group's fastest this week. Dishes with shares lose a whole slice per friend, like in the feed.
- Tap anywhere else → the app, at that dish.
- No dishes: "Kitchen's quiet". Not in a group: "Open the app to join your group". Without a connection it keeps the last dish.
- It updates when the feed changes while the app is open, right after a chomp, and about every 30 minutes otherwise. iOS decides the exact time.
- The sheet with the three steps shows once: after you've heard a friend's head talk, or on your second visit if you haven't. It never shows if the widget is already there. "Widget on your home screen" in the You tab opens it again.
- With no friend's dish yet, that sheet says "When a friend posts, it lands on your home screen" and shows the quiet widget, because your own dish never shows there.
- iPhone apps can't close themselves, so **Go do it** closes the sheet and says "Swipe up to your home screen and hold an empty spot".
- On iOS 17 step 2 reads "Tap + in the corner", because the Edit menu came with iOS 18.

## Decide on device

Update speed, and whether faces read well at the small size.
