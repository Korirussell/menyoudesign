# The iPhone app, in a browser

A clickable copy of the SwiftUI app in `ios/` on `claude/project-thread-a76v8k` at `a14b485`, made so the app can be critiqued without Xcode. It mirrors the app. It is not a redesign: where this and `ios/` differ, `ios/` wins. The older `prototype/` screens are a separate, earlier design.

Open it with any static server from this folder. `main.js` puts it together.

## Where things are

| Folder | What it copies |
| --- | --- |
| `feed/` | The table, plates, eating, the heart, clean and golden plates, stickers |
| `menu/` | The printed menu: daily menu, profiles, sections |
| `kitchen/` | Want, tickets, the rail, the top of everybody's kitchen |
| `wishes/` | Wish list, places and the location question, the match, linking a wish, the score |
| `together/` | Who ate with you, being tagged, the "tonight?" nudge |
| `comments/` | Everything said, eating a comment, replies, the 5 and 8 second recorder |
| `camera/` | Snap, cut-out and its fix, plates, price, place, photo, the story |
| `friends/` | Friends, codes, scanning |
| `you/` | Your kitchen, and settings behind the sliders button |
| `join/` | Sign-up, face, hat |
| `sunday/` | Golden plate of the week and the awards |
| `shell/` | Phone frame, home screen and widget, nudges, the mockup menu |
| `world/` | Made-up people and dishes, and what they do back |
| `voice/` | Gibberish and stand-in recordings |

## One plate at a time (this branch only)

None of this is in `ios/`. On Dec 29 Kori chose the cloth over a French menu look (in git at `21a28be`), tried a version with a menu for each person and a row of eaters (`71616c3`), and found it "way too cluttered". So:

- Each swipe is one post, newest first. Friends who ate it sit around the plate. Their faces are the likes, so there is no number.
- A dish shows the cook, the plate, the name and one row: the newest comment, "want" and the heart. The comment opens the conversation. "Aa" and the big "Say something" are gone.
- Report, hide, stickers and delete are behind the three dots in the conversation.
- "Not for me" moved into the conversation to make room for "want". It can be taken back, and eating replaces it. It asks what's wrong but never makes you say. Who passed is only written in the conversation.
- Tapping the plate plays the dish again with everybody's comments. Someone who commented without eating comes up from the comment row.
- Tapping a face opens their kitchen, with a printed menu of their food (`menu/menu-card.js`). The bottom left button opens the same kind of menu for everybody, by section. Sections come from the time (`menu/course.js`); Dessert and one Breakfast are set by hand. Swatting is gone.
- Your stats are gone, and so is the card saying how long an ordinary plate took. Only the golden plate shows its time.

## Kitchens, wishes and eating together (mockup only)

Kori asked for these on Dec 30. Marked (Claude) where the detail is a suggestion Kori hasn't confirmed.

- **Want.** Every friend's dish has one "want" slip, also on the menu in their kitchen. If the dish came from a place, the place goes on your wish list. Anything else sends the cook a ticket.
- **Kitchen.** Your page and every friend's page is a kitchen: their chef, the MenYou score, a rail with tickets and their menu. On a friend's rail you only see your own ticket (Claude).
- **Tickets.** One per dish with everybody who wants it. The cook can say "I'll make it" or put it away, and putting it away tells nobody (Claude). "Order up" opens the camera with the dish named, and the post says who it was made for. No prices, no due dates (Claude).
- **Match.** When a friend wants the same place, you both see it with a day to pick. Friends only, no mutuals yet (Claude).
- **Tonight?** When two or more friends want the same place as you, a banner suggests eating there tonight. Tapping it opens the match. Once per wish.
- **A wish is done** when the person who made it posts that meal and links it to the wish (Kori). While posting, the Wish button lights up if the name or place looks like an open wish. Posting from the wish list links it already.
- **MenYou score.** One number. A finished wish is +1 for the meal and +1 for each friend who says they ate it with you. Those friends and the one whose dish you wished for get the same (Claude).
- **Group posts.** No location check. You tap who was there, and each friend shows on the post only after saying yes. They can add their own plate to it, and finish their own wish with the same post (Claude).
- **Location** is asked by the iPhone's own question, only after you tap "Show places near me" while tagging food or turn on distances in the wish list. Homemade food never has one, and saying no leaves typing the place.
- Uber Eats waits.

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
- Places, distances and the location question are made up.
- The widget, notifications, scanning and receipt reading are acted out.
- Friends answer within seconds, so the notification question waits until they finish eating your own dish.
- Nothing is saved or sent. Reloading starts over.
