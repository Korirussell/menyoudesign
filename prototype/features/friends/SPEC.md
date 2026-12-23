# Friends

**Status:** draft · **Owner:** Adil · **Files:** `friends-sheet.html`, `add-friends-sheet.html`, `find-sheet.html`, `code.html`, `friends.js`

## Friends sheet

Opens from the friends pill on the feed or Invite friends.

- "Friends", "N friends · N new", **+ Add**, close.
- **Your group**, at the top: everyone's head, faded until they're in this week, "🔥 6 weeks", "2 of 4 in this week · 1 more keeps it · 4 days left", **Text the group link** and **New link** (the old one stops working).
- **Wants to join your group:** people who used the link, with **Let in** and ✕. Anyone in the group can okay them. ✕ is silent for them.
- Search by name or restaurant.
- **Wants to be friends**, above everyone else: head, name, restaurant and friends in common, **Accept** and ✕. Accept → "noor's in · their dishes land in your feed". ✕ is silent for them.
- One row per friend: head (tap to poke), name with a coral dot if they posted something you haven't seen, "restaurant · new · 12 min" (or "no dishes today"), "in this week ✓" or "not in this week yet", **+ Group** if they're a friend outside the group, **Open** → their restaurant.
- Sorted: new dishes first.
- Invited people who haven't joined (tre) with **Nudge**.
- Streak freeze card: "1 streak freeze ready · Used by itself if the group misses a week. A new one arrives on the 1st."
- No friends yet: "No friends here yet. Tap + Add to text your group link."

## The group and its streak

- Everyone has one group. It starts with your link, and everyone in it is friends with everyone else. Friends you add with a code or a username are friends only, until someone taps **+ Group**.
- The link is menyou.app/g/ and 12 random letters and numbers. Using it only puts you in line: someone in the group has to let you in.
- After letting someone in, or accepting a friend, the app asks once about clips (`share/SPEC.md`).
- **One streak for the group.** A week runs Monday to Sunday and ends at 4 am, like the day. A post, a review or a comeback puts you in. Bites don't.
- The week is kept once more than half of the group is in (2 of 2, 2 of 3, 3 of 4, 3 of 5), so one busy friend can't end it. The number goes up at that moment. The rules are in `shared/group.js`.
- It shows on the friends pill, the friends sheet, a friend's restaurant, and under a dish until you're in.

## Add friends sheet

- **At the same table?** opens the scanner. **Show my code** and **Search username** below.
- Your group link with **Copy** and **Text it to the group chat**.
- From your contacts: initials circle, name, **Add** → "Requested". Tap again to take it back.

## Code

- **My code:** a QR code with your head in the middle, your restaurant and username. New every time and dead after 10 minutes, so a screenshot can't be passed around.
- **Scan:** the camera with a frame, "point at your friend's code". Their head pops up, "it's me!", and **Add tre** makes you friends on both phones at once. No request, because they showed you the code.
- Also on the "Bring your friends" step of sign-up.

## Search username

- Only a whole, exact username finds someone. No suggestions and no lists, because MenYou has no strangers.
- Shows head, restaurant and friends in common. **Add** sends a request, **Accept** if they already asked you, **Open** if you're friends. Blocked people are never found.

## Stand-ins

- lena waits at the group link.
- The scanner always finds tre after about 2.6 seconds. The code image is a fixed QR for menyou.app/kori.
- People without a photo use the drawn face.

## Open questions

