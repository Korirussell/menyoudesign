# Camera (posting a dish)

**Status:** draft · **Owner:** Kori · **Files:** `camera.html`, `camera.js`

Opened from the middle tab button, an empty "+ Snap" slot on your restaurant, or the empty feed.

## Steps

Snap, see it plated, post: two taps once the camera is open.

1. **Snap your dish:** the camera view with corner guides, "Center the dish · we cut it out for you", the shutter.
2. **Cutting it out:** a scan line runs over the photo, the background fades, ~1.7 seconds, then moves on by itself.
3. **Looks good?** (see "When the cut-out looks bad" below) The dish plated on your default table, with **Style** and **Post it** at the bottom. Everything on it is already filled in or optional:
   - **Dish name**, guessed from the photo. Under it, "3rd time making croffles", which follows the name as you type.
   - **Cooked · Takeout · Dorm hack.** Starts on the tag of your last dish. Hints: "You made it · gets the chef's hat badge", "Ordered, a snack or the dining hall", "Microwave, kettle or mini fridge".
   - **What's in it:** ingredients guessed from the photo, as chips. "guessed from the photo, tap one if it's wrong". Tap to remove, **+ Add** to type one. You can ignore them and post. They go on the recipe card, not on the dish. The guess is simulated (see `menu-book/SPEC.md`).
   - **Caption (optional)** with a **Type · Voice** toggle, on Voice. It's what you want to say about the dish. How you made it is asked later (see `menu-book/SPEC.md`). Voice: **Hold to say it · up to 15 sec**; while holding, "Recording 0:03 · release to keep"; after, a "Voice caption" row with ▶ duration and ✕ to remove. Under 1 second: toast "Hold a little longer · at least 1 second". Typed captions play in your gibberish.
4. **Style it** (only from the Style button): the live card, **Rotate** in 15° steps, and four tabs. **Done** goes back to "Looks good?".
   - **View:** Plate (round ink-line plate, the default), Square (a square plate, tilted), Sticker (the cut-out with a white die-cut edge), Photo (the whole original photo). A framed photo offers only Photo and Framed, and no Rotate.
   - **Background:** all 8 tables.
   - **Stickers:** all 12 in a 6-column grid. Tap to add (max 5, toast "Up to 5 stickers"), drag to move, tap one on the dish to remove. "N of 5".
   - **Labels:** suggestion chips. Tap to add (max 4, toast "Up to 4 labels"), tap again or tap the label on the dish to remove. "N of 4".
5. **Done:** "on the menu!" in handwriting, your chef cheering with the plate, "Now on N home screens", the count line, friends' heads, **Review my plate · share the link** and **Back to feed**. With no friends yet: "Now show the group chat", **Send it to the group chat**, **Put it on my story** and **Later** (see `weblink/SPEC.md`).

Back on each step goes to the previous step (from "Looks good?", back to Snap).

## When the cut-out looks bad

- If the app can't find a clean edge, it skips the plate and shows the plain photo in a white frame on your table: "Couldn't cut this one out cleanly, so it's framed."
- If you don't like the cut-out: "Cut-out look off? **Use the photo**", and **Back to the cut-out** to change your mind.
- A framed dish works like any other. Bites come out of the photo's edge, and small tiles show the photo.
- Settings → Demo → "Make the next cut-out go wrong" shows the automatic one.

## Rules

- Post as many dishes as you like. The day ends at 4 am, which decides what counts as today.
- The new dish goes to the top of the feed and your Today's menu.

## Demo only

6 seconds after posting, Jennah reviews it automatically: the widget switches to the review drop, a notification appears, and she takes a bite.

## Data

Source tag, food word, cut-out, view (`plate`, `square`, `sticker`, `photo`, `frame`), table, rotation, stickers (id, x, y, rotation), labels (slot + point), name, caption (kind `typed` or `voice`, text or transcript, duration).

## Decide on device

Real cut-out quality and failure, shutter feel. Plate and Square views need the cut-out to lift the food off its own plate (the prototype fakes it with a clip). Photo view is the natural fallback when the cut-out fails. Sticker drag and pinch-to-resize feel.
