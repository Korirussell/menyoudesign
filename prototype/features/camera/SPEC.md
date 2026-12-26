# Camera (posting a dish)

**Status:** draft · **Owner:** Kori · **Files:** `camera.html`, `camera.js`

Opened from the middle tab button, an empty "+ Snap" slot on your restaurant, or the empty feed.

## Steps

Snap, see it plated, post: two taps once the camera is open.

1. **Snap your dish:** the camera view with corner guides, "Center the dish · we cut it out for you", the shutter.
2. **Cutting it out:** a scan line runs over the photo, the background fades, ~1.7 seconds, then moves on by itself.
3. **Looks good?** Four things and one optional button:
   - **The photo**, cut out onto a plate. The app picks the background, a different one each time. Under it, one small line to use the plain photo (see "When the cut-out looks bad").
   - **Its name**, guessed from the photo. Type over it.
   - **Who sees it:** **All friends** or one of your groups. Starts on what you picked last time. Not shown while you have no friends.
   - **Post it**, with a smaller **Style** button next to it. Skipping Style keeps it at two taps.
4. **Done:** "on the menu!" in handwriting, your chef cheering with the plate, "Now on N home screens" (only people who can see it), the count line, **Ate out? Rank it** (see `spots/SPEC.md`), their heads, **Review my plate · share the link** and **Back to feed**. With no friends yet: "Now show the group chat", **Send it to the group chat**, **Put it on my story** and **Later** (see `weblink/SPEC.md`).

A dish for one group shows that group's name after the time, only reaches its members, and only keeps that group's streak.

Back on each step goes to the previous step (from "Looks good?", back to Snap).

## Style (optional)

The dish on top, three tabs under it, and **Done**, which goes back to "Looks good?". Friends see the dish exactly as you left it.

- **View:** Plate, Square, Sticker or Photo, and **Rotate** for the cut-out ones. A framed photo offers only Photo and Framed, and no Rotate.
- **Background:** 8 tables. It starts on the one the app picked.
- **Stickers:** up to 5. Tap to add, drag to move, tap one on the dish to remove it.

## When the cut-out looks bad

- If the app can't find a clean edge, it skips the plate and shows the plain photo in a white frame on your table: "Couldn't cut this one out cleanly, so it's framed."
- If you don't like the cut-out: "Cut-out look off? **Use the photo**", and **Back to the cut-out** to change your mind.
- A framed dish works like any other. Bites come out of the photo's edge, and small tiles show the photo.
- Settings → Demo → "Make the next cut-out go wrong" shows the automatic one.

## Rules

- Post as many dishes as you like. The day ends at 4 am, which decides what counts as today.
- The new dish goes to the top of the feed and your Today's menu.

## Parked behind `?later`

Built and working, off the screen until people ask: ingredient labels (a fourth tab in Style), tags for cooked food and dorm hacks, guessed ingredients, and a typed or voice caption. With `?later` they come back on "Looks good?", and old dishes show theirs again.

## Demo only

6 seconds after posting, Jennah reviews it automatically: the widget switches to the review drop, a notification appears, and she takes a bite.

## Data

Source tag, food word, cut-out, view (`plate`, `square`, `sticker`, `photo`, `frame`), table, rotation, stickers (id, x, y, rotation), labels (slot + point), name, caption (kind `typed` or `voice`, text or transcript, duration).

## Decide on device

Real cut-out quality and failure, shutter feel. Plate and Square views need the cut-out to lift the food off its own plate (the prototype fakes it with a clip). Photo view is the natural fallback when the cut-out fails. Sticker drag and pinch-to-resize feel.

## On iPhone

Three steps: photo, set the table, the story.

- No limit on dishes a day.
- **Set the table** shows your dish on your own cloth, the way friends will see it. Back goes to the camera.
- **The name** is typed right on the cloth, up to 32 letters. Empty shows "what is it?", and you can post without one.
- **Three things can go on the table**, one of each at most, and you can skip them all:
  - **Price:** type it, or snap the receipt. The phone reads the total and the place, asks "did I read that right?", and you can fix both. The receipt picture is never saved or sent.
  - **Place:** type where, or pick **homemade**.
  - **Photo:** take one now or pick one from your photos, with a short caption that starts as today's date. It's taped down like a polaroid. Only your group sees it: it stays out of share links and videos.
- **A drink can be the dish:** snap it like any food. There's no drink on the side. A small **Food / Drink** switch sits above the name. The phone guesses it from the picture, picks food when it isn't sure, and you can change it. A drink gets sipped instead of chomped (`chomp/SPEC.md`).
- **Drag a thing** to move it. **Tap it** and an **X** shows to take it off. A used button turns dark, and tapping it lets you redo that one.
- **The story:** the keyboard is up, and you type up to 90 letters. The small mic beside the box opens the recorder for your real voice, up to 8 seconds, or 16 squeezed into 8 (see `review/SPEC.md`). The play button lets you hear it first, and after that tapping your head plays it again. **Post it** also works straight from typing. **Skip the story and post** works too. It's told on the same cloth, and **Post it** is tomato. It plays when friends stop on your dish.
- If the words in it aren't kind, nothing is lost: a typed one stays for you to change, and a spoken one can go without the written words or be said again.
- **Post it** keeps you there until the kitchen has it. Then the feed scrolls to your dish and says "On the menu! Stickers are under •••".
- **Tapping a thing in the feed** brings it up close.
- **Swipe the picture to change the plate** before posting: Porcelain, Paper plate, Diner, Cafeteria tray, Tin foil, Fancy (a cloche) and Just the photo. It starts on Porcelain. This replaces the Style button and the View and Background tabs.
- If the cut-out fails there's only the photo, and the app says so. **Cut it out yourself** opens the same screen as Fix cut-out.
- **Fix cut-out**, at the top, opens the full photo with the removed parts dimmed:
  - **Tap a thing** adds or takes off a whole thing the phone found, like a cable or a second bowl.
  - **Erase** and **Bring back** are a brush with a size slider. The brush circle sits just above your finger so you can see it.
  - Two fingers zoom and move. **Undo** goes back up to 20 steps, **Start over** goes back to the phone's own cut-out.
  - **Done** drops loose scraps smaller than 2% of what's kept, then puts it on the plate you picked. The full photo is kept until you post.
- **Stickers come after posting:** "Add stickers" or "Change stickers" under ••• on your own dish. Up to 5, one of each. Drag to move, tap to take off.
- A sticker's `x` and `y` are its top left corner on the 358×292 dish, 50 points wide, and `turn` is in degrees.
- If the camera doesn't answer in 5 seconds, it gives up and you can press the shutter again. Pressing it twice says "Hold still, one second".
- Your plate shows as soon as the food itself is cut. Other things in the photo are cut right after, ready for **Tap a thing**.
- In **Fix cut-out** the stroke is drawn live under your finger and only cut into the picture when you lift it, so it keeps up. Done says "Cutting…" for a moment while it finishes.
- Cut-outs are sent as PNGs with 256 colours, 600 pixels on the longest side: about 0.1 MB instead of 0.5. Faces are 480. Plain photos stay JPEG. HEIC would be smaller still, but Chrome can't show it, so the web app couldn't.
- Every photo gets one ID, sent with the post. If the answer gets lost and you tap **Post it** again, the server finds that ID and updates the same dish. A new photo gets a new ID.
