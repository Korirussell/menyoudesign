# MenYou: product

## The hook

Your friend is eating something. You take a chomp out of it, or hold a button and say something, and your talking chef head pops out of their plate. That's the app. A review can hype it, roast it or just say something. The menu book, a searchable record of what you ate, is a quiet extra.

## Who it's for

Friends who eat together, or wish they did: college friends and roommates first. Home cooking, takeout, snacks and dining hall plates all count. It's friends only: no public feed, no strangers, no follower counts. It ships on the public App Store and should handle big friend lists, but it is tuned for a small circle.

## The core loop

1. **Post a dish.** Snap it, see it cut out and plated, post it. Tag it Cooked, Takeout or Dorm hack, and say how you made it if you like. A Style button holds the views, backgrounds, stickers and ingredient labels. Post as many as you like. The day ends at 4 am.
2. **It lands on friends' home screens** (the "Fresh from the kitchen" widget) and at the top of their feed.
3. **Friends take a bite.** One tap on Chomp and their head bites a piece out of the dish. It's the app's like. The bite stays, so popular dishes get eaten, and friends who chomped a dish are caught munching on it as you scroll to it, with more crumbs for more chomps.
4. **Friends review it.** Hold to record a voice note for 2 to 20 seconds, or tap **Aa** and type one that their chef says in their own gibberish. Their chef head pops out of your plate and says it, with a moving mouth. Every dish has three starter lines, to hype it, roast it or just say something.
5. **The cook says how they made it.** The app asks after the first review, or a friend taps "Ask how they made it". Every friend can hear it on the recipe card. Takeout cards say "order again" or "skip", and add up to a list of spots ranked by the group.
6. **Everyone answers back.** Short comebacks go under a review and play in order, and the cook can add a reaction.
7. **Group streaks** keep it going, slowly: they count weeks, and any two people in the group keep one.

## First minute

Watch a head pop out of a plate and talk. Then give your birthday, name your restaurant, snap your face with the live camera, and your own head talks in the house voice. That takes about 30 seconds. Then one tap sends that head to your group chat, and the next step is to snap what you're eating and send that too. Your feed also has one welcome dish from the founders. You record 3 sounds of your own after your first voice review, and the app asks for notifications after your first post.

## The three tabs

- **Feed:** today's dishes, a caught up line, then leftovers, which is everything before today. Each card shows the plated dish with ingredient labels, the reviewers' heads, Play all, Chomp and Hold to review.
- **Camera** (the middle button): the posting flow.
- **You:** your restaurant, which is your profile. A drawn storefront with your awning and your chef in the window, today's menu, last month summed up by your chef, your year as a video to share, takeout ranked by your group, your menu book of searchable recipe cards (yours and the ones you saved), simple counts, your closet, and settings.

A friend's restaurant looks the same, plus the streak you share and a greeting their chef speaks.

## Levels (held until after launch)

Launch has 6 hats, every table and sticker, and simple counts instead. The design below is kept behind the `?levels` switch.

XP comes only from real friends:

| Event | XP |
|---|---|
| A friend reviews your dish (voice or typed) | +15 |
| You review a friend | +5 |
| A streak week with a friend | +10 |
| A streak reaches 4 or 26 weeks | +25 to both |

Total XP to reach level L is `25 × L × (L − 1)`. Titles: dishwasher (1–2), prep cook (3–4), line cook (5–6), sous chef (7–9), head chef (10–14), executive chef (15–19), legend (20+). Unlocks per level are in `prototype/data/levels.json`.

There are no coins, no shop, and nothing to buy.

## Groups and streaks

You can be in several groups, and two people is enough for one. Each has its own link and a streak that counts weeks, Monday to Sunday. A post, a review or a comeback puts you in for the week, and any two people keep the streak. Each group holds one freeze that's used by itself on a missed week, and a new one arrives on the 1st.

## Voices

Every chef talks in their owner's own gibberish, like Animal Crossing. It starts with the house voice, and after your first voice review you can record 3 short sounds (ba, ki, mo), and the app strings them into gibberish for anything typed: your greeting, typed reviews and typed captions. Pitch and speed sliders tune it. Voice notes are always your real voice.

## Widgets

- **Fresh from the kitchen**, small by default, medium and large if you like: a friend's newest dish, their head, and a dot until you've seen it. For a few hours after someone reviews your dish it switches to the **review drop** state: their head pops out of your plate with the transcript. After a chomp it quietly shows your dish with the bite mark. The app helps you add it once, right after your first dish or your first group.

## Safety

Nobody under 16 can join (the exact rules need a legal check before launch). Every post and restaurant has More → Report or Block. Reports hide the post at once and are reviewed within 24 hours. Blocking works both ways. Account deletion removes everything. Faces and voices are never sold or used for training.

## Sharing

A review can leave the app as a full-screen vertical video with every word captioned (`features/share/SPEC.md`), or as a "Review my plate" link for your story or a group chat, where anyone can chomp or type a review and you okay each one (`features/weblink/SPEC.md`). Friends show as a doodle with the house voice until they okay their real face, and anyone who says no is left out (`features/clip-okay/SPEC.md`).

You can also start a clip from an old food photo: say something to it, send it to one friend, and their comeback finishes it (`features/start-clip/SPEC.md`).

## Adding friends

One group link brings the whole chat in, and someone in the group okays each person. Scan a friend's code at the table and you're both in. Contacts and exact usernames send a request they accept. See `features/friends/SPEC.md`.

## Not in v1

Levels, XP and unlocks (held), the Your turn widget. The town, coins and the shop, the Test Kitchen bot, voice effects and disguise, Lock Screen and tinted widgets, public discover. Later ideas are in `ideas-later.md`. The older full design (town and economy) is kept in `history/launch-design-doc.md` for reference only.
