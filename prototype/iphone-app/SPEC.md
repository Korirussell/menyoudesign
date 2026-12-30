# The iPhone app, in a browser

A clickable copy of the SwiftUI app in `ios/` on `claude/project-thread-a76v8k` at `a14b485`, made so the app can be critiqued without Xcode. It mirrors the app. It is not a redesign: where this and `ios/` differ, `ios/` wins. The older `prototype/` screens are a separate, earlier design.

Open it with any static server from this folder. `main.js` puts it together.

## Where things are

| Folder | What it copies |
| --- | --- |
| `feed/` | People and their dishes, plates, eating, the heart, clean and golden plates, stickers |
| `menu/` | The printed menu: daily menu, profiles, sections |
| `comments/` | Everything said, eating a comment, replies, the 5 and 8 second recorder |
| `camera/` | Snap, cut-out and its fix, plates, price, place, photo, the story |
| `friends/` | Friends, codes, scanning |
| `you/` | Your plate, the deep to squeaky slider, the hidden eight sounds, settings |
| `join/` | Sign-up, face, hat |
| `sunday/` | Golden plate of the week and the awards |
| `shell/` | Phone frame, home screen and widget, nudges, the mockup menu |
| `world/` | Made-up people and dishes, and what they do back |
| `voice/` | Gibberish and stand-in recordings |

## A menu for each person (this branch only)

Asked for by Kori on Dec 29, after comparing a French menu with the cloth design: keep the cloth, make each person a menu. None of it is in `ios/`. The French version is in git history at `21a28be`.

- Up and down goes between people, newest dish first. Left and right goes through one person's dishes. Bars under the name show how many there are.
- `menu/menu-card.js` prints a paper menu by section. It is the daily menu (bottom left button), every profile, and the top of your own page. Sections come from the time (`menu/course.js`); Dessert and one Breakfast are set by hand.
- Nobody stands around the plate. People who ate sit in a row under the name. Five seats, because the first five finish a dish. The empty ones are dashed, and yours shows your face until you take it.
- A dish plays like this: two seconds of food, the cook talks, everybody in the row runs in and eats, they go back, the plate stays empty for about three seconds, then each coughs their piece back onto the plate.
- Tapping the plate plays it again, and this time everybody's comments are spoken on the plate too.
- "Not for me" sits beside the heart. Those faces sit on the right of the row and shake their head while the others eat. You can take it back, and eating replaces it. It asks what's wrong but never makes you say.
- One pill opens the conversation. "Aa" and the big "Say something" are gone. In the conversation, one field types and one button records.
- Tapping a face opens their profile. Swatting is gone.
- Your stats are gone, and so is the card saying how long an ordinary plate took. Only the golden plate shows its time.

## Ahead of the app

Changed here from critique, not in `ios/` yet:

- No groups (Kori, Dec 29). One feed with all your friends' food. The first five people to eat a dish finish it, and that is a clean plate; people who come later can still eat it. With fewer than three friends there is no race. The gold plate and the Sunday recap are for all your friends together. The five is Claude's choice.
- A dish plays in this order: you see the food, the cook talks, everybody eats all of it, the plate stays empty for a moment, then each gives a little cough and their piece slides back onto the plate. No shaking, lurching or spraying. Drinks refill through the straws.
- A bite taken live stays bitten for a few seconds before it goes back the same way.
- A clean plate still stays clean.
- Drinks stand on a coaster, not a plate. Picking Drink while posting swaps the plate for the coaster.
- Until you double tap a dish once, each dish says "Double tap to like" when it arrives and again after the meal. A double tap pops a big heart that gets bitten.
- Voice notes come first in comments, replies and the story. Typing is one tap away and is read in the house gibberish.
- Recording your own sounds is hidden, in You and in sign-up. `OWN_SOUNDS` in `voice/syllables.js` brings it back.

## Not the same as the phone

- The camera shows a sample dish and a sample face. A photo of your own can be picked, then cut out by hand.
- Recording plays back a stand-in voice with stand-in words. The timer, the squeeze and the scrubbing follow the app.
- Haptics are missing. Tilt is a slider.
- The widget, notifications, scanning and receipt reading are acted out.
- Friends answer within seconds, so the notification question waits until they finish eating your own dish.
- Nothing is saved or sent. Reloading starts over.
