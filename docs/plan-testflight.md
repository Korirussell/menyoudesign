# Plan: the fixes before TestFlight

**Replaced on December 25, 2026.** Kori chose about 2 days of testing with friends, then the App Store, on a short launch checklist. The dates below no longer apply. The findings and the iPhone checklist still do.

Written December 23, 2026, from the outside review of commit 7f21f8d. The app and server code haven't changed since then. The only later commit adds pictures.

Kori said yes to starting number 1, and to suggestions 1 to 5, on December 23. Kori also said no to paying for Supabase, so the plan now fits its free plan.

I checked every finding by reading the code. I didn't run the app, the server or any test for this plan.

## 1. Summary

- **Your iPhone:** a build after pull request 4, about December 31. Today's version also works from Xcode, with the bugs below.
- **Friends:** pull requests 5 to 15 land by January 13. Upload that day, send it to Beta App Review, and invite friends once Apple approves. I'm aiming for January 18.
- **The outside group:** safety fixes from January 19 to 31, so they can start February 1.
- **The App Store:** after the test. It's only listed here.
- **Biggest risks:** reporting and hiding (pull requests 8 and 9) are the largest new piece, and Apple can turn the build down without them. The free plan's 5 GB of downloads a month is the other one, and numbers 5 and 12 deal with it.
- **Room to spare:** about 11 days of work fit in 12 weekdays, leaving out January 1. If January slips, cut in the order at the end of part 4.

## 2. Decisions I need to make

All six are answered. The first five change or build on something in `DECISIONS.md`, so each pull request below adds its line there.

**1. When does a plate become clean?** Used by: pull request 11.
- A: Keep it. The whole group chomping makes a clean plate, even in a group of 2.
- **B (chosen): It needs at least 3 people besides the cook, and a tap brings the food back.** Below that, the food and munching heads stay.
- Why: with 2 people, one chomp hides both the food and the munching head the cook wants to see.

**2. How long does the mouth-full prompt stay?** Used by: the F10 part of pull request 7.
- A: Always 3 seconds. After you allow the mic, a fresh 3 seconds starts.
- **B (chosen): 3 seconds, but once you allow the mic it stays until you use it or 8 seconds pass.**
- Why: 3 seconds is short for someone who has just read Apple's question, and that happens only once.

**3. Do chomps ever notify the cook?** Used by: pull request 14.
- **A (chosen): Build the one silent note 30 minutes after posting, as already decided.**
- B: Leave chomps on the widget only for this test.
- C: Notify for every chomp, as the review wants. This undoes your rule.
- Why: it brings the cook back without buzzing. It's also the first thing to cut if time runs out.

**4. When does the app ask about notifications?** Used by: pull request 13.
- A: Only after a first post, as decided. The app also asks after a review today.
- **B (chosen): After a first post, review or chomp, whichever comes first. Still asked only once.**
- Why: people who only chomp are never asked today, so they never hear that a friend posted.

**5. When does the widget guide open?** Used by: pull request 13.
- A: After a first dish or first group, as now. In a group, that's one second after the feed loads.
- **B (chosen): After they've heard a head talk, or on their second visit if they haven't.** If the notification question is due at the same moment, the guide goes first and the question waits for the next visit.
- Why: today it covers the feed before a new friend has seen what the app does.

**6. Do we keep every dish until April 1?** Used by: pull requests 5 and 12.
- **Chosen: stay on Supabase's free plan.** Every dish still stays until April 1, as long as pictures get smaller and the app stops downloading things it already has.
- If downloads still run high, the fallback is below. Deleting dishes wouldn't help much, because old dishes are hardly ever downloaded again.

### What the free plan means

