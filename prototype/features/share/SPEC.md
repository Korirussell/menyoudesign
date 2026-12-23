# Share as a video

**Status:** draft · **Owner:** Kori (proposed) · **Files:** `share.html`, `share.js` (the picture is drawn in `shared/clip-canvas.js`, the word timing in `shared/captions.js`)

Turns a review and its comebacks into a full-screen vertical back and forth between two heads for TikTok, Reels or Stories.

## The clip

- 1080×1920. A huge plate runs off the edges and the picture slowly zooms in. In photo view the photo fills the frame.
- **Two heads go back and forth.** The reviewer is on the left and whoever answered first is on the right. Whoever talks grows and leans in, and the other one shrinks and flinches. Up to 5 lines. A third friend's comebacks stay in the app.
- With no comeback yet it's one big head, and **Answer back to make it a battle** opens the comeback sheet.
- **Every word is captioned** at the top, up to 3 at a time. The word being said sits in a black pill.
- It ends on "your plate's next" for a second.
- A sign with the dish, the restaurant and menyou.app. Nothing important sits in the bottom strip or the far right, where TikTok puts its own buttons.
- **Share** shows under a review on the dish screen if you cooked it or you're in that thread. The clip plays by itself. Tap it, or **Play it**, to replay.
- On your own dish, pick which review to share from the heads on the right.
- **Share it** records it as it plays ("Making your video…"), then opens the phone's share sheet, or downloads the file.
- No friends yet? See `start-clip/SPEC.md`.

## Who shows up

Set by `clip-okay/SPEC.md`: a friend's real face and voice, a doodle with the house voice, or left out. The line above the buttons says who is a doodle and who is left out.

## Stand-ins

- Demo voice reviews sound like gibberish in the video, because the browser's speech can't be recorded. Your own recorded reviews use your real voice.
- Caption timing is worked out from the length of each word. The real app uses the transcript's own timestamps.
