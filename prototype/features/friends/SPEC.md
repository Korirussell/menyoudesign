# Friends

**Status:** draft · **Owner:** Adil · **Files:** `friends-sheet.html`, `add-friends-sheet.html`, `friends.js`

## Friends sheet

Opens from the friends pill on the feed or Invite friends.

- "Friends", "N friends · N new · N your turn", **+ Add**, close.
- Search by name or restaurant.
- One row per friend: head with level, name with a coral dot if they posted something you haven't seen, "restaurant · new · 12 min" (or "no dishes today"), streak text ("🔥 12 · your turn" in bold, "their turn", "both ✓", "Start a streak"), **Open** → their restaurant.
- Sorted: new dishes first, then your-turn streaks.
- Invited people who haven't joined (tre) with **Nudge**.
- Footer: "Review streak = days in a row you've both reviewed each other".

- No friends yet: "No friends here yet. Tap + Add to send your link."

## Add friends sheet

- Your invite link with **Copy**.
- From your contacts: initials circle, name, **Add** → "Requested" (toast "Request sent to Sam").
- **Scan my chef** and **Search username** (not designed yet).

## Open questions

- Accepting friend requests, and where requests show up.
- Scan my chef and username search screens.
- Invited list comes from data (`people.json → invited`) but the row is still fixed in the HTML.