The limits are [1 GB of files and 5 GB of downloads a month](https://supabase.com/docs/guides/platform/billing-on-supabase). These numbers are my estimates for 16 people who each post once a day for 28 days, chomp, review and open the app 10 minutes a day. Nothing is measured on a real iPhone yet.

| | Today's app | After numbers 5 and 12 |
|---|---|---|
| One dish picture | about 0.5 MB | about 0.1 MB or less |
| Files stored by the end | about 0.3 GB of 1 GB | about 0.1 GB |
| Pictures and voices downloaded | about 4 GB | about 1.3 GB |
| Feed checks by the app and widget | about 3.4 GB | under 1 GB |
| **Total downloads in the month** | **about 7 GB of 5 GB** | **about 2 GB** |

**The new feed, added December 24.** Every friend also downloads the cook's story once, and the drink and group photo if there are any. In groups of 8, a story of 6 to 15 seconds adds about 0.1 to 0.3 GB a month. If every dish had both extra pictures at 0.1 MB each, they would add about 0.6 GB. That makes at most about 3 GB of 5 GB, as long as each phone keeps what it has downloaded and the widget skips the extras. This is an estimate too.

- **Space is fine.** All dishes fit until April 1, even at today's picture size.
- **Downloads are the problem.** Every phone downloads each picture for the app and again for the widget. The app also fetches the whole feed every 30 seconds, and the widget every 30 minutes, even when nothing changed.
- **If we go over:** Supabase emails you and gives a grace period. After that, pictures and requests can [stop working until the next billing month](https://supabase.com/docs/guides/platform/billing-faq). So check the usage page every week, starting February 1.
- **Fallback at 3 GB in one month:** the app checks every 2 minutes instead of 30 seconds, and the widget every 2 hours. More than about 30 testers would also need this.
- **Pausing:** a free project can pause after about [a week of low activity](https://supabase.com/docs/guides/platform/free-project-pausing). Friends using the app should keep it awake. Before the test, and in March, open the app every day or two. A paused project can be restored for a year, but the app doesn't work until then, and the April 1 wipe needs it awake.

## 3. Findings checked

**Confirmed** means the code does what the finding says. It doesn't mean I saw it happen.

Swift files are in `ios/MenYou/`. `index.ts` is `friend-test/supabase/functions/api/index.ts`, and SQL functions are in `friend-test/supabase/migrations/`.

"Separate copy" means the `next-clips` branch on your Mac, which isn't pushed. I haven't seen its code. Those notes are what the TestFlight thread reported.

### Before friends

| ID | Verdict | Evidence |
|---|---|---|
| F1 | Confirmed | `Joining.swift` `keepFace` saves the key only after the reply. SQL `join_group` always adds a member. |
| F24 | Confirmed, partly fixed in the separate copy | `index.ts` `post` calls `add_dish`, then `set_plate`. If the second fails, the dish stays, nobody is notified, and trying again adds another. |
| F2 | Confirmed, less severe | `SettingsScreen.swift` `leaveTest` clears the key only on success, so a second try is refused. Restarting the app gets you out, but leaves saved photos on the phone. |
| F3 | Confirmed | `index.ts` `join` and `face` upload both pictures before `keeping` starts. If the second fails, nothing points at the first. |
| F8 | Confirmed: no time limit. The lost callback **needs a real iPhone** | `AppState.busyWith` waits forever. `Camera.snap` and `Notifications.turnOn` each wait for Apple's callback. |
| F9 | Confirmed | `AppState.busyWith` and `Reviewing.swift` `beginHold` return silently while `busy` is on. |
| F10 | Confirmed | `MouthFull.swift` `askWithMouthFull` hides the panel after you tap Allow. `testAFriendDevoursAndTalksWithTheirMouthFull` expects that. |
| F19 | Confirmed | `Models.swift` `Feed.isClean` needs everyone but the cook, which is 1 person in a pair. `PostCard.swift` `DishStage` then hides `Munchers`. |
| F43 | Confirmed | `RootView.swift` shows plain paper for `.opening` until `Watching.swift` `enterKitchen` has the whole feed. |
| F38 | Confirmed | `PushSheet.swift` `offerPush` is called after a review, a post or the widget guide, never after a chomp. The You tab does have a switch. |
| F13 | Confirmed in code | `Sound.swift` `Ears.listenAlong` uses the `.playback` setting for every sound, which ignores the silent switch. |
| F11 | Needs a real iPhone | `Sound.swift` doesn't watch for calls. The app does drop a recording when it stops being active, which may cover a full-screen call but not a banner. |
| F12 | Confirmed | `Reviewing.swift` `send` clears `unsent` before sending anything. |
| F16 | Confirmed | `Gibberish.swift` `phrases` only reads A to Z, digits and apostrophes. The words still show. |
| F30 | Confirmed | `index.ts` `review` and `comeback` save `levels` unchecked. `Models.swift` needs a list of numbers, or the whole feed fails. |
| F5 | Confirmed | SQL `group_info` returns `size`. `Joining.swift` `findGroup` reads only `name`. |
| F44 | Confirmed, wording fixed in the separate copy | `AddWidgetSheet.swift` `offerWidgetOnceInAGroup` opens it 1 second after the feed loads. |
| F48 | Confirmed | `JoinScreens.swift` `AgreeScreen` has one tick for age and consent. |
| F51 | Confirmed: no scrolling | `JoinScreens.swift` `AgreeScreen` has no scroll view. Whether text is cut off needs a small simulator with large text. |
| F55 | Confirmed | Neither `JoinScreens.swift` nor `SettingsScreen.swift` shows a contact. |
| G3 | Confirmed | `Watching.swift` `remove` reports only dishes, through `note`. That hides the dish from you and adds an `events` row. It alerts nobody, though the app says Kori will see it. |
| G5 | Confirmed | `index.ts` has no ask that removes a review. You can redo it, or the cook can delete the dish. |

### Before the outside group

| ID | Verdict | Evidence |
|---|---|---|
| F6 | Confirmed | SQL `join_group` checks only the code and the 8-person limit, and tells nobody. |
| F29 | Confirmed | `Pantry.swift` `stock` decodes every picture in the feed at once. |
| F31 | Confirmed: no size check | `index.ts` `store` trusts the type the phone claims. Only the 5 MB file limit applies. A crash is unproven. |
| F32 | Confirmed | `index.ts` `pushOn` saves any address, and the server later sends to it. |
| F33 | Confirmed | `index.ts` reads the whole upload before it checks the key, and nothing limits how often. |
| F17 | Confirmed | SQL `redo_review` clears the comebacks. The app doesn't warn you. |
| F20 | Confirmed | `Models.swift` `Feed.isClean` counts today's members, so a new member undoes old clean plates. |
| F21 | Confirmed | `Chomping.swift` `chomp` ignores a chomp while another is playing. |
| F22 | Confirmed in code | `Watching.swift` `refresh` replaces the feed even if a chomp was sent after it started. |
| F39 | Confirmed | SQL `read_feed` says On if any of your devices is saved, whatever this iPhone's setting says. |
| F40 | Confirmed, mostly fixed in the separate copy | A tapped notification closes your work. After that fix, a tap about a deleted dish still says nothing. |
| F42 | Confirmed | `events` keeps the report, but the dish and photo go. If the reporter leaves, the report goes too. |
| F45 | Confirmed | Nobody can review your dish when you're alone. `PostCard.swift` also says your dish is on friends' feeds. |
| F27 | Needs a real iPhone | `Camera.swift` always uses the wide lens. Blur close up can't be judged from code. |
| F49 | Confirmed | `HoldButton.swift` looks like a button to VoiceOver but gives it no action. |

### Outside the code

| Item | Verdict | Evidence |
|---|---|---|
| Workflow runs only from `main` | Confirmed | `testflight.yml` checks for `refs/heads/main`. Uploading from Xcode doesn't need it. |
| Merging republishes the web app | Confirmed | `pages.yml` runs on any change to `friend-test/app/`, and the branch has one. |
| Builds stop after 90 days | Confirmed | [Apple's TestFlight page](https://developer.apple.com/help/app-store-connect/test-a-beta-version/testflight-overview). |
| Free plan pauses | Confirmed | [Supabase](https://supabase.com/docs/guides/platform/free-project-pausing) looks at activity over 7 days. |
| Old server key | Confirmed | Supabase plans to end it [in early 2027](https://supabase.com/docs/guides/getting-started/migrating-to-new-api-keys), with no exact day. |

## 4. Pull requests in order

Rules for all of them:

- They go into `claude/project-thread-a76v8k`, not `main`, until number 15.
- App ones also teach `Samples/SampleKitchen.swift` any new ask, so simulator tests can cover it.
- A database change goes live first, and the function goes live in a later step. You're at the Mac for the first, because Supabase's yes prompt times out after a minute.
- Database changes keep every existing ask working, so today's app and the web app carry on. To undo one, put the previous function back and leave the new columns alone.
- To undo an app change, revert the pull request and send a new build with a higher build number.
- **For Adil** marks folders `CLAUDE.md` gives him. You've said it's just you for now, so nothing waits on his review.

### 1. Joining and posting twice is safe, on the server

- **Goal:** a lost reply never makes a second person or a second dish.
- **Covers:** F1, F24.
- **Files:** `index.ts`, a new migration `safe_retries.sql`, `check-kitchen.mjs`.
- **Change, joining:** the app can send a random join ID. The server looks for that ID in the group before it checks the 8-person limit. If it's there, the server saves the newest name, hat and face, removes the older pictures, and returns the same key.
- **Change, posting:** the app can send one ID per photo taken. The dish and its plate save in one step. A repeat updates the same dish, removes the older upload, and notifies nobody again.
- **Never logged:** the join ID can fetch a chef key. The function checks its shape first, because a database error can repeat a bad value.
- **Database:** optional `members.join_id`, unique in a group, and `dishes.post_id`, unique per person. New functions `join_once` and `post_dish`. The old functions stay.
- **Undo:** put the previous function back.
- **Done when:** new checks pass for a repeat join, a repeat join into a full group, a changed name and face, a repeat post, two joins at once, and both asks without an ID. The number of stored files is right after each.
- **Size:** half a day. **Depends on:** nothing.

### 2. Deleting always finishes, and leftovers get cleaned

- **Goal:** "Delete everything" can be tapped again safely, and no photo is left behind.
- **Covers:** F2, F3.
- **Files:** `index.ts`, a new `friend-test/tools/kitchen-admin.mjs`, `check-kitchen.mjs`, `friend-test/README.md`.
- **Change, server:** `leave` with a key that's already gone answers "done". This also fixes builds already on phones. If the second face picture fails to upload, the first is removed. Once the rows are gone, a failed file removal is logged without names or keys and doesn't fail the request.
- **Change, script:** `kitchen-admin.mjs` runs on your Mac. It removes files older than a day that nothing points to, shows how much space dishes use, removes one person with their files, and later wipes everything. It only lists what it would do until you add `--yes`.
- **Database:** none.
- **Undo:** put the previous function back. Removed files can't come back, which is why the script lists first.
- **Done when:** new checks delete twice, plant a loose file and see the script remove only that one, and remove one person without touching the others.
- **Size:** a day. **Depends on:** 1, because both change `join`.

### 3. Bring over the finished fixes

- **Goal:** stop fixing the same code in two places.
- **Covers:** F40, the wording part of F44, part of F24, and the undo bar covering the mouth-full prompt.
- **Files:** whatever those fixes touched in the separate copy. I expect `Features/Widgets`, `Features/Notifications`, `Features/Review`, `Features/Comeback` and `Features/Camera`.
- **Change:** copy only those fixes from `next-clips`. The question about faces in clips and the plate video stay behind.
- **Database:** none.
- **Undo:** revert.
- **Done when:** their simulator tests pass here, and nothing about clips or video shows in the app.
- **Size:** half a day. **Depends on:** nothing. **For Adil:** notifications, widgets.

### 4. Joining and posting twice is safe, in the app

- **Goal:** the app uses number 1, and tells you a group is full before you take pictures.
- **Covers:** F1, F24, F5, and the saved photos left behind in F2.
- **Files:** `Joining.swift`, `CameraScreen.swift`, `ChefKey.swift`, `Watching.swift`.
- **Change:** keep the join ID in the keychain until the chef key is saved, so force quitting doesn't lose it. A new photo gets a new post ID. `findGroup` reads `size` and stops at 8, unless this phone already has a join ID for that group. Being sent back to the code screen also clears saved photos.
- **Database:** none.
- **Undo:** revert. The server still takes asks without an ID.
- **Done when:** simulator tests lose the first reply to a join, a post and a delete, try again, and find one person, one dish and the code screen. Another test stops at a full group.
- **Size:** half a day. **Depends on:** 1 and 2 live, 3 merged.

**Your own iPhone gets a build here.**

### 5. The server refuses bad input, uses the new key and sends less

- **Goal:** one bad value can't break a group's feed, the server survives Supabase retiring its old key, and unchanged feeds cost almost nothing.
- **Covers:** F30, the server key, the server half of the download limit.
- **Files:** `index.ts`, `check-kitchen.mjs`.
- **Change:** `levels` must be a list of at most 240 numbers from 0 to 1. The app sends about 200 at most. The function reads the new key first and falls back to the old one.
- **Change, downloads:** the app can say which version of the feed it has. If nothing changed, the server answers only "same". It also accepts HEIC, the iPhone's small picture format, which keeps see-through cut-outs.
- **Database:** none. First, a read-only look for bad `levels` already saved.
- **Undo:** put the previous function back.
- **Done when:** checks refuse text, a huge list and a number above 1, and still take a normal recording. Others get "same" for an unchanged feed, and the full feed after a chomp. Turn the old key off only after the function has answered with the new one.
- **Size:** half a day. **Depends on:** nothing.

### 6. Taps never freeze or vanish

- **Goal:** the app always answers a tap, and a failed review is kept.
- **Covers:** F8, F9, F12.
- **Files:** `AppState.swift`, `Camera.swift`, `Notifications.swift`, `Reviewing.swift`.
- **Change:** taking a picture gives up after 5 seconds, and registering for notifications after 10. Time spent on Apple's own question doesn't count. A tap or hold while something is sending says "Still sending, one second." A failed review stays with its dish until it sends or you throw it away.
- **Database:** none.
- **Undo:** revert.
- **Done when:** simulator tests use a stand-in camera and a stand-in registration that never answer, and get the buttons back. Another fails a review, sends one on a different dish, and still finds the first.
- **Size:** a day. **Depends on:** 3 and 4. **For Adil:** notifications.

### 7. Sound and the mic behave

- **Goal:** the mic works the first time, and quiet means quiet.
- **Covers:** F10, F11, F13, F16.
- **Files:** `MouthFull.swift`, `Sound.swift`, `Mouth.swift`, `Gibberish.swift`, `CoreLoop.swift`.
- **Change, mic:** the panel stays after Allow, following decision 2. A call stops the recording cleanly and says so.
- **Change, silent mode:** crunches and pokes follow the silent switch. Reviews you tap to hear still play. The app stays in review mode while a review or Play all is running, so a poke can't mute it.
- **Change, voices:** words in any alphabet get a voice. Emoji get a short sound and a mouth movement.
- **Database:** none.
- **Undo:** revert.
- **Done when:** the mouth-full test now expects the panel to stay, new tests cover emoji and Arabic, and iPhone steps 5, 6 and 7 pass.
- **Size:** a day. **Depends on:** 6.

### 8. Report, hide and delete, on the server

- **Goal:** anything a friend makes can be reported or hidden, and you hear about it.
- **Covers:** G3, G5, and the lost report in F42.
- **Files:** `index.ts`, `apns.ts`, a new migration `reports.sql`, `check-kitchen.mjs`, `kitchen-admin.mjs`, `friend-test/README.md`.
- **Change, reports:** you can report a dish, review, comeback or person. The report keeps a copy of the words and stays if the dish or reporter goes. Today's report button uses it too. Your iPhone gets a notification that says only "New report", for every group. The script lists reports, so you're covered if a notification is missed.
- **Change, hiding:** hide one thing or a whole person. It disappears from your feed, widget and notifications, and from the threads on your past dishes. Nobody is told.
- **Change, reviews:** a new ask removes your own review, its recording and its comebacks.
- **My addition:** a short list of blocked words for names, dishes, typed reviews and comebacks. [Apple's rule 1.2](https://developer.apple.com/app-store/review/guidelines/) asks for a filter as well as reporting, blocking and a contact.
- **Database:** tables `reports` and `hidden`, a function to remove a review, and new versions of the feed, past dishes and notification functions that skip hidden things.
- **Undo:** put the previous function back, and run the old feed functions again from the last migration.
- **Done when:** checks cover each kind of report, a deleted reported dish, another group being refused, hiding in every place, and a removed review leaving no files. iPhone step 12 passes.
- **Size:** a day. **Depends on:** 2, and your push key for the alert. **For Adil:** moderation.

### 9. Report, hide and delete, in the app

- **Goal:** put number 8 where people need it.
- **Covers:** G3, G5.
- **Files:** `PostCard.swift`, `Threads.swift`, `Reviewing.swift`, `Watching.swift`, `SettingsScreen.swift`, `Kitchen.swift`.
- **Change:** a menu on each dish, review and comeback offers Report and Hide, for the thing or the person who made it. Yours offers Delete, and warns that comebacks go too. The You tab lists hidden people so you can bring them back.
- **Database:** none.
- **Undo:** revert.
- **Done when:** simulator tests report and hide each kind, bring a person back, and delete a voice review.
- **Size:** a day. **Depends on:** 6 and 8. **For Adil:** moderation, settings.

### 10. Joining is clear, and people can reach you

- **Goal:** consent people can read, and a contact Apple can see.
- **Covers:** F48, F51, F55, the privacy page.
- **Files:** `JoinScreens.swift`, `SettingsScreen.swift`, a new `friend-test/app/privacy.html`.
- **Change:** one tick for being 18 or older, and one for the test's rules. The screen scrolls, and the button stays in reach. Both screens show your contact and link to the privacy page. That page says what's stored, who sees it, that reports are kept, and that everything goes by April 1, 2027.
- **Database:** none.
- **Undo:** revert.
- **Done when:** a simulator test joins on the smallest iPhone with the largest text, and can't continue with one tick. The privacy page goes live with number 15.
- **Size:** half a day. **Depends on:** 9, and the contact address you choose. **For Adil:** settings.

### 11. Clean plates wait for a real crowd

- **Goal:** the cook sees the food and who's eating it.
- **Covers:** F19.
- **Files:** `Models.swift`, `PostCard.swift`, a new migration `clean_plate.sql`, `check-kitchen.mjs`, `DECISIONS.md`.
- **Change:** follow decision 1. The server counts clean plates by its own rule, so it changes too.
- **Database:** a new version of `add_sized_bite`.
- **Undo:** revert, and run the old `add_sized_bite` again.
- **Done when:** checks cover groups of 2, 4 and 8. Simulator tests see the food and head stay in a pair, and a tap bring the food back in a big group.
- **Size:** half a day. **Depends on:** 9.

### 12. The app opens on food and downloads less

- **Goal:** no blank screen while the feed loads, and a month of testing fits the free plan.
- **Covers:** F43, the app half of the download limit.
- **Files:** `RootView.swift`, `Watching.swift`, `Pantry.swift`, `SettingsScreen.swift`, `CameraScreen.swift`, `Joining.swift`, `WidgetKitchen.swift`.
- **Change:** save the last feed on the phone beside the saved photos. Show it at once, then swap in the new one. Without a saved feed, show a small loading head. Deleting everything clears it.
- **Change, downloads:** the app and widget send the version of the feed they already have. Dish and face pictures upload as HEIC, or as a smaller PNG if a cut-out loses its clear background. The code that spots a cut-out by `.png` learns the new ending. The old web app can't show HEIC in every browser, so friends in a group should all use the iPhone app.
- **Database:** none.
- **Undo:** revert.
- **Done when:** a simulator test opens with a slow server and sees the last dish. Another deletes everything and finds nothing saved. A real dish from your iPhone is under 0.15 MB and still looks sharp.
- **Size:** a day. **Depends on:** 4 and 5 live. **For Adil:** widgets.

### 13. The app asks at better moments

- **Goal:** a new friend sees the food before any sheet.
- **Covers:** F38, F44.
- **Files:** `PushSheet.swift`, `AddWidgetSheet.swift`, `Chomping.swift`, `Watching.swift`, `DECISIONS.md`.
- **Change:** follow decisions 4 and 5. Two sheets never open in a row.
- **Database:** none.
- **Undo:** revert.
- **Done when:** simulator tests cover someone who only chomps, someone who posts first, and someone who hears no head on their first visit.
- **Size:** half a day. **Depends on:** 3 and 6. **For Adil:** notifications, widgets.

### 14. The silent note after 30 minutes

- **Goal:** the cook hears once who chomped.
- **Covers:** the 30-minute note in `DECISIONS.md`.
- **Files:** `index.ts`, `apns.ts`, a new migration `chomp_note.sql`, `check-kitchen.mjs`.
- **Change:** every 5 minutes the server looks for dishes at least 30 minutes old that haven't been checked. If anyone has chomped, it sends one note without sound. Either way it marks the dish, so each dish gets one look. Dishes from before it goes live are skipped.
- **Database:** `dishes.noted_at`, and a timer using [Supabase's scheduler](https://supabase.com/docs/guides/functions/schedule-functions). The timer proves itself with its own secret.
- **Undo:** turn the timer off.
- **Done when:** checks cover one note per dish, none without chomps, and a refusal without the secret. iPhone step 13 passes.
- **Size:** a day. **Depends on:** 8 and the push key. **For Adil:** notifications.

### 15. Everything goes to main, and the test build goes up

- **Goal:** one build for friends, with `main` as the real copy again.
- **Covers:** the upload and web app items.
- **Files:** the branch merge, the build number, `kitchen-admin.mjs`, `friend-test/README.md`.
- **Change:** merge once. This republishes the old web app with past dishes and the new privacy page. The server side of past dishes is already live. The merge also covers open pull request 5, whose commits are in this branch.
- **For Apple's reviewer:** the script makes a "Review Kitchen" group with drawn chefs, dishes and reviews, marked as practice. The feed drops dishes after a few days, so run it again every day or two until Apple answers.
- **Database:** none.
- **Undo:** revert the merge, which publishes the old page again. Stop the build in App Store Connect.
- **Done when:** the web app still opens and posts, the privacy page loads, all simulator tests and server checks pass on `main`, and the iPhone checklist passes on this exact build.
- **Size:** half a day. **Depends on:** 1 to 14, apart from anything cut.

### If it won't fit

If number 9 isn't merged by January 8, cut in this order:

1. Number 14, the 30-minute note.
2. Number 13, the better moments.
3. F16 in number 7, voices for emoji and other alphabets, if it isn't done.
4. The opening screen in number 12. The smaller downloads in number 12 stay.

F1, F2, F3 and G3 are never cut. The smaller downloads aren't either, because without them the free plan could cut everyone off mid-test. I'd keep number 10 too, because Apple's rules ask for a contact people can find.

## 5. Things only I can do

| When | What |
|---|---|
| Now | Say yes to the rest of this plan. Number 1 already has your yes. |
| By Dec 28 | Have the Mac on, with room for builds. It had about 4 GB free on December 23. |
| Dec 28 | Be at the Mac to approve the database change for number 1. |
| By Dec 31 | Put the first build on your iPhone from Xcode. Post one real dish, so the script can measure it. |
| By Jan 4 | Make the Apple push key. Save it in Supabase as `APNS_KEY`, `APNS_KEY_ID` and `APPLE_TEAM_ID`. Numbers 8 and 14 need it. |
| By Jan 4 | Check that the Supabase project has the new kind of secret key. Never paste it into a chat or the repo. |
| By Jan 6 | Choose a contact email you're happy to make public. Read the privacy page before it goes live. |
| Jan 4 to 12 | Be at the Mac for the database changes for numbers 8, 11 and 14. |
| By Jan 11 | In App Store Connect, fill in the beta description, feedback email, your contact details, the group code for Apple, and notes on how to try it. I couldn't confirm whether Apple requires a privacy link for a beta, so add it if there's a field. |
| Jan 13 | Run the iPhone checklist, upload, make an external group, and send it to Beta App Review. A build uploaded before January 2 would stop working before April 1. |
| When approved, about Jan 18 | Invite friends. This date is my guess, because Apple sets how long review takes. |
| Until Feb 1, and in March | Open the app every day or two so the free project doesn't pause. |
| Feb 1 | The test starts. Look at reports every day, and at Supabase's usage page every week. |
| Apr 1 | Run the wipe, then check that the tables and file storage are empty. |

## 6. Real iPhone checklist

Use the exact build friends will get. Steps marked **2 phones** need a second iPhone in the same group.

1. Join with a code. Your two face pictures come out as clean head cut-outs.
2. On a new chef, turn on airplane mode right after "That's my chef", then turn it off and try again. The group shows you once.
3. Photograph food from close up and from arm's length. Both are sharp, and the cut-out is usable.
4. Post on slow data and tap other buttons while it sends. They answer you, and one dish appears.
5. As a new user, chomp, hold to talk, and tap Allow. The panel is still there, and holding records you.
6. Turn on silent mode. Crunches and pokes are quiet, and a review you tap still plays. Poke a head during Play all, and the review keeps going.
7. **2 phones.** Call the first phone while it records, once with the banner and once full screen. The app says it stopped, and the next recording works.
8. **2 phones.** Allow notifications on both, then post, review and comeback. The other phone gets each one, and tapping opens the right dish.
9. **2 phones.** Type half a review, then tap a notification. Your words are still there.
10. **2 phones.** Add the widget on one and post from the other. The dish appears, and Chomp works from the home screen.
11. **2 phones.** Chomp each other's dishes, then swat. The plates follow decision 1.
12. **2 phones.** Report a dish, a review and a person. Your phone says "New report" each time. Hide the person, and they're gone from the feed and widget.
13. **2 phones.** Chomp a new dish and wait 35 minutes. The cook gets one silent note. Skip this if number 14 was cut.
14. Force quit and open again on slow data. Your last feed shows straight away. Skip this if the opening screen was cut.
15. Delete everything on a test chef. You land on the code screen, and the script finds none of their files.

## 7. Later

### Before the outside group, January 19 to 31

- **F6:** close a group to new people, tell members when someone joins, and use the script's remove command.
- **F29, F31:** load pictures as you scroll, and refuse pictures with huge dimensions.
- **F32, F33:** only accept notification addresses from Apple and known browsers, check the key before reading files, and limit uploads.
- **F17:** warn before redoing a review that has comebacks.
- **F20:** a clean plate stays clean when someone new joins.
- **F21, F22:** count a quick second chomp, and ignore a refresh older than your last chomp.
- **F39, F40:** show this iPhone's real notification setting, and say when a tapped dish is gone.
- **F42:** keep a private copy of a reported photo until you've dealt with it.
- **F45:** let your own head talk while you're alone, and fix the line about friends' feeds.
- **F27:** pick the close-up lens if step 3 shows blur.
- **F49:** let VoiceOver start and stop a recording with a double tap.

### Before the App Store

- **Age:** get a legal check on 18 and over, and answer Apple's age questions.
- **Privacy:** fill in Apple's privacy answers, and rewrite the April 1 promise for a lasting app.
- **Accounts:** give people a way back in that isn't a chef key they must save.
- **Moderation:** decide who answers reports, and how fast, when groups aren't your friends.
- **Old web app:** turn it off and remove its notification code.
- **Store page:** make the screenshots, description and support page.
- **Next features:** clips, the plate video, the clip question and the Sunday Roast each get their own plan.
