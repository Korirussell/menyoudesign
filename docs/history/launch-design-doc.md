# MenYou Town & Restaurant System: Launch Design

Dec 8, 2026 · @Kori

## Direction change: feed-first (Dec 10)

After building the town, we cut MenYou back to a feed-first app like BeReal and Locket. The town was the hardest part to build well, isn't the hook, and dragged in coins, tiers and a shop. The hook is: *your friend cooked something, and you leave a voice review that pops out of their plate as a talking chef head.* The town and economy sections below are kept for reference and are **not** in v1.

- **Three tabs:** feed, camera, you. Your restaurant is now your profile, with a storefront banner drawn in code instead of the isometric interior.
- **Levels instead of coins:** XP only from real friends (friend reviews your dish +10/15/20 by plating, you review +5, streak day +2, 7- and 30-day streaks +25 both). Levels unlock hats, tables, sticker packs and banner styles; a level badge shows on every chef head. No currency, no shop.
- **Voice-only reviews**, one per person per dish, 2 to 20 seconds.
- **Friends only.** No public discover, no stories row.
- **Kept:** dress-up and plating stars, talking heads, review streaks, the friends sheet, widgets (Fresh from the kitchen with the review drop, plus Your turn on the home screen), chef voice presets for the default greeting.
- **Cut for now:** the town (behind a feature flag), the Test Kitchen bot, coins and the shop, voice effects and disguise, Lock Screen and tinted widgets.
- **Build:** feature packages with Mock and Live backends, feature flags, analytics and crash reporting from day one, server-side image sizing, cursor-paged friends-only feed.

Mockups: the "MenYou, feed-first" board on the design canvas. Build prompt: the feed-first v1.3 package.

## Summary

MenYou launches with one loop: post a dish, friends step into your restaurant and leave voice reviews, both of you earn coins, and coins make your restaurant visibly nicer in every friend's town. The town is personal: each person arranges their friends' restaurants however they like, so the town is their friends list.

- **Audience:** public App Store, built to scale to large friend lists but tuned to feel best for small circles. Your closest friends live on Main Street around the town square; everyone else fills outer neighborhoods with no hard cap.
- **Coins come only from real people**, with one exception: a built-in Test Kitchen restaurant that teaches the loop during your first week. A voice review pays the owner 5 to 10 coins (more for better plating) and the reviewer 3. A reaction pays 1. A live streak pays 2 a day.
- **Coins buy three things:** looks (decor, signs, color sets, town decor), building upgrades (cart → stall → diner → restaurant), and small perks (streak freeze, a pinned special, a longer greeting). No real-money purchases and no random prizes at launch.
- **Art is AI-assisted:** a style model trained on the style guide makes the first drafts, then each asset is cleaned up to the 5 rules. Buildings are drawn once per tier and tinted per color set, which keeps the launch asset list near 100 sprites.
- **Launch needs:** the town, restaurant pages, the economy, invites, a home-screen widget, and the moderation Apple requires for user content. Scenes, events, nearby and paid coins come after launch.

## Lessons from inspiration apps and games

The apps that last pair a cute space with a real reason to come back every day. The ones that died offered rooms and avatars with nothing to do in them.

