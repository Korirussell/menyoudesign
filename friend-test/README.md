# Friend test

A small shared web app, built to try the core loop with friends before the Swift app was ready. Friends now get the Swift app through TestFlight, and its first build uses this backend. Keep every ask in `functions/api` working the way it does.

It has sign-up with a live face, one-tap posting, today plus 3 days of leftovers, a searchable list of your own past dishes, chomp, voice and typed reviews with talking heads, and two notifications. It leaves out cut-outs, stickers, streaks, the menu book, restaurants, video sharing and the widget.

## What's where

```
app/                   the web app, no build step
  config.js            the address of the backend
  kitchen/             pieces copied from the prototype, frozen so the test doesn't change halfway
  features/, shared/   the screens and their logic
supabase/
  migrations/          tables, rules and the result views
  functions/api/       the only door to the data
tools/
  check-kitchen.mjs    checks the backend's rules
  check-friends.mjs    checks friends, groups, races and what a stranger can see
  checking.mjs         what both checks share
  record-answers.mjs   records what the server says to every ask the iPhone app makes
  kitchen-admin.mjs    measures space, cleans up files, removes a person, wipes everything
  try-with-friends.mjs plays several friends in a real browser
```

## Set it up once

1. Done: the free Supabase project is `menyou-friend-test`, in Ohio, with the migration applied and the `api` function deployed with JWT checking off. The function makes its own notification keys the first time someone opens the feed.
2. Done: its address is `LIVE` in `app/config.js`. On localhost the app uses a backend on its own address instead.
3. In the GitHub repo, set Settings → Pages → Source to GitHub Actions. A push to `main` that changes `app/` publishes it at https://korirussell.github.io/menyoudesign/. Only the app is published, not the prototype.

4. Done 2026-12-24: every migration and the `api` function are live, and the 30-minute note is on. The last three migrations went in together as `test_safety`. `20261224180000_set_table.sql`, the cook's story and the things on the table, went live later that day. So did `20261224230000_drinks.sql`, which lets a post be a drink. The race to the fastest clean plate, `20261225060000_fastest_plate.sql`, went live on 2026-12-25. **Not live yet:** `20261226000000_friends.sql` and `20261226010000_races.sql`, friends instead of group codes. They need Kori's yes for that exact change. Apply both together, then deploy the function right away, because the old function can't read the new tables. Not done: iPhone notifications. Make an Apple push key and save it in Supabase under Edge Functions → Secrets as `APNS_KEY` (the whole .p8 file), `APNS_KEY_ID` and `APPLE_TEAM_ID`. Without them, iPhones get no notifications and everything else works.

## Run the test

A free project pauses after a week without use, so open the Supabase dashboard before the test starts and check it's active.

In the Supabase SQL editor:

```sql
select add_group('Maple Street', 'anything');
select add_group('Oak House', 'anything');
select add_group('Our friends', 'anything', practice => true);
```

For the 10 people who start on their own, make one group each, with `practice => true` so they stay out of the group results: `select add_group('Solo 1', 'anything', practice => true);`.

Each one returns a group code. The invite is `https://korirussell.github.io/menyoudesign/?g=<code>`. The time zone is Chicago unless you add `time_zone => 'America/New_York'`.

Every group in the test is an `'anything'` group. The start date is in `settings`:

```sql
update settings set starts_on = '2027-02-01';
```

| Question | Look at |
|---|---|
| Is a group still going in week four? | `select * from week_four` |
| Do talking heads stay fun? | `select * from by_week` |
| Do dishes get an answer? | `select * from dishes_answered` |
| Does anyone look back at their food? | `select * from looked_back` |
| Did people who joined make 2 friends within 3 days? | `select * from brought_friends` |
| What did people report? | `select * from reports where handled_at is null` |

Someone lost the app: `select name, chef_key from members`. They enter the key under "Already joined?".

Someone wants out: they use Leave and delete everything in settings. It removes their photos and recordings too. If they can't, use `kitchen-admin.mjs` below. Deleting the row in SQL leaves the files behind.

The web app promises everyone that everything is deleted by April 1, 2027. If the Swift app keeps going after that, settle what happens to this data first.

## Look after the files

`tools/kitchen-admin.mjs` works on the live project, so anything that deletes only says what it would do until you add `--yes`. It needs the secret key from Supabase under Settings → API Keys. This keeps the key out of your command history:

```
export SUPABASE_URL=https://shztjiprabaprzioqhrt.supabase.co
read -s SUPABASE_SECRET_KEY && export SUPABASE_SECRET_KEY
node tools/kitchen-admin.mjs sizes
```

| Do this | With |
|---|---|
| See how much space the files use | `sizes` |
| Delete files older than a day that nothing points to | `loose` |
| See who is in a group, or everyone, with their ids | `chefs [group code]` |
| Read what people reported, with links to the pictures and voices | `reports` |
| Delete a reported dish, group photo, review or comeback | `takedown <report id>` |
| Cross off a report without deleting anything | `handled <report id>` |
| Delete one person's sounds | `silence <id>` |
| Choose whose phone hears about new reports | `alerts <id>` |
| Remove one person and all their files | `remove <id>` |
| Delete everyone and everything, on April 1 | `wipe` |

