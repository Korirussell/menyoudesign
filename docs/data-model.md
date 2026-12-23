# Data model

The mock data in `prototype/data/` is the first draft of the real data model. When the prototype is finished, these files become the Supabase tables and the Swift model types. Keep field names readable and the way the real app should name them.

| File | Becomes | Notes |
|---|---|---|
| `people.json` | `profiles`, `friendships`, `invites`, `friend_requests` | `face` names the head cut-out: two images, mouth closed and mouth open, taken only with the live camera. `founders` is the account that posts the welcome dish. `level` and `hat` are stored for friends; your own come from XP and the closet. `face` is `drawn` for people without a photo in the demo. `friendRequests` are waiting for you. `inClips` is false for someone who keeps out of all clips. `guest` is the base for anyone using a review link. |
| `posts.json`, `menu-book.json` | `dishes`, `dish_labels`, `dish_stickers`, `dish_bites`, `reviews`, `review_comebacks` | Same shape; `menu-book.json` holds the older dishes. `food` is what it is in one word ("pasta"), guessed from the photo and the name, and is what the menu book counts. `source` is `takeout` or `dining` when they said where it's from, otherwise empty (`cooked` and `dorm` are parked). `group` is the one group that sees it, or empty for all friends. `image` names the picture shown, and `originalPhoto` the uncut photo. `view` is `plate`, `square`, `sticker`, `photo` or `frame` (no cut-out, just the framed photo); `table` is the background. `stickers` have an id, x, y (on the 358×292 card) and rotation. `caption` has a `kind` (`typed` or `voice`), the text or transcript, and a duration for voice. A label stores its `slot` (0–3) and the point on the dish it points at. `recipe` is how it was made (or, for takeout, the `place` and the order) and every friend can read it. `steps` and an ingredient's `amount` are only for the parked AI card. `ingredients` start as a guess from the photo and `ingredientsChecked` says whether the cook has looked. `recipeAskedBy` lists the friends who asked how it was made. `verdict` is `again`, `skip` or empty, on takeout and dining halls only. A review has the author, a `kind` (`voice` or `typed`), the transcript, and for voice the duration (the real one also has an audio file). |
| `welcome-post.json` | server config | The founders' welcome dish in a new person's feed. Same shape as a post. |
| `seed.json` | `xp_ledger`, `groups`, `group_members`, `group_requests`, `clip_okays`, `notifications`, the user's settings | The starting state for the demo: XP, equipped hat, table and banner, the groups (name, members, who is in this week, weeks), who waits at a link, notifications, voice settings (pitch, speed, how many of the 3 sounds are recorded). `clipOkays` holds friends' answers for your clips, and `clipsOfMe` the clips friends shared with you in them. Each person's 3 gibberish clips are stored as audio files. |
| `levels.json` | config | How streak weeks and freezes work, the launch hats (`free`), and, held until after launch, the XP curve, rules, titles and every item's level. |
| `food-cutouts.json` | columns on `dishes` | Where the food sits in each cut-out: half its width and height, as a share of the square picture, so bites land on food. `hasPlate` is true when the cut-out still has its own plate. |
| `stickers.json` | config | Sticker packs, the level each would unlock at (held), and their stickers (art in `assets/stickers/`). |
| `food-sources.json` | config | The food tags, their names and hints. `eatenOut` marks the two that go on the ranked list. |
| `label-slots.json` | config | Where the 4 ingredient labels sit on the 358×292 dish card. |
| `label-suggestions.json` | server or on-device suggestions | What "tap to label" offers. Real version: suggested from the photo. |
| `contacts.json` | the phone's contacts | People who could be invited. |
| `demo-lines.json` | demo only | Lines the demo speaks for you, and the automatic review Jennah leaves 6 seconds after you post. |

## Rules the data must keep

- A review belongs to one person and one dish. A second review by the same person replaces the first.
- Bites belong to one person and one dish, one each, and never count as a review, earn XP or keep a streak. Their order decides where the bite mark goes.
- "12th time making pasta" is counted from that person's dishes with the same `food`, never stored.
- `savedDishes` points at friends' dishes, private to the saver. Never copy the dish.
- The where to eat list is never stored. It's worked out per group from each member's takeout and dining hall dishes.
- The Sunday Roast is worked out from the week's dishes. Only the clip okays for it are stored, under `sunday-<group id>`.
- A shopping list (parked) is private to the person who made it. It stores only what they ticked, removed and added for one dish, so a cook's fixes still show up.
- A review can hold the cook's `reaction`, and `comebacks` in the order they were said: author, `kind`, transcript, duration (up to 5 seconds). The same person is never twice in a row.
- Days are counted from `minutesAgo` (a real timestamp later) in `shared/cook-day.js`, and a day ends at 4 am local time. That decides where a dish shows: 0 is today, anything older is leftovers.
- XP (held) is a ledger of events (`review_received`, `review_given`, `streak_week`, `streak_milestone`), never a stored number that gets edited. Level is computed from the total.
- A person can be in several groups. A group has a name, a random link code, members and one streak. Each week (Monday to Sunday) it stores who is in, and `weeks` goes up when the second person is.
- Someone using the group link is only a request until a member okays it. Then they become friends with every member.
- A clip okay belongs to one person and one dish, and is `asked`, `yes` or `no`. Without a `yes`, their face, name, recording and restaurant name never leave the server, not even hidden in the page. With a `no`, neither do their words. "Always okay" is a separate row per person and group, holding the list of people it covered when it was switched on. The order is: a no to the dish, then an okay for the dish, then always okay.
- A dish link is a random code with an end date, stored apart from the dish. Turned off, the code is never used again.
- A review from a link belongs to one dish and one browser, with a line of text, an optional name and no account. The word filter runs on the server before it's stored, and what it stops is only counted, never kept. It's `waiting` until the cook okays it, and only the cook and the sender can read it until then.
- One review per phone for each link. A reported sender is blocked from all of that cook's links, and the report keeps the line.
- A face from the mini app belongs to one review. It's deleted with it, or moves into the account if that person joins. `inClips` says whether the cook may use it in a clip, and starts off.
- A group's `mealDays` lists the weekdays of struggle meal night and always has `sun`. The table is worked out from the dishes posted after 6 pm and never stored.
- Only "16 or older" is stored, or on the phone itself, "blocked". A birthday never is.
- Blocking hides both people from each other everywhere: feed, friends, widgets, notifications.
- A reported dish is hidden from the reporter at once.
