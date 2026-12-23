# Review

**Status:** draft · **Owner:** Kori · **Files:** `recording.html`, `type-sheet.html`, `review-bar.html`, `review.js`

Leaving a review (voice note or typed), and playing reviews back.

A first review of a friend's dish also opens its recipe (see `menu-book/SPEC.md`).

## Recording (hold to review)

- Press and hold the Hold to review button. A full-screen overlay opens: "Reviewing <name>'s dish", the dish, your chef head with a flapping mouth, a live waveform, your words appearing as a transcript, and a timer.
- Rules: **minimum 2 seconds, maximum 20 seconds** (stops itself at 20).
- Hint under the timer: "Keep holding · min 2 sec" → "Release to post · slide ← to cancel" → "Release to cancel" once you've slid more than 90px left.
- Release:
  - slid left → toast "Review cancelled", nothing saved.
  - under 2 seconds → toast "Hold a little longer · at least 2 seconds".
  - otherwise the review is posted. One review per person per dish: recording again replaces yours ("Review replaced").
- A review keeps this week's streak with that friend ("Review posted · streak kept with adil"). If you had no streak, it starts one and it becomes their turn. See `friends/SPEC.md`.

## Typed review (Aa)

- The first time you type a review without your own sounds, **Teach your chef to talk** opens first (see `onboarding/SPEC.md`). Recording or skipping brings you back here. While you use the house voice, the sheet says so and offers **Record my own**.
- The round **Aa** button next to Hold to review opens a sheet: "Type a review", "<name>'s dish", "Your chef says it in your own gibberish."
- A preview: the dish, your chef head and a bubble with what you've typed so far.
- A text field, **80 characters max**, counter "N / 80". "Same rules as voice · one review per dish".
- **Hear it** plays it in your gibberish with the mouth flapping (becomes **Stop**). **Post review** posts it.
- Under 3 characters: toast "Type a little more · at least 3 letters".
- Same rules as a voice review: one review per person per dish, so a typed review replaces a voice one and the other way round.

## Playback

- Play all on a card or a single review in the dish screen.
- The reviewer's head pops out of the plate (bigger, tilted), with their words in a bubble and the mouth flapping.
- If the cook sent a thank-you, the cook's head answers right after that review.
- A voice review plays your real recording if the mic was allowed. The demo friends' voice reviews, and yours without a mic, use speech as a stand-in, about 3.3 seconds. The words shown are always demo lines, not what you said.
- A typed review plays in the reviewer's gibberish. The mouth opens on every syllable, so it lines up exactly. It lasts as long as the text takes.
- Anything that navigates stops playback.

## Talking heads

- **Volume:** the louder the moment, the wider the mouth and the bigger the head tilt, side to side. It follows the mic while you record and the same loudness on playback.
- **Gibberish with emotion** (typed reviews, captions, greeting): CAPS words are louder, faster and higher, and the head shakes. A question climbs over its last 3 syllables. "..." drags the last 2 words slow and low. "!" bounces up and down, and the head hops.
- **Word reactions**, voice or typed, when the head reaches the word, for 1.7 seconds: "spicy", "spice" or "chili" → steam out of the ears; "10/10" or "ten out of ten" → the hat pops off, spins and lands; "burnt" or "burned" → the face goes sooty with smoke; "chef's kiss" → hearts. The list is in `shared/reactions.js`.
- **Poke:** tapping a chef head squishes it, opens its mouth and plays one random sound in that person's voice. A poke never opens anything. The name, row or Open button next to it does. Tiny heads in the friends pill and heads on widgets don't poke.

## Data

Review: author, dish, kind (`voice` or `typed`), transcript, and for voice the audio and duration. Streak state per friend.

## Decide on device

Haptics, the cancel gesture, how loud a voice must be for the widest mouth. See `docs/decide-on-device.md`.
