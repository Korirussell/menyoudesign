# The iPhone app, in a browser

A clickable copy of the SwiftUI app in `ios/` on `claude/project-thread-a76v8k` at `a14b485`, made so the app can be critiqued without Xcode. It mirrors the app. It is not a redesign: where this and `ios/` differ, `ios/` wins. The older `prototype/` screens are a separate, earlier design.

Open it with any static server from this folder. `main.js` puts it together.

## Where things are

| Folder | What it copies |
| --- | --- |
| `feed/` | The table, plates, eating, the heart, clean and golden plates, stickers |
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

## One plate at a time (this branch only)

None of this is in `ios/`. On Dec 29 Kori chose the cloth over a French menu look (in git at `21a28be`), tried a version with a menu for each person and a row of eaters (`71616c3`), and found it "way too cluttered". So:

- Each swipe is one post, newest first. Friends who ate it sit around the plate. Their faces are the likes, so there is no number.
- A dish shows the cook, the plate, the name and one row: the newest comment, "not for me" and the heart. The comment opens the conversation. "Aa" and the big "Say something" are gone.
- Report, hide, stickers and delete are behind the three dots in the conversation.
- "Not for me" can be taken back, and eating replaces it. It asks what's wrong but never makes you say. Who passed is only written in the conversation.
- Tapping the plate plays the dish again with everybody's comments. Someone who commented without eating comes up from the comment row.
- Tapping a face opens their profile, a printed menu of their food (`menu/menu-card.js`). The bottom left button opens the same kind of menu for everybody, by section. Sections come from the time (`menu/course.js`); Dessert and one Breakfast are set by hand. Swatting is gone.
- Your stats are gone, and so is the card saying how long an ordinary plate took. Only the golden plate shows its time.

## Ahead of the app

Changed here from critique, not in `ios/` yet:

- No groups (Kori, Dec 29). One feed with all your friends' food. The first five people to eat a dish finish it, and that is a clean plate; people who come later can still eat it. With fewer than three friends there is no race. The gold plate and the Sunday recap are for all your friends together. The five is Claude's choice.
- A dish plays in this order: you see the food, the cook talks, everybody eats all of it, the plate stays empty while they walk one lap around it, then each gives a little cough and their piece slides back onto the plate. No shaking, lurching or spraying. Drinks refill through the straws.
- A bite taken live stays bitten for a few seconds before it goes back the same way.
- A clean plate still stays clean.
- Drinks stand on a coaster, not a plate. Picking Drink while posting swaps the plate for the coaster.
- "Double tap to like" is taught once, as the last step of sign-up (`join/first-like.js`): you double tap a practice croffle, your own chef bites it, and you go to the feed. You can skip it. The feed never shows the hint (Kori, Dec 30). A double tap anywhere pops a big heart that gets bitten.
- Voice notes come first in comments, replies and the story. Typing is one tap away and is read in the house gibberish.
- Recording your own sounds is hidden, in You and in sign-up. `OWN_SOUNDS` in `voice/syllables.js` brings it back.

## Not the same as the phone

- The camera shows a sample dish and a sample face. A photo of your own can be picked, then cut out by hand.
- Recording plays back a stand-in voice with stand-in words. The timer, the squeeze and the scrubbing follow the app.
- Haptics are missing. Tilt is a slider.
- The widget, notifications, scanning and receipt reading are acted out.
- Friends answer within seconds, so the notification question waits until they finish eating your own dish.
- Nothing is saved or sent. Reloading starts over.
