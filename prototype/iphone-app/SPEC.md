# The iPhone app, in a browser

A clickable copy of the SwiftUI app in `ios/` on `claude/project-thread-a76v8k` at `a14b485`, made so the app can be critiqued without Xcode. It mirrors the app. It is not a redesign: where this and `ios/` differ, `ios/` wins. The older `prototype/` screens are a separate, earlier design.

Open it with any static server from this folder. `main.js` puts it together.

## Where things are

| Folder | What it copies |
| --- | --- |
| `feed/` | The table, plates, eating, the heart, clean and golden plates, whole table, stickers |
| `comments/` | Everything said, eating a comment, replies, the 5 and 8 second recorder |
| `camera/` | Snap, cut-out and its fix, plates, price, place, photo, the story |
| `friends/` | Friends, codes, scanning |
| `you/` | Your plate, the deep to squeaky slider, the hidden eight sounds, stats, settings |
| `join/` | Sign-up, face, hat |
| `sunday/` | Golden plate of the week and the awards |
| `shell/` | Phone frame, home screen and widget, nudges, the mockup menu |
| `world/` | Made-up people and dishes, and what they do back |
| `voice/` | Gibberish and stand-in recordings |

## French menu beside the cloth (this branch only)

Asked for by Kori on Dec 29: the earlier menu styling felt "tacky", so one more try leaning into French menus, compared with the cloth design. Nothing picked yet.

- `compare.html` shows `french.html` and `cloth.html` side by side, turning to the same dish. `index.html` is still the plain mockup. `core/look.js` says which look is on.
- One dark ink on coloured paper per cook (`world/papers.js`), a thin notched frame, everything centred. Lights off swaps ink and paper.
- "Chez Dee" is in French school handwriting (Playwrite FR). Dish names are Old Standard. No textures, flourishes or French words beyond "Chez".
- The cook's story is the description under the dish name and lights up word by word while they talk.
- Place and price are printed as text, not stickers. The photo of people stays taped on.
- Full pages slide up over each other. A short flick, drag or wheel turns one page in both looks (`feed/swipes.js`).
- The whole table becomes the menu itself, by section (`feed/french-carte.js`). Sections come from the time (`feed/course.js`); Dessert is set by hand on the sample cake.
- "Say something", "Aa" and the camera sit in the bottom bar. The lamp cord is left out.

## Ahead of the app

Changed here from critique, not in `ios/` yet:

- No groups (Kori, Dec 29). One feed with all your friends' food. The first five people to eat a dish finish it, and that is a clean plate; people who come later can still eat it. With fewer than three friends there is no race. The gold plate and the Sunday recap are for all your friends together. The five is Claude's choice.
- A dish plays in this order: you see the food, the cook talks, everybody eats all of it, the plate stays empty while they walk one lap around it, then each gives a little cough and their piece slides back onto the plate. No shaking, lurching or spraying. Drinks refill through the straws.
- A bite taken live stays bitten for a few seconds before it goes back the same way.
- A clean plate still stays clean.
- Drinks stand on a coaster, not a plate. Picking Drink while posting swaps the plate for the coaster.
- Until you double tap a dish once, each dish says "Double tap to like" when it arrives and again after the meal. A double tap pops a big heart that gets bitten.
- Under the name: the heart with its like count, the comment count, the newest comment with its face, then "Say something" (records right away) and "Aa" (types). On short screens the buttons share the heart's row and the bites left move under the cook's name.
- Voice notes come first in comments, replies and the story. Typing is one tap away and is read in the house gibberish.
- Recording your own sounds is hidden, in You and in sign-up. `OWN_SOUNDS` in `voice/syllables.js` brings it back.

## Not the same as the phone

- The camera shows a sample dish and a sample face. A photo of your own can be picked, then cut out by hand.
- Recording plays back a stand-in voice with stand-in words. The timer, the squeeze and the scrubbing follow the app.
- Haptics are missing. Tilt is a slider.
- The widget, notifications, scanning and receipt reading are acted out.
- Friends answer within seconds, so the notification question waits until they finish eating your own dish.
- Nothing is saved or sent. Reloading starts over.
