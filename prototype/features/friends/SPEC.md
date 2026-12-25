# Friends

**Status:** draft · **Owner:** Adil · **Files:** `friends-sheet.html`, `group-sheet.html`, `add-friends-sheet.html`, `find-sheet.html`, `code.html`, `friends.js`

## Friends sheet

Opens from the friends pill on the feed or Invite friends.

- "Friends", "N friends · N new", **+ Add**, close.
- **Your groups**, at the top, with **+ New group**. A card each: name, heads, "🔥 3", and the week ("jennah's in · one more keeps it · 4 days left", or "kept this week ✓"). Tap one to open it.
- **Wants to join a group:** people who used the link, with **Let in** and ✕. Anyone in the group can okay them. ✕ is silent for them.
- Search by name or restaurant.
- **Wants to be friends**, above everyone else: head, name, restaurant and friends in common, **Accept** and ✕. Accept → "noor's in · their dishes land in your feed". ✕ is silent for them.
- One row per friend: head (tap to poke), name with a coral dot if they posted something you haven't seen, "restaurant · new · 12 min" (or "no dishes today"), the groups you share, **Open** → their restaurant.
- Sorted: new dishes first.
- Invited people who haven't joined (tre) with **Nudge**.
- No friends yet: "No friends here yet. Tap + Add to text your group link."

## Groups

- You can be in several, and two people is enough: a partner, roommates, friends back home. Each has a name, its own link and its own streak.
- **The group sheet:** rename it by typing, everyone's head (faded until they're in this week), the week line, **+ mahdy** chips to add friends, **The Sunday Roast** (last week's awards), **Where to eat, ranked**, **Text the group link**, **New link** (the old one stops working) and **Leave group**. You stay friends when you leave.
- The link is menyou.app/g/ and 12 random letters and numbers. Using it only puts you in line: someone in the group has to let you in. Then you're friends with everyone in it.
- A new person starts with an empty "my group". The first friend they add goes in it by themselves, so the streak can start with two.
- **Struggle meal night:** the days the group eats together (`meal-night/SPEC.md`).

## Streaks

- A week runs Monday to Sunday and ends at 4 am, like the day. A post, a review or a comeback puts you in, in every group you're in. Chomps don't.
- **Any two people keep it.** The number goes up when the second one is in, and adding more friends never makes it harder. The rules are in `shared/group.js`.
- One freeze per group is used by itself on a missed week. A new one arrives on the 1st.
- The feed pill and your You tab show your longest streak. A friend's restaurant shows the longest one you share, and a dish shows a group that still needs someone.

## Add friends sheet

- **At the same table?** opens the scanner. **Show my code** and **Search username** below.
- **Text a group link:** each group with its link and **Text it**.
- From your contacts: initials circle, name, **Add** → "Requested". Tap again to take it back.

## Code

- **My code:** a QR code with your head in the middle, your restaurant and username. New every time and dead after 10 minutes, so a screenshot can't be passed around.
- **Scan:** the camera with a frame, "point at your friend's code". Their head pops up, "it's me!", and **Add tre** makes you friends on both phones at once. No request, because they showed you the code.
- Also on the "Bring your friends" step of sign-up.

## Search username

- Only a whole, exact username finds someone. No suggestions and no lists, because MenYou has no strangers.
- Shows head, restaurant and friends in common. **Add** sends a request, **Accept** if they already asked you, **Open** if you're friends. Blocked people are never found.

## Stand-ins

- lena waits at the croffle crew link.
- The scanner always finds tre after about 2.6 seconds. The code image is a fixed QR for menyou.app/kori.
- People without a photo use the drawn face.

## Open questions


## On iPhone: friends, no codes

Only when the server has friends (`feed` answers with `friends`). On today's server none of this shows, and groups work by code as before.

- **The way in:** the pill with heads on the feed, top right. A red number counts requests plus invites. No friends yet: "Add friends".
- **Friends:** search, **Scan a code**, **My code**, "Wants to be friends" (No / Say yes / ⋯), invites, "Waiting for a yes" (tap **Asked** to take it back), your groups, your friends, blocked people, **Let people find me**.
- **Search** starts at 3 letters. It shows a drawn chef, never a face, and how many friends you share.
- **⋯** removes, blocks or reports. Nobody is told.
- **My code:** a QR code that renews itself before its 10 minutes are up. **Send my code instead** shares your username and a short code, shown in two halves like ABCD-EFGH. **Make the one I sent stop working** swaps it.
- **Scan a code:** a scan makes you friends at once. Got a code in a message? Type it or paste it there. Dashes, spaces and small letters are fine, and it only asks.
- **New group:** name it, tap up to 7 friends, and they sit down at the table. The hint counts how many more a race needs (4 people).
- **Group:** who's in, who hasn't said yes (faded), this week's fastest plate, invite a friend, leave. Leaving keeps your friends.
- If search is told to slow down, the sentence takes the place of "Looking…".
- Left out for now: "You might know", contacts, and links that open the app.
