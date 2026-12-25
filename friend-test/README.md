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
  kitchen-admin.mjs    measures space, cleans up files, removes a person, wipes everything
  try-with-friends.mjs plays several friends in a real browser
```

## Set it up once

1. Done: the free Supabase project is `menyou-friend-test`, in Ohio, with the migration applied and the `api` function deployed with JWT checking off. The function makes its own notification keys the first time someone opens the feed.
2. Done: its address is `LIVE` in `app/config.js`. On localhost the app uses a backend on its own address instead.
3. In the GitHub repo, set Settings → Pages → Source to GitHub Actions. A push to `main` that changes `app/` publishes it at https://korirussell.github.io/menyoudesign/. Only the app is published, not the prototype.

4. Done 2026-12-24: every migration and the `api` function are live, and the 30-minute note is on. The last three migrations went in together as `test_safety`. `20261224180000_set_table.sql`, the cook's story and the things on the table, went live later that day. So did `20261224230000_drinks.sql`, which lets a post be a drink. Not live yet: `20261225060000_fastest_plate.sql`, the race to the fastest clean plate. Apply it before deploying the function that uses it. Not done: iPhone notifications. Make an Apple push key and save it in Supabase under Edge Functions → Secrets as `APNS_KEY` (the whole .p8 file), `APNS_KEY_ID` and `APPLE_TEAM_ID`. Without them, iPhones get no notifications and everything else works.

## Run the test

A free project pauses after a week without use, so open the Supabase dashboard before the test starts and check it's active.

In the Supabase SQL editor:

```sql
select add_group('Maple Street', 'cooking');
select add_group('Oak House', 'anything');
select add_group('Our friends', 'anything', practice => true);
```

For the 10 people who start on their own, make one group each, with `practice => true` so they stay out of the group results: `select add_group('Solo 1', 'anything', practice => true);`.

Each one returns a group code. The invite is `https://korirussell.github.io/menyoudesign/?g=<code>`. The time zone is Chicago unless you add `time_zone => 'America/New_York'`.

A cooking group stays home cooking only for all 4 weeks. The start date is in `settings`:

```sql
update settings set starts_on = '2027-02-01';
```

| Question | Look at |
|---|---|
| Is a group still going in week four? | `select * from week_four` |
| Do talking heads stay fun? | `select * from by_week` |
| Do dishes get an answer? | `select * from dishes_answered` |
| Do cooking groups or anything groups do better? | `select * from cooking_or_anything` |
| Does anyone look back at their food? | `select * from looked_back` |
| Did the people on their own bring in 2 friends within 3 days? | `select * from brought_friends where group_name like 'Solo %'` |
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
| See who is in a group, with their ids | `chefs <group code>` |
| Read what people reported, with links to the pictures and voices | `reports` |
| Delete a reported dish, group photo, review or comeback | `takedown <report id>` |
| Cross off a report without deleting anything | `handled <report id>` |
| Choose whose phone hears about new reports | `alerts <id>` |
| Remove one person and all their files | `remove <id>` |
| Delete everyone and everything, on April 1 | `wipe` |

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
```

`try-with-friends.mjs` needs `APP` (the app's address, with the backend on the same address), and `PHOTO` (any food photo).
