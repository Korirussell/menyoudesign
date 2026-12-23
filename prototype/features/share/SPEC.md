# Share as a video

**Status:** draft · **Owner:** Kori (proposed) · **Files:** `share.html`, `always-yes-sheet.html`, `share.js` (the picture is drawn in `shared/clip-canvas.js`, the word timing in `shared/captions.js`)

Turns one review into a short full-screen vertical video for TikTok, Reels or Stories.

## The clip

- 1080×1920. A huge plate runs off the edges, the head pops out of it in the first half second, and the picture slowly zooms in. In photo view the photo fills the frame.
- **Every word is captioned** at the top, up to 3 at a time. The word being said sits in a black pill.
- A sign with the dish, the restaurant and menyou.app. Nothing important sits in the bottom strip or the far right, where TikTok puts its own buttons.
- **Share** shows under a review on the dish screen if you are the cook or the reviewer. The clip plays by itself. Tap it, or **Play it**, to replay.
- On your own dish, pick which review to share from the heads on the right.
- **Save video** records it as it plays ("Making your video…"), then opens the phone's share sheet, or downloads the file.

## Friends say yes first

- Sharing is off for every clip with a friend in it, as the reviewer or the cook, until that friend says yes to that exact clip.
- The main button walks through it: **Ask jennah** → **Waiting for a yes** → **Save video**. If they said no: "adil said no to this one. It stays in MenYou."
- A clip with only you in it can be saved right away.
- **Being asked:** a row under Waiting on you in notifications, "jennah wants to share a clip of you". It buzzes (see `notifications/SPEC.md`). **Watch** plays the same clip, with **Yes, share it**, **Not this one**, **Always yes to jennah** and "Don't let friends ask me".
- A yes covers that clip only, in a video or on the dish's web link. Recording a new review clears it.
- **Always yes:** that friend can share any clip with you in it, as a video or on a dish's web link, without asking. Each time they do, you get a quiet row in notifications: "jennah shared a clip of you · you always say yes". Give it when they ask, or in Settings → **Always yes**, a list of friends with a switch each. Turn it off whenever you like; from then on they have to ask again.
- When a friend always says yes to you, you skip the asking: "jennah always says yes to you, and can stop any time."
- Settings → **Friends can ask to share me**. Off means nobody can ask, and it clears every Always yes: **Share** doesn't show, and in the picker you're faded, "mahdy keeps out of videos".
- Saying no later can't pull back videos already saved.

## Stand-ins

- Friends' answers are automatic: yes after 4 seconds.
- Demo voice reviews sound like gibberish in the video, because the browser's speech can't be recorded. Your own recorded reviews use your real voice.
- Caption timing is worked out from the length of each word. The real app uses the transcript's own timestamps.
