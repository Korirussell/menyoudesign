# Data model

The mock data in `prototype/data/` is the first draft of the real data model. When the prototype is finished, these files become the Supabase tables and the Swift model types. Keep field names readable and the way the real app should name them.

| File | Becomes | Notes |
|---|---|---|
| `people.json` | `profiles`, `friendships`, `invites` | `face` names the head cut-out. `level` and `hat` are stored for friends; your own come from XP and the closet. `menuBook` is a stand-in for past dishes. `restaurant` stores the two picked words (`first`, `second`); the full name is built as "Name's first second". |
| `posts.json` | `dishes`, `dish_labels`, `reviews` | `image` is `photo:<key>` (a real photo cut-out) or `dish:<key>` (a drawn stand-in). `plating` is 1–3. A label stores its `slot` (0–3) and the point on the dish it points at. A review has the author, the transcript and the duration; the real one also has an audio file. |
| `seed.json` | `xp_ledger`, `streaks`, `notifications`, the user's settings | The starting state for the demo: XP, equipped hat, table and banner, streak states, notifications, voice settings. |
| `levels.json` | config | The XP curve, XP rules, titles and every unlockable item with its level. |
| `voices.json` | config | The 6 voice presets and their slider values (1–8). |
| `label-slots.json` | config | Where the 4 ingredient labels sit on the 358×292 dish card. |
| `label-suggestions.json` | server or on-device suggestions | What "tap to label" offers. Real version: suggested from the photo. |
| `restaurant-name-words.json` | config | The words a restaurant name can be built from: `first` (vibe) and `second` (place). Shown A to Z. |
| `contacts.json` | the phone's contacts | People who could be invited. |
| `demo-lines.json` | demo only | Lines the demo speaks for you, and the automatic review Jennah leaves 6 seconds after you post. |

## Rules the data must keep

- A review belongs to one person and one dish. A second review by the same person replaces the first.
- XP is a ledger of events (`review_received`, `review_given`, `streak_day`, `streak_milestone`), never a stored number that gets edited. Level is computed from the total.
- A streak is between two people and has `days` and `turn`: `yours`, `theirs`, `both` or `none`.
- Blocking hides both people from each other everywhere: feed, friends, widgets, notifications.
- A reported dish is hidden from the reporter at once.
