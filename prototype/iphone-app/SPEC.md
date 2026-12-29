# The iPhone app, in a browser

A clickable copy of the SwiftUI app in `ios/` on `claude/project-thread-a76v8k` at `a14b485`, made so the app can be critiqued without Xcode. It mirrors the app. It is not a redesign: where this and `ios/` differ, `ios/` wins. The older `prototype/` screens are a separate, earlier design.

Open it with any static server from this folder. `main.js` puts it together.

## Where things are

| Folder | What it copies |
| --- | --- |
| `feed/` | The table, plates, eating, the heart, clean and golden plates, whole table, stickers |
| `comments/` | Everything said, eating a comment, replies, the 5 and 8 second recorder |
| `camera/` | Snap, cut-out and its fix, plates, price, place, photo, the story |
| `friends/` | Friends, codes, scanning, groups |
| `you/` | Your plate, the deep to squeaky slider, the hidden eight sounds, stats, settings |
| `join/` | Sign-up, face, hat |
| `sunday/` | Golden plate of the week and the awards |
| `shell/` | Phone frame, home screen and widget, nudges, the mockup menu |
| `world/` | Made-up people and dishes, and what they do back |
| `voice/` | Gibberish and stand-in recordings |

## Menu styling (this branch only)

Asked for by Kori on Dec 29: today's app, same cloth, styled like a menu, swiped up and down. Not picked for the app yet.

- Each dish is a page of a menu. The next page slides up over the last one (`feed/dish-page.js` slot and leaf, `styles/menu.css`). Older browsers scroll normally. A short flick turns one page, by finger, trackpad or mouse (`feed/swipes.js`).
- The section on top (Breakfast, Lunch, Snacks, Dinner, Late night, Drinks) comes from the time and the Food or Drink switch (`feed/course.js`). Dessert is set by hand on the sample cake.
- Dots lead from who ate to the heart count, which sits where a menu puts the price.
- The last two comments are lines under a double rule, with "All 5" at the end. Small phones show one.
- The whole table is titled "Tonight's menu", each dish with its section, cook and heart count.
- "Everything said" gets the double rule and dots to each heart. The bubbles stay, so they can still be bitten.
- Posting ends with "Put it on the menu".
- "Menu lettering" in the side menu switches between Caprasimo and the app's own giant letters.

## Ahead of the app

Changed here from critique, not in `ios/` yet:

- A dish plays in this order: you see the food, the cook talks, everybody eats all of it, the plate stays empty while they walk one lap around it, then each gives a little cough and their piece slides back onto the plate. No shaking, lurching or spraying. Drinks refill through the straws.
- A bite taken live stays bitten for a few seconds before it goes back the same way.
- A clean plate still stays clean.
- Drinks stand on a coaster, not a plate. Picking Drink while posting swaps the plate for the coaster.
- Until you double tap a dish once, each dish says "Double tap to like" when it arrives and again after the meal. A double tap pops a big heart that gets bitten.
- Under the name: the heart with its like count, the newest comments with their faces, then "Say something" (records right away) and "Aa" (types). On short screens the buttons share the heart's row and the race count moves under the cook's name.
- Voice notes come first in comments, replies and the story. Typing is one tap away and is read in the house gibberish.
- Recording your own sounds is hidden, in You and in sign-up. `OWN_SOUNDS` in `voice/syllables.js` brings it back.

## Not the same as the phone

- The camera shows a sample dish and a sample face. A photo of your own can be picked, then cut out by hand.
- Recording plays back a stand-in voice with stand-in words. The timer, the squeeze and the scrubbing follow the app.
- Haptics are missing. Tilt is a slider.
- The widget, notifications, scanning and receipt reading are acted out.
- Friends answer within seconds, so the notification question waits until they finish eating your own dish.
- Nothing is saved or sent. Reloading starts over.