| App | What it did | What happened | Lesson for MenYou |
| --- | --- | --- | --- |
| [Bondee](https://en.wikipedia.org/wiki/Bondee) | 3D avatars, decorated rooms, mood status with friends | Topped Asian charts in Jan 2023, then users left within weeks, citing [little to do](https://xsmultimedia.com/?p=12064) plus a privacy scare; shut down March 2026 | A room is not a reason. Every visit must have something new (a dish) and something to do (review). Be very clear about face and data privacy. |
| [Locket](https://techcrunch.com/2022/08/02/locket-app-that-lets-yor-post-photos-to-your-loved-ones-homescreens-raises-12-5m) | Friends' photos on a home-screen widget, 20-friend limit | Hit No. 1 in 2022; still growing with younger users in 2025 | A small friend cap keeps it intimate. The widget is the re-engagement channel, not push. |
| [Finch](https://www.deconstructoroffun.com/blog/x0hd2ssr80y5n7gv0w967pg7hwd7tl) | Self-care tasks grow a pet; pet goes on 6-hour adventures; widget shows the pet | About 10M monthly users; D1/D7 retention 54%/37% | A living widget plus timed "come back later" moments works. Copy the friend-visit surprises. |
| [Neko Atsume](https://www.wikipedia.org/wiki/Neko_Atsume) | Put out toys; cats visit only while the app is closed and leave fish (currency) | Huge hit; the sequel added visiting other players' yards | "Things happened while you were away" is the hook. Visitors paying you is our model, but our visitors are real friends. |
| [FarmVille](https://Www.Wikipedia.org/wiki/FarmVille) | Visit neighbors' farms, gift, help | Reciprocity drove its spread; onboarding [pre-seeded gifts on 3 friends' farms](https://ca.linkedin.com/in/mredivo) | Reciprocity works: reviewing pays the reviewer too. Seed it in onboarding with a first review. Avoid spam requests. |
| [Animal Crossing: Pocket Camp](https://en.wikipedia.org/wiki/Animal_Crossing:_Pocket_Camp) | Decorate a camp; premium Leaf Tickets and random fortune cookies | Players called its pricing broken; ended service Nov 2024 and became a paid offline app | No random prize boxes, no premium currency at launch. Prices must feel fair in days, not months. |
| [BeReal](https://en.wikipedia.org/wiki/BeReal) | One random daily window to post; see friends only after posting | 73.5M users in Aug 2022, then a steep decline | Don't make the whole app one daily ritual. Give reasons to open beyond posting (visiting, reviews, upgrades). |
| [Duolingo](https://blog.duolingo.com/improving-the-streak) | Streaks plus Streak Freeze | 7-day streak users are 2.4x more likely to return the next day | Streaks work, but a freeze keeps them humane. The freeze is a perfect coin perk. |

Each app name links to a page about it; open those for screenshots.

## Core loop and the restaurant

Every coin traces back to a friend doing something with your food, so the fastest way to earn is to be a good friend and a good cook.

*Diagram: Most coins start with a friend reviewing your food (core loop · 6 steps, coins at the review)*

Reviews create most coins (reactions and streaks add a little); every other step either leads to a review or spends what reviews earned.

1. **Post:** snap up to 3 dishes a day. Plating stars come from the original photo; dress-up is cosmetic.
2. **Light up:** your building's windows glow and a red dot appears in every friend's town and their widget, and the dish shows up in their feed.
3. **Visit:** a friend taps your building and steps inside. Your chef pops out and plays your greeting.
4. **Review:** they leave a voice review on a dish (or a reaction). Their face pops out of your dish when you play it.
5. **Earn:** you get 5 to 10 coins per review, they get 3. Reactions pay you 1.
6. **Upgrade:** spend coins on looks, tiers and perks. Friends see the change from the street and inside.
7. **Return:** a nicer, busier restaurant gives friends a reason to stop by again, and their new dishes pull you back to them.

### The restaurant page

The same page opens from the town, the friends drawer, a feed post, or a profile. The feed has no stories row; it is just dishes.

- **Interior scene (top):** chef behind the counter with the talking greeting, chalkboard of today's dishes, wall of fame (best 3 dishes, framed), furniture you bought.
- **Today's menu:** up to 3 dishes, NEW tags, tap one to view and review.
- **Voice reviews:** today's reviews, each playing as the reviewer's talking head.
- **Menu book:** every past dish by week. Old dishes are read-only; reviews on them pay no coins, so the loop stays about today.
- **Your own restaurant** swaps the review button for Decorate, Upgrade and Shop.

## The personal town

Your town is your friends list drawn as a neighborhood: only you see your layout, but every restaurant in it looks exactly how its owner decorated it.

**Layout**

- **Main Street (close friends):** the blocks around the town square hold up to 12 restaurants you pin. They sit closest to yours and come first in your feed and widget.
- **Neighborhoods:** everyone else lives in blocks of 6 lots further out. A new block unlocks free whenever the town is full, with no hard cap. Past about 100 friends, blocks group into named districts you can jump between.
- **Small circles** see one cozy block; **big circles** get a city where Main Street still feels like home. Growing the town never costs coins.
- Your own restaurant faces the square.

**Arranging**

- New friends land on the nearest empty lot with a "new neighbor" ribbon for a day.
- **Arrange mode:** drag a restaurant to any lot; drop it on a friend's lot to swap; pin or unpin to Main Street. Layout is saved to your account only.
- Unfriending or blocking someone removes their restaurant and leaves an empty lot.

**Friends drawer**

- A pull-up drawer at the bottom of the town lists every friend, grouped by Main Street and each neighborhood.
- Each row shows the friend's face, restaurant, a red dot for a new dish, the review streak and whose turn it is, plus a Visit button.
- Tapping a row flies the camera to their building and rings it, so big towns stay easy to navigate. Sorting puts new dishes and your-turn streaks first.
- Zoom buttons (and pinch in the real app) let small circles see one cozy block close up and big circles zoom out to the whole city.

**What happens in the town**

- **New dish:** lit windows, a red dot, and the chef bopping in the window until you visit.
- **Busy:** a small crowd outside when a restaurant got 3+ reviews today.
- **Away:** windows dark and a "back soon" sign after 3 days without a post.
- **Visitors:** small chef heads walk to a restaurant when a friend reviews it, so the town shows real activity that happened while you were away.
- **Town decor:** benches, trees, lamps and monuments you buy for the square and roads. Only you see your town decor; it is a coin sink, not a status symbol.

**Adding friends on a public App Store**

- Invite link (opens the App Store, then pairs you as neighbors), contacts matching, username search, and an in-person "scan my chef" QR code on your profile.
- Friend requests are mutual: both sides accept before either restaurant appears.
- Empty lots show a "+" that opens the invite sheet, so the town itself asks you to fill it.
- Public discovery (nearby, suggested chefs) comes after launch; the town and economy are built so it can switch on without a redesign.

## Economy

A typical player with 6 active friends earns about 38 coins a day, so the first upgrade lands in under a week and the top tier takes about two months. All numbers are starting points to tune after launch.

### Earning

| Action | Coins | Limit |
| --- | --- | --- |
| A friend voice-reviews your dish | 5 × plating (1 star 1.0, 2 stars 1.5, 3 stars 2.0) = 5 / 8 / 10 | 1 paid review per friend per day |
| You voice-review a friend's dish | 3 | 5 paid reviews given per day |
| A friend reacts to your dish | 1 | 10 per day |
| Post with your streak alive | 2 | once a day |
| Streak milestones | 20 at 7 days, 60 at 30, 200 at 100 | once each |
| Test Kitchen reviews your dish | 5 | first 7 days only |

Typical day: 2 dishes posted, 3 reviews received at about 7.5 each (22), 3 reviews given (9), 5 reactions (5), streak (2) = **38 coins, about 260 a week.**

### Review streaks with friends

Each friendship has its own streak: the number of days in a row you have both voice-reviewed one of each other's dishes.

- **States each day:** your turn (they reviewed you, you owe them), their turn, both up, or kept.
- **Rewards:** +15 coins to both at 7 and 30 days. Streak days show as a flame on the friend's name tag in town, in the friends drawer, and as a banner inside their restaurant.
- **Why it matters:** your-turn streaks give a daily reason to visit specific friends, which is the review that pays both sides. A streak freeze covers one missed day for every friendship streak at once.

### Spending

| Item | Price | Time at 38/day |
| --- | --- | --- |
| Upgrade: cart → stall | 150 | 4 days |
| Upgrade: stall → diner | 600 | 16 days |
| Upgrade: diner → restaurant | 1,800 | 7 weeks |
| Decor item (awning, sign, plant, lights, furniture) | 30–300 | 1–8 days |
| Change color set | 100 | 3 days |
| Town decor (bench, tree, monument) | 40–400 | 1–11 days |

Each tier changes the building art and adds decor slots: cart 2 slots, stall 4, diner 6, restaurant 8 (outside and inside combined). A weekly shop of 6 rotating items gives a reason to check in without random prizes.

### Small perks

| Perk | Price | Rule |
| --- | --- | --- |
| Streak freeze | 50 | hold up to 2, like Duolingo |
| Pinned special | 80 | pin one dish to the top of your restaurant for 3 days |
| Longer greeting | 150 | greeting up to 20 s instead of 10 s, permanent |
| Custom sign font | 120 | 3 extra sign styles, permanent |

Perks never affect earning or plating stars, so coins can't buy a better score.

### Anti-farming

- All coins are granted by the server ledger, never by the app.
- Coins only flow between friends of 24 hours or more, which stops instant alt-account rings.
- A paid review must be at least 2 seconds of speech (on-device transcript) on a dish the reviewer actually opened.
- A report that is upheld reverses the coins from that review.
- Old dishes (menu book) earn nothing. Paid reviews received cap at 30 a day, so prices stay fair whether you have 5 friends or 500.

## Launch scope and the empty-town problem

A new user from the App Store often arrives knowing nobody, so day one has to work alone and then pull friends in.

### Day one with zero friends

- **The app is useful alone:** camera, plating stars, dress-up, your restaurant and your menu book all work without friends.
- **The Test Kitchen:** a house restaurant run by the MenYou chef sits on your town square. It posts a daily dish, reviews your first dishes with the on-device chef voice, and pays 5 coins per review for your first 7 days only. It teaches the loop without replacing friends.
- **First review in onboarding:** if you joined from an invite, your first action is a voice review on your inviter's latest dish, so both of you earn right away (FarmVille's pre-seeded gifts, adapted). Otherwise you review the Test Kitchen's dish.
- **Empty lots ask for friends:** the "+" lots open the invite sheet. Inviting is the only way the town grows.

### In for launch

- Personal town with arrange mode, Main Street pins and unlimited neighborhoods
- Restaurant page (interior, today's menu, voice reviews, menu book, wall of fame)
- Feed of friends' dishes (no stories row); tap a name to visit their restaurant
- Economy: earning, shop, 4 tiers, perks, server ledger
- Test Kitchen and invite flows
- Home-screen widget: your town's lit restaurants and the latest reviewer's face
- Moderation for Apple's [guideline 1.2](https://developer.apple.com/app-store/review/guidelines/): content filter, report, block, contact info, and a zero-tolerance agreement at signup

### After launch

| Feature | Why it waits |
| --- | --- |
| Scenes (skits with your chef and a friend's at a monument or shop) | Needs towns and restaurants people already care about |
| Seasonal events and limited decor | Needs a live content team and a stable economy |
| Nearby and suggested chefs | Public discovery raises moderation load |
| Real-money coins or cosmetics | Earned economy must be balanced first; paid coins must use Apple in-app purchase |
| Landmark tier (5th building tier) | Gives long-term players a goal once the first 4 tiers are reached |

## Art, tech and data

### AI-assisted art pipeline

1. **Train a style model** on 15 to 30 reference images drawn to the style guide (ink + soft light). Tools like [Scenario](https://help.scenario.com/articles/8374017641-train-a-style-model) train a private style model from as few as 10 images.
2. **Lock the camera:** every prompt uses the same 2:1 isometric angle, light from the top-left, a plain background and a fixed canvas size.
3. **Generate drafts** per asset, several options each.
4. **Clean up by hand** in a vector tool: redraw outlines at 2.2 pt warm ink, snap colors to the palette, apply the gradient and shadow rules. AI drafts never ship unedited.
5. **Export** as @3x PNG sprites with the anchor at the tile's bottom center. Glows and the red dot stay live in code so they can pulse.
6. **Check the model's license** allows commercial use before shipping.

**Cut the asset count with tinting:** draw each building tier once in grayscale plus a tint mask, then color it per restaurant set in code. 4 tiers × 6 color sets becomes 4 drawings.

| Asset group | Launch count |
| --- | --- |
| Building tiers (grayscale + tint mask) | 4 + Test Kitchen |
| Exterior decor (awnings, signs, doors, plants, lights, roof toppers) | about 24 |
| Interior (3 room sizes, 6 wallpapers, 6 floors, furniture) | about 36 |
| Town tiles, fountain, trees, lamps, benches, monuments | about 20 |
| Shop and UI icons | about 20 |

### Tech

- **SpriteKit inside SwiftUI** (`SpriteView`) for the town and interior. `SKTileMapNode` supports [isometric tile sets](https://www.kodeco.com/137216/whats-new-spritekit-ios-10-look-tile-maps) for the ground.
- Buildings are sprites sorted by depth (row + column), so nearer buildings draw over farther ones.
- Pan and pinch on the town camera; tap a building to zoom into the door, then cross-fade to the interior.
- Talking heads use the shared `ChefHead` and `FlapScheduler` from v1.2, with each person's saved hat fit.
- Restaurant page content below the interior stays SwiftUI.

**At scale:** the town only draws blocks near the camera, restaurant data loads per block, and audio streams from a CDN, so a 500-friend town costs about the same on screen as a 6-friend one.

### Data (Supabase)

| Table | Holds |
| --- | --- |
| `restaurants` | owner, name, color set, tier, greeting audio, pinned special |
| `items` | catalog: kind, slot, tier needed, price, perk flag, shop week |
| `restaurant_items` | what each owner owns and where it is placed |
| `town_layouts` | per user: friend id → lot (block, x, y) |
| `town_decor` | per user: decor item → lot |
| `reviews` | dish, reviewer, audio, transcript, length, paid flag |
| `coin_ledger` | every grant and spend with its reason; balance is the sum |
| `visits` | who opened which dish, for "new dish" lights |
| `streaks` | current streak, freezes held |

Server functions validate every purchase, placement and coin grant; the app only asks.

## Risks, metrics and open questions

### Risks

| Risk | Fallback |
| --- | --- |
| Novelty fades after the town is decorated (Bondee) | New dishes every day are the content; weekly shop and later events add goals |
| Empty town for users who invite nobody | Test Kitchen, single-player value, invite prompts on empty lots |
| Review farming between friends | Pair caps, 24-hour friendship rule, minimum speech length, server ledger |
| Voice reviews used for abuse on a public app | Transcript filter before upload, report and block, 24-hour response, agreement at signup |
| Face and data privacy fears | Plain-language privacy screen; faces and audio never sold or used for training; delete account deletes everything |
| Art scope creep | Tint masks, a fixed launch asset list, AI drafts with a strict cleanup checklist |

### Metrics to watch

- **Activation:** share of new users with 3+ friends by day 3.
- **Retention:** D1 / D7 / D30. [Finch](https://www.deconstructoroffun.com/blog/x0hd2ssr80y5n7gv0w967pg7hwd7tl) reports 54% / 37% D1/D7, a good bar.
- **Loop health:** reviews per posted dish, share of new dishes visited within 24 hours.
- **Economy:** coins earned vs spent per week, days to first upgrade (target under 7).
- **Growth:** invites sent per user, invite-to-install rate.

### Open questions

- How many Main Street pins: 12, or 20 like Locket's friend cap?
- Should reviewers earn for reviewing the Test Kitchen after week one (small amount), or nothing?
- Can friends see each other's town layouts, for example a "you're on my main street" moment?
- Who answers reports within 24 hours at launch?

## Widgets (launch)

The widget is how your dish reaches friends, Locket-style: post a dish and it lands on their home screens. Mockups are on the design canvas (Widgets board).

- **Fresh from the kitchen (lead widget, small and large):** a friend's newest dish as their plated sticker on their table, their chef head, a red dot until seen. Tap to enter their restaurant on that dish. Configurable: everyone, Main Street only, or one friend ("adil's kitchen", which also shows your streak).
- **Review drop (a state of the lead widget):** when someone reviews your dish, the widget switches for a few hours to their head popping out of your plate, the transcript in a bubble and the coins earned. Tap to hear it with the flap.
- **Your turn (second widget, small plus Lock Screen):** the friend's face, streak days and time left before midnight. Lock Screen circle shows "🔥 3 your turn"; the rectangle shows the top friend.
- **Clear and tinted modes (iOS 26):** every widget has a tinted version where ink outlines carry the look; food photos keep their colors.
- **Onboarding and posting:** an onboarding step ("put your friends on your home screen") and the post confirmation ("now on 8 home screens"). Track the share of users with a widget by day 3.
- **Updates:** WidgetKit push from a Supabase edge function for new Main Street dishes, reviews on your dish and your-turn changes; everything else batched. Updates are budgeted, so design for "within minutes", not instant. The server makes small widget-sized images. Reported or blocked content is pushed off widgets right away.
- **Later:** quick reaction buttons on the widget (pays +1 without opening the app) and the medium Town window.

## Ideas for later

Good ideas saved for updates after launch. Top three to do first are marked ⭐.

**Reasons to post**

- ⭐ **Weekly theme from the Test Kitchen:** "egg week", "$5 dinner", with a badge for everyone who posts one. Answers "what do I post?"
- **Order up:** ask a friend to cook something ("make me your ramen"); it shows on their widget and cooking it pays both a bonus.

**Social**

- ⭐ **Collab dish:** cook together and both chefs' heads go on one post; coins are split.
- **Voice replies to reviews:** the owner answers a review so the two heads talk back and forth. Cheap, reuses the talking heads.
- **Potluck table:** a group event where everyone posts one dish onto one shared table picture.

**Collecting and status**

- **Food passport:** every friend's dish you review becomes a stamp.
- **Chef titles:** "breakfast specialist", "3am chef", "top critic at Adil's", shown on your sign and the wall of fame.

**Growth**

- ⭐ **Share out:** export a dish as a short vertical video (plate, your chef head saying the review, a small invite link) for Instagram Stories and TikTok.
- **Menu Wrapped:** a monthly or yearly recap narrated by your chef (most-reviewed dish, top critic, longest streak).

**Useful extras**

- **Voice recipe:** the owner records how they made it; it unlocks after you review.
- **Close-friends-only dishes:** visible to Main Street only.

## Sources

- [Bondee, Wikipedia](https://en.wikipedia.org/wiki/Bondee)
- [Why Bondee users left, XS Multimedia](https://xsmultimedia.com/?p=12064)
- [Locket raises $12.5M, TechCrunch](https://techcrunch.com/2022/08/02/locket-app-that-lets-yor-post-photos-to-your-loved-ones-homescreens-raises-12-5m)
- [Locket picks up steam with Gen Alpha, TechCrunch](https://techcrunch.com/2025/11/03/lockets-social-app-is-picking-up-steam-with-gen-alpha)
- [How Finch uses gamified widgets, Deconstructor of Fun](https://www.deconstructoroffun.com/blog/x0hd2ssr80y5n7gv0w967pg7hwd7tl)
- [Neko Atsume, Wikipedia](https://www.wikipedia.org/wiki/Neko_Atsume)
- [FarmVille, Wikipedia](https://Www.Wikipedia.org/wiki/FarmVille)
- [FarmVille reciprocity notes from a former Zynga lead, LinkedIn](https://ca.linkedin.com/in/mredivo)
- [Animal Crossing: Pocket Camp, Wikipedia](https://en.wikipedia.org/wiki/Animal_Crossing:_Pocket_Camp)
- [Pocket Camp's Leaf Ticket pricing, Destructoid](https://destructoid.com/?p=234488)
- [BeReal, Wikipedia](https://en.wikipedia.org/wiki/BeReal)
- [Improving the streak, Duolingo](https://blog.duolingo.com/improving-the-streak)
- [How the streak builds habit, Duolingo](https://blog.duolingo.com/how-duolingo-streak-builds-habit)
- [App Review Guidelines, Apple](https://developer.apple.com/app-store/review/guidelines/)
- [Train a style model, Scenario](https://help.scenario.com/articles/8374017641-train-a-style-model)
- [SpriteKit tile maps, Kodeco](https://www.kodeco.com/137216/whats-new-spritekit-ios-10-look-tile-maps)
- [The atomic network, Andrew Chen](https://www.lennysnewsletter.com/p/the-atomic-network)
