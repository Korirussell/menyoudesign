# Start a clip

**Status:** draft · **Owner:** Kori (proposed) · **Files:** `start-clip.html`, `finish-clip.html`, `start-clip.js` (the clip itself is in `share/`)

Say something to your own food, send it to one friend, and their comeback finishes the clip. Works with a photo you already have, and with a friend who doesn't have MenYou.

## Where it opens

- The first feed card, while you have no friends yet: **Start a clip with an old photo**.
- The camera's first step: **Start a clip with an old photo**.
- The last sign-up screen.

## Your side

1. **Start a clip:** **Pick a food photo** opens the camera roll, **Snap one now** the camera. This is the only place an old photo is allowed. Faces still come only from the live camera, and the real app turns away photos with a face in them.
2. **Say something to it:** the photo, your head on it, and an optional name (24 letters). **Hold to talk** is the same recorder as a review, 2 to 20 seconds, and **Aa** types one, 3 to 80 characters. Three starter lines, with **More lines**. If you're still a doodle, **Use my real face**.
3. **Who gets to answer?** Your friends, except anyone who said no to clips, each with **Send**. **Text it to someone without MenYou** opens the mini app for them (`weblink/SPEC.md`). With no friends on MenYou, that's the main button.
4. **Waiting for a comeback:** their head is grey with three dots. You can leave, or send it to someone else too. The first answer finishes the clip. Notifications has a row for it until then.
5. **Done:** "jennah finished your clip" buzzes (the Clips switch), and it opens as a two-head clip (`share/SPEC.md`).
   - **Get the last word** adds one more line from you, and becomes **New last word**.
   - **Fix the words** edits the captions of your lines. Your voice stays the same.

## Their side

- Notifications: "jennah started a clip. It needs your comeback", with **Answer**.
- **Finish jennah's clip:** the photo, jennah's head saying the line (tap the bubble to hear it again), and yours next to it. **Hold to talk back** or **Aa**, with three comebacks to start from.
- Answering is the okay for your face in this one clip. **Be a doodle** answers with a doodle head and the house voice instead.
- After it's sent, you both have the clip and both can share it.

Nothing here is posted: no dish, no menu book, no streak, and only the people it's sent to see it.

## Stand-ins

- A friend answers after 6 seconds with a written line.
- After a voice line the caption is a demo line until you fix it. The real app uses the transcript.
- The prototype doesn't check photos for faces, and keeps one started clip at a time.
