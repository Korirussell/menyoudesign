# Plan: the fastest clean plate

Written December 25, 2026. Kori said "Yes, all of it" to the mockup, then "no timer". Play it in `prototype/fast-plate.html`; the rules are in `prototype/fast-plate/SPEC.md`. I read the server and app code on `table-feed` (74406a9) for this plan. I didn't run either one.

## 1. What people get

- Friends finish a dish together. Each chomp takes that friend's share off the plate.
- No timer shows anywhere. Once the plate is clean, it says "eaten in 11 seconds". If it took over an hour, it only says "clean plate".
- The group's fastest plate this week turns gold right away, and stays gold until somebody beats it. Sunday crowns it.
- Chomps are unlimited, one per dish. You get one Devour a day.
- Swatting is a toy. Anybody can swat anybody, as often as they like, and nothing changes.
- The group only sees wins. Your own usual time is private.

## 2. Rules the server decides

| Rule | Exactly |
| --- | --- |
| Start | `called_at`: when the "food's up" note goes out, which is right after posting. A dish posted from 1 to 9 AM in the group's time zone waits until 9 AM, for both the note and the start. Friends can still eat it earlier. |
| Who has to eat | `table_for`: the friends in the group when it was posted, who opened the app in the last 7 days and haven't hidden the cook. Saved at posting, so somebody joining later can't undo a clean plate. Anybody else can still chomp. |
| Clean | Everybody in `table_for` has chomped, and there are at least 3 of them (already settled). Somebody who leaves the group stops counting. |
| Time | `cleaned_at` minus `called_at`, by the server's clock, never the phone's. If it's clean before 9 AM on a held dish, it has no time. |
| Over an hour | The server sends no time to the group. Only the cook's own stats use it. |
| Gold | The lowest time in the group from Monday to Sunday in its time zone, an hour at most. On a tie the earlier plate keeps it. If the dish is deleted, the next fastest gets it. |
| Devour | One per person per food day (4 AM to 4 AM), checked on the server. A second one is saved as a plain chomp and the app is told, so nobody's bite fails. For drinks it's the chug, from the same daily one. |

## 3. Changes, in order

**1. Server: remember the times.** A migration and `api`, no visible change.
- `dishes` gets `called_at`, `table_for` and `cleaned_at`. Older dishes keep these empty and never win anything.
- `post_dish` fills in the first two. `add_sized_bite` already locks the dish and spots a clean plate, so it sets `cleaned_at` there and checks the daily Devour.
- The feed adds each dish's `tableFor` and `cleanIn` (seconds, or nothing), plus the group's `gold` and whether my Devour is left.
- The timer that already runs every 5 minutes also sends the notes held overnight.
- Two new asks: `week` (the awards) and `stats` (mine only).
- The web test app and today's iPhone app must keep working. `nibble` stays accepted.

**2. App: shares and swats.** The food is split into one share for each friend in `tableFor`, in `Food.swift`, `Bites.swift`, `DishCard.swift` and the widget's `ServingView.swift`. The cough-up still brings the food back whole first. Sleeping faces show who hasn't eaten. `Swatting.swift` stops asking the server, and works on every friend for everybody.

**3. App: one Devour.** Tap is a chomp and hold is the Devour, so the nibble goes away. Once it's used, a hold does a plain chomp and says "You used today's Devour". The cook gets a note, "Dee devoured your croffle".

**4. App: the clean plate.** The time card, the plate turning gold, and the gold plate in the feed. The app checks for news every 30 seconds today, which is too slow to watch friends crash in, so it checks every 3 seconds while a dish under 2 minutes old is on screen and not clean. After that it goes back to 30.

**5. App: Sunday and your stats.** Sunday opens with the week's gold plate played back from the real bite times, then the other awards. A group with no gold plate that week skips it. An award with no clear winner is left out. Stats sit with your own dishes: fastest plate, usual plate (the middle of the last 30 days), first bites, Devours, and the best time to post once there are at least 4 dishes at two times of day.

## 4. Notes on people's phones

| Note | When |
| --- | --- |
| Food's up | The existing "posted" note with new words. It stays at 2 a day for each friend, as settled. |
| Devoured | When somebody spends their Devour on you. New, and one per friend per day at most. |

The "one bite left" note in the mockup is **not** in this plan. It would single out the one friend who hasn't eaten.

## 5. What could go wrong

- **No notes, no race.** iPhones get no notes until the Apple push key is saved, which is due January 4. Friends who turn notes off will slow every plate.
- **A third dish in a day.** Friends only get 2 notes a day, so that dish will usually be slow.
- **Chomping without looking.** People may tap just to win. Watch how many people chomp and never play the cook's story. If it's most of them, only count a chomp for the time once the dish has been on screen for 2 seconds.
- **Bigger groups are slower.** Times are only compared inside one group.
- **The free plan.** Checking every 3 seconds for up to 2 minutes is at most 40 small answers per dish per person watching. An answer that says nothing changed is already tiny.

## 6. Tests

- Server: two last bites at the same moment make one clean plate; a friend who joins or leaves midway; a dish held until 9 AM; a week that ends on Sunday night in the group's time zone; a second Devour; a tie; a deleted gold plate; no time sent for a plate over an hour; nobody can read somebody else's stats; the old app still posts and chomps.
- App, in the simulator: shares for 3, 6 and 7 friends and for a drink; a swat during a chomp; Devour used up; the time card, gold and not gold; a slow plate; Sunday with and without a gold plate; empty stats; Reduce Motion.
- Only on real iPhones: the notes, and a real race with 4 people.

## 7. Needs Kori

- A yes before the database change goes live.
- The Apple push key by January 4.
- A look at each step in the simulator before it merges.
