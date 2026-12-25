# Plan: friends instead of group codes

Written December 25, 2026. Kori picked who counts for a clean plate the same day. **Building it isn't approved yet.** Play the mockup in `prototype/friends-first.html`; its rules are in `prototype/friends-first/SPEC.md`. I read the server code live since December 25 (`claude/project-thread-a76v8k`, a6370be) and the app code on `table-feed`. I didn't run either one.

## 1. How big this is

It's the biggest server change so far. Today a person exists only inside one group. The group code decides who sees a dish, who gets notes and who has to eat. 23 of the server's 61 database functions depend on that.

The live server has one group, and it's a practice group: 3 people and 2 dishes. Moving them is easy now. It gets harder once the friend test has started, because the rules would change halfway through.

## 2. Who counts for a clean plate

Kori picked **your groups, by itself**.

- A dish goes to all your friends.
- At posting, the server saves one table for each group you're in: the members who are your friends, were active in the last 7 days and haven't hidden you. That's today's rule, once per group.
- A table is clean when everybody at it has eaten, with at least 3 besides the cook. Each has its own time and its own gold plate.
- A friend outside your groups can eat, and never holds up a plate.
- Devour becomes one a day per person. Today it's one per group.
- "Food's up" goes only to people in your groups. If you have no group yet, it goes to all your friends. The limit of 2 a day from each friend stays.

Weak spot: somebody in three groups with you is at three tables. Their one bite counts at all three, so it's still one tap.

## 3. The server

| New | What it holds |
| --- | --- |
| `people` | One row per person: name, username, two faces, hat, key, time zone. Replaces a member of one group. |
| `friendships` | Two people, who asked, and when the other said yes. |
| `friend_codes` | QR codes that die after 10 minutes, and personal links that can be reset. |
| `group_people` | Who is in a group, who invited them, and whether they've said yes. |
| `tables` | One row per dish and group: who has to eat, when it was clean. Moves off `dishes`. |
| `blocks` | Hides two people from each other in search, requests, feeds and groups. |

Also:
- Every check for "same group" becomes "are they friends". That covers the feed, past dishes, chomps, reviews, comebacks, reports and notes. It's the risky part, because a mistake shows somebody's face or food to a stranger.
- Search shows a name, a username and how many friends you share, never a face. It needs a limit on searches and requests, and a switch to stay out of it.
- The feed is sent in pages, since it can hold a lot more than one group.
- Two new notes: somebody wants to be friends, and somebody invited you to a group.
- It fits the free Supabase plan at friend test size.

## 4. The 3 people already in

Their group stays, with its name, dishes and times. They become friends with each other and stay in the group. Nobody new sees anything, because they already see each other. Next time they open the app, they pick a username. The chef key keeps working.

With only 3 people, that group can't get a clean plate, before or after this change. It needs a 4th.

The web test app joins by code. It would stop working for new people, so I'd retire it.

## 5. The app

- **New:** pick a username, friends, search, QR code and scanner, new group, group page, group invite, empty feed.
- **Changed:** sign-up loses the code screen. The feed and the dish count line know more than one group. Clean plate, golden plate, Sunday, stats, notifications, the widget and settings each need a pass.
- **Unchanged:** posting, cut-outs, talking heads, reviews, chomping and the look.

A link that opens straight into "Add Kori" needs a website that Apple can match to the app. For the friend test, search and QR are enough, and the TestFlight message can say "add me, I'm @kori".

## 6. Order

1. Server on a test copy, with a test for every way a stranger could see something.
2. App screens on their own branch, shown in the simulator.
3. Move the 3 people, with Kori's yes for that exact update.
4. A real race with 4 iPhones.

## 7. Before February 1

There are 38 days, and the clean plate race is still waiting for Kori's look and the Apple push key. It can fit if Kori decides this week. If 4 real iPhones can't add each other and finish a race by January 18, start the test with codes and switch afterwards.

Leave out of the first version: links that open the app, contacts, and "You might know".

## 8. Needs Kori

- A yes before any of this is built, and another before the live server changes.