## Friends and groups

Not live yet. A row in `members` is a person now, not somebody's place in one group. `seats` says who is in which group, `friendships` says who has said yes to whom, and `races` holds one clean plate race per dish and group. Every old ask still works, and joining by code still works for groups made with `add_group`. Groups made in the app can't be joined by code.

| Ask | Send | Get back |
|---|---|---|
| `signUp` | `name`, `hat`, `username`, `timeZone`, `agreed`, `joinId`, files `closed` and `open` | `key` |
| `nameFree` | `username`, and `joinId` if you have one. No key needed | nothing if it's free, or the reason it isn't |
| `sounds` | any of the files `ba`, `ki`, `mo`, `wee`, `nom`, `yah`, `boo` and `pip`, audio of up to 100 KB each. The first time needs `ba`, `ki` and `mo` together. After that, send only what changed. `drop: ["wee"]` deletes extras, and `none: true` deletes them all | |
| `squeak` | `squeak`, a whole number from 0 to 100 | |
| `eat` | `about` (`review`, `comeback` or `story`), `dish`, `who` wrote the review or the `comeback` id, and `on`: `true` to eat it, `false` to undo it | `eaten`, `iAte` |
| `username` | `username`: 3 to 20 letters, numbers or `_` | |
| `findable` | `on` | |
| `friends` | | `friends`, `asks` (waiting for your yes), `asked` (waiting for theirs), `invites`, `blocked`, `username`, `findable` |
| `find` | `words`, at least 3 letters | `people`, up to 10, never with a face |
| `befriend` | `who`. Also says yes to somebody who asked you | `standing`: `asked` or `friends` |
| `letGo` | `who`. Removes a friend, says no, or takes back your own request | |
| `block`, `unblock` | `who` | |
| `scanCode` | | `code`, `endsAt`, 10 minutes later |
| `link` | `fresh: true` for a new one | `code` |
| `whoseCode` | `code`, no key needed | `name`, `username`, `hat`, `kind` |
| `useCode` | `code` | `standing`: a scan makes you friends, a link only asks |
| `makeGroup` | `name`, `who` (friends' ids), `makeId` | `id` |
| `invite` | `group`, `who` | |
| `answerInvite` | `group`, `yes` | |
| `leaveGroup` | `group` | |

`feed` also gives `username`, `friends`, `asksWaiting`, `more` and `groups`, each with `members`, `waiting` and `gold`. Send `before` (the `at` of the last dish) for the next 30. Each page has its own `version` to send back as `have`, and an older page's version changes only when its own dishes do. Each dish has `races`, one for each group you share with the cook, and `othersAte`, how many people you don't know ate it. Each person in `members` has `squeak`, 45 until they change it, and `sounds`, the ones they recorded as paths in `links`, or null for the house voice. Each review, comeback and story has `eaten`, how many people ate it, and `iAte`. People you hid or blocked don't count, and nobody is told. Changing a review or a comeback starts its count again. `bite` answers with `won`, the groups whose plate that bite finished. `week` takes a `group`.

A link code is 8 letters and numbers, so it can be typed, with or without a dash. A scan code is 20, because it makes friends right away. Neither uses 0, 1, I, L or O.

Notifications about friends carry `about` (`ask`, `yes` or `invite`), `who` sent it, and `group` for an invite. The ones about food still carry `dish`.

`answers/` holds recorded answers for the iPhone app to play back, with made-up people. On a local copy, `node tools/record-answers.mjs` records them again. It empties that copy when it's done.

New reasons for a no: `bad_username`, `username_taken`, `unknown_person`, `not_friends`, `unknown_code`, `own_code`, `empty_group`, `too_many_groups`, `slow_down`, `busy_kitchen`, `own_line`, `first_three`, `bad_sound`, `bad_squeak`.

Sign-up is open to anybody who finds the address, so the server takes at most 60 new people an hour. Change it with `update settings set most_joins_an_hour = 60`. Checking a username or a friend code works 120 times an hour from one internet address (`most_knocks_an_hour`). The address is only saved scrambled. One person can post 30 dishes and send 30 friend requests a day.

## The 30-minute note

Every 5 minutes the database looks for dishes that are 30 minutes old and have a chomp, then asks the function to send the cook one silent note. It only rings when `door` is set, so a local copy never rings the live project. In the Supabase SQL editor:

```
update settings set door = 'https://shztjiprabaprzioqhrt.supabase.co/functions/v1/api';
update settings set door = null;
```

The first line turns it on, and the second turns it off.

The same timer sends the "food's up" notes for dishes posted from 1 to 9 AM, at 9 AM in the group's time zone. With `door` empty, those notes never go out.

## Run it on a computer

With Docker and the Supabase CLI, from this folder:

```
supabase start
node tools/check-kitchen.mjs
node tools/check-friends.mjs
```

`try-with-friends.mjs` needs `APP` (the app's address, with the backend on the same address), and `PHOTO` (any food photo).
