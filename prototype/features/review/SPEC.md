# Review

**Status:** draft · **Owner:** Kori · **Files:** `recording.html`, `type-sheet.html`, `review.js`

Leaving a review (voice note or typed), and playing reviews back.

## Recording (hold to review)

- Press and hold the Hold to review button. A full-screen overlay opens: "Reviewing <name>'s dish", the dish, your chef head with a flapping mouth, a live waveform, your words appearing as a transcript, and a timer.
- Rules: **minimum 2 seconds, maximum 20 seconds** (stops itself at 20).
- Hint under the timer: "Keep holding · min 2 sec" → "Release to post · slide ← to cancel" → "Release to cancel" once you've slid more than 90px left.
- Release:
  - slid left → toast "Review cancelled", nothing saved.
  - under 2 seconds → toast "Hold a little longer · at least 2 seconds".
  - otherwise the review is posted. One review per person per dish: recording again replaces yours ("Review replaced", no XP).
- First review on a dish: **+5 xp**. If it was your turn in the streak with that friend, the streak is kept and you get **+2 xp** more ("review posted · streak kept with adil"). If you had no streak, it starts one and it becomes their turn.

## Typed review (Aa)

- The round **Aa** button next to Hold to review opens a sheet: "Type a review", "<name>'s dish", "Your chef says it in your own gibberish."
- A preview: the dish, your chef head and a bubble with what you've typed so far.
- A text field, **80 characters max**, counter "N / 80". "Same rules as voice · one review per dish".
- **Hear it** plays it in your gibberish with the mouth flapping (becomes **Stop**). **Post review** posts it.
- Under 3 characters: toast "Type a little more · at least 3 letters".
- Same rules and XP as a voice review: one review per person per dish, so a typed review replaces a voice one and the other way round.

## Playback

- Play all on a card or a single review in the dish screen.
- The reviewer's head pops out of the plate (bigger, tilted), with their words in a bubble and the mouth flapping.
- A voice review plays the recording (the prototype uses speech as a stand-in, about 3.3 seconds).
- A typed review plays in the reviewer's gibberish. The mouth opens on every syllable, so it lines up exactly. It lasts as long as the text takes.
- Anything that navigates stops playback.

## Data

Review: author, dish, kind (`voice` or `typed`), transcript, and for voice the audio and duration. Streak state per friend.

## Decide on device

Haptics, the cancel gesture, real audio-driven mouth flap. See `docs/decide-on-device.md`.
