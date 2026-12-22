# MenYou: product

## The hook

Your friend cooked something. You hold a button and leave a voice review, and it pops out of their plate as your talking chef head. That's the app.

## Who it's for

Friends who cook and want to show each other. It's friends only: no public feed, no strangers, no follower counts. It ships on the public App Store and should handle big friend lists, but it is tuned for a small circle.

## The core loop

1. **Post a dish.** Snap it, the app cuts it out, you style it (plate, square plate, sticker or whole photo, a background, up to 5 stickers), label up to 4 ingredients, and name it with a typed or voice caption. Up to 3 dishes a day.
2. **It lands on friends' home screens** (the "Fresh from the kitchen" widget) and at the top of their feed.
3. **Friends review it.** Hold to record a voice note for 2 to 20 seconds, or tap **Aa** and type one that their chef says in their own gibberish. Their chef head pops out of your plate and says it, with a moving mouth.
4. **Both of you earn XP**, levels go up, and levels unlock hats, tables, sticker packs and storefront banners.
5. **Streaks** keep it going. Review each other every day and the flame count grows.

## First minute

Name your restaurant, snap your face with the live camera, record 8 sounds, and your own head talks. That takes under 60 seconds. Inviting friends and adding the widget come after. Your feed starts with one welcome dish from the founders, ready to review.

## The three tabs

- **Feed:** friends' dishes, newest first. Each card shows the plated dish with ingredient labels, plating dots, the reviewers' heads, Play all, and Hold to review.
- **Camera** (the middle button): the posting flow.
- **You:** your restaurant, which is your profile. A drawn storefront with your awning and your chef in the window, today's menu (3 slots), your menu book of past dishes, your level, and settings.

A friend's restaurant looks the same, plus a review streak card and a greeting their chef speaks.

## Levels

XP comes only from real friends:

| Event | XP |
|---|---|
| A friend reviews your dish (voice or typed) | +10 / +15 / +20 by plating (1, 2 or 3 dots) |
| You review a friend | +5 |
| A streak day with a friend | +2 |
| A streak reaches 7 or 30 days | +25 to both |

Total XP to reach level L is `25 × L × (L − 1)`. Titles: dishwasher (1–2), prep cook (3–4), line cook (5–6), sous chef (7–9), head chef (10–14), executive chef (15–19), legend (20+). Unlocks per level are in `prototype/data/levels.json`.

There are no coins, no shop, and nothing to buy.

## Review streaks

A streak with a friend counts the days you have both reviewed each other. Each friend shows one of four states: **your turn** (they reviewed you today), **their turn** (you reviewed them), **both ✓** (kept today), or **none**. One streak freeze is held from level 5, and a new one arrives each Monday.

## Voices

Every chef talks in their owner's own gibberish, like Animal Crossing. During onboarding you record 8 short sounds (ba, ki, mo, pe, nu, ta, ri, so), and the app strings them into gibberish for anything typed: your greeting, typed reviews and typed captions. Pitch and speed sliders tune it. Voice notes are always your real voice.

## Widgets

- **Fresh from the kitchen:** a friend's newest dish, their head, and a dot until you've seen it. For a few hours after someone reviews your dish it switches to the **review drop** state: their head pops out of your plate with the transcript and the XP you earned.
- **Your turn:** the friend whose turn it is, streak days, and time left before midnight.

## Safety

Every post and restaurant has More → Report or Block. Reports hide the post at once and are reviewed within 24 hours. Blocking works both ways. Account deletion removes everything. Faces and voices are never sold or used for training.

## Not in v1

The town, coins and the shop, the Test Kitchen bot, voice effects and disguise, Lock Screen and tinted widgets, public discover. Later ideas are in `ideas-later.md`. The older full design (town and economy) is kept in `history/launch-design-doc.md` for reference only.
