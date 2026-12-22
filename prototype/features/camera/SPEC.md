# Camera (posting a dish)

**Status:** draft · **Owner:** Kori · **Files:** `camera.html`, `camera.js`

Opened from the middle tab button, an empty "+ Snap" slot on your restaurant, or "Try it on your next dish" after a level-up.

## Steps

1. **Snap your dish** (1 of 4): the camera view with corner guides, "Center the dish · we cut it out for you", the shutter.
2. **Cutting it out:** a scan line runs over the photo, the background fades, ~1.7 seconds, then moves on by itself.
3. **Plate it** (2 of 4): style the post. The card on top is live. Plating dots (from the photo, can't be changed) and **Rotate** left/right in 15° steps. Three tabs underneath:
   - **View:** Plate (the food on a round ink-line plate), Square (a square plate, tilted), Sticker (the cut-out with a white die-cut edge, today's look), Photo (the whole original photo, no cut-out). Default Plate.
   - **Background:** the grid of tables. Locked tables show "🔒 Lv N" and toast "Unlocks at Lv N".
   - **Stickers:** every sticker in a 6-column grid. Packs unlock by level (Basics Lv 1, Breakfast Lv 3, Night Lv 7, Street Lv 11, Holiday Lv 17); locked ones are faded with "🔒 N" and toast "<Pack> stickers unlock at Lv N". Tap to add (max 5, toast "Up to 5 stickers"), drag to move, tap one on the dish to remove. "N of 5".
   - Footnote: "Plating comes from your original photo. The view, background and stickers are just for looks."
4. **Label what's in it** (3 of 4): suggestion chips. Tap to add a label (max 4, toast "Up to 4 labels"), tap again or tap the label on the dish to remove. "N of 4". **Next** or **Skip labels**.
5. **Name it** (4 of 4): a smaller copy of the styled card, dish name (prefilled) and an optional caption with a **Type · Voice** toggle. Type: a text field, "Friends hear it in your gibberish." Voice: **Hold to record a caption · up to 15 sec**; while holding, "Recording 0:03 · release to keep"; after, a "Voice caption" row with ▶ duration and ✕ to remove. Under 1 second: toast "Hold a little longer · at least 1 second". "Up to 3 dishes a day." **Put it on the menu**.
6. **Done:** "on the menu" in handwriting, your chef cheering with the plate, "Now on N home screens", friends' heads, **Back to feed**. With no friends yet: "Your first dish is up", "Invite a friend and it lands on their home screen."

Back on each step goes to the previous step (from Plate it, back to Snap).

## Rules

- 3 dishes a day. A fourth shows "3 dishes a day max · come back tomorrow".
- The new dish goes to the top of the feed and your Today's menu.

## Demo only

6 seconds after posting, Jennah reviews it automatically: the widget switches to the review drop, a notification appears, and you get **+20 xp**.

## Data

Photo, cut-out, view (`plate`, `square`, `sticker`, `photo`), table, rotation, stickers (id, x, y, rotation), labels (slot + point), name, caption (kind `typed` or `voice`, text or transcript, duration), plating.

## Decide on device

Real cut-out quality and failure, shutter feel. Plate and Square views need the cut-out to lift the food off its own plate (the prototype fakes it with a clip). Photo view is the natural fallback when the cut-out fails. Sticker drag and pinch-to-resize feel.
