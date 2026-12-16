# Review

**Status:** draft · **Owner:** Kori · **Files:** `recording.html`, `review.js`

Recording a voice review, and playing reviews back.

## Recording (hold to review)

- Press and hold the Hold to review button. A full-screen overlay opens: "Reviewing <name>'s dish", the dish, your chef head with a flapping mouth, a live waveform, your words appearing as a transcript, and a timer.
- Rules: **minimum 2 seconds, maximum 20 seconds** (stops itself at 20).
- Hint under the timer: "Keep holding · min 2 sec" → "Release to post · slide ← to cancel" → "Release to cancel" once you've slid more than 90px left.
- Release:
  - slid left → toast "Review cancelled", nothing saved.
  - under 2 seconds → toast "Hold a little longer · at least 2 seconds".
  - otherwise the review is posted. One review per person per dish: recording again replaces yours ("Review replaced", no XP).
- First review on a dish: **+5 xp**. If it was your turn in the streak with that friend, the streak is kept and you get **+2 xp** more ("review posted · streak kept with adil"). If you had no streak, it starts one and it becomes their turn.

## Playback

- Play all on a card or a single review in the dish screen.
- The reviewer's head pops out of the plate (bigger, tilted), with their words in a bubble and the mouth flapping in time. About 3.5 seconds each, then the next.
- Anything that navigates stops playback.

## Data

Review: author, dish, audio, transcript, duration. Streak state per friend.

## Decide on device

Haptics, the cancel gesture, real audio-driven mouth flap. See `docs/decide-on-device.md`.
