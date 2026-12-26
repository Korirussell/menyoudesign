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
  - leaving the app, or a call coming in, while you hold → nothing is sent. "Stopped when you left · hold to try again".
  - otherwise the review is posted. One review per person per dish: recording again replaces yours ("Review replaced").
- A review puts you in for the group's week ("Review posted"). See `friends/SPEC.md`.

## Undo

- After a voice review, a bar says "Your review goes out in a sec" for 5 seconds, with **Hear it** and **Undo**. Friends get nothing until it closes. A line runs down as the time goes.
- **Hear it** plays it on the dish and holds the bar until 3 seconds after it ends.
- **Undo** puts back what was there before, your older review included, and takes the week's credit back. "Taken back · nobody heard it".
- A typed review has **Hear it** before posting, so it has no undo. Comebacks have **Remove**.

## Typed review (Aa)

- Typing never stops you to record sounds. Typed reviews play in the house voice for now. Behind `?later`, the sheet offers **Record my own**. The app asks for your sounds after your first voice review (see `onboarding/SPEC.md`).
- The round **Aa** button next to Hold to review opens a sheet: "Type a review", "<name>'s dish", "Your chef says it in your own gibberish."
- A preview: the dish, your chef head and a bubble with what you've typed so far.
- A text field, **80 characters max**, counter "N / 80". "Same rules as voice · one review per dish".
- **Hear it** plays it in your gibberish with the mouth flapping (becomes **Stop**). **Post review** posts it.
- Under 3 characters: toast "Type a little more · at least 3 letters".
- Same rules as a voice review: one review per person per dish, so a typed review replaces a voice one and the other way round.

## Everything said (iPhone app)

- Under a dish's name there's one row: the bite heart with its count, a speech bubble with the number of comments, and play at the far right. Under it is the newest thing said, the name in bold, and "see all 6". The story shows there while nobody has answered.
- The bubble or that line opens **everything said**: the cook's story first, then every review with its replies indented under it. Each has a head, a name, how long ago, the words in a white bubble, **Hear it** and, on reviews you can answer, **Reply**.
- The bottom has a text field and the small mic. It opens ready to type if nobody has said anything, or right after your bite. Reply turns the field into an answer to that person. A review closes the page so your head can say it on the plate. A reply stays on the page.
- **Eat a comment:** a small outline heart on the right of each line, with a number. A tap turns it red and bitten, and takes a bite out of the bubble's top right corner, beside the words. Tap again to put it back. You can't eat your own lines, but you see how many friends did. Without the server's counts there are no hearts.

## Playback

- Play all on a card or a single review in the dish screen.
- The reviewer's head pops out of the plate (bigger, tilted), with their words in a bubble and the mouth flapping.
- Comebacks play right after the review they answer, in order, each from its own head (see `comeback/SPEC.md`).
- A voice review plays your real recording if the mic was allowed. The demo friends' voice reviews, and yours without a mic, use speech as a stand-in, about 3.3 seconds. The words shown are always demo lines, not what you said.
- A typed review plays in the reviewer's gibberish. The mouth opens on every syllable, so it lines up exactly. It lasts as long as the text takes.
- Anything that navigates stops playback.

## Talking heads

- **Volume:** the louder the moment, the wider the mouth and the bigger the head tilt, side to side. It follows the mic while you record and the same loudness on playback.
- **Gibberish with emotion** (typed reviews, captions, greeting): CAPS words are louder, faster and higher, and the head shakes. A question climbs over its last 3 syllables. "..." drags the last 2 words slow and low. "!" bounces up and down, and the head hops.
- **Word reactions**, voice or typed, when the head reaches the word, for 1.7 seconds: "spicy", "spice" or "chili" → steam out of the ears; "10/10" or "ten out of ten" → the hat pops off, spins and lands; "burnt" or "burned" → the face goes sooty with smoke; "chef's kiss" → hearts. The list is in `shared/reactions.js`.
- **Poke:** tapping a chef head squishes it, opens its mouth and plays one random sound in that person's voice. A poke never opens anything. The name, row or Open button next to it does. Tiny heads in the friends pill and heads on widgets don't poke.

## Data

Review: author, dish, kind (`voice` or `typed`), transcript, and for voice the audio and duration.

## Decide on device

Haptics, the cancel gesture, how loud a voice must be for the widest mouth. See `docs/decide-on-device.md`.

## On iPhone

- The feed shows no list of reviews. Friends sit around the plate, and a small mark sits on anyone you haven't heard yet.
- **Tap a face** to hear what they said, comebacks included. **Play** at the bottom plays the cook's story first if you haven't heard it, then everyone in order. It turns into **Stop**.
- **The bubble** is black with white words, cream with dark words when the lights are off. Words that haven't been said yet are faint. It looks for open space so it doesn't cover a face, a thing on the table or the dish's name.
- **Hold the plate** to read everything said, with **Comeback**, report and hide next to each line.
- **The talk bubble** opens one sheet with the keyboard already up: your own head on top, a text box and a small mic. Typing comes first, and your chef says it in your own gibberish. The bubble glows after a chomp, while your mouth is full.
- **The small mic** is for your real voice. Tapping it opens "say it out loud": tap the big button to start, tap again to stop.
- **Short notes, squeezed to fit.** A review or comeback plays back in at most 5 seconds and the cook's story in at most 8. You can talk for double that, 10 and 16. If you go over, the whole note is sped up just enough to fit, never more than 2 times, and your voice gets higher with it. At or under the limit it's left alone.
- **The timer** is a ring around your head in two halves: ink on the right for your normal voice, red on the left for squeaky. A big number counts 5 to 1, then turns dark red and counts 5 to 1 again (8 and 8 for a story). The line under it says "your normal voice", "about to get squeaky", "squeaky now, 1.4x", then "wrap it up, it stops by itself". Your head shrinks and talks faster in the red half. The phone taps lightly at the switch and in the last 3 seconds. With Reduce Motion the number and the head don't move.
- It stops by itself at the end and keeps everything you said. Under 0.6 seconds says "too quick, try again".
- It plays back straight away, squeezed, with **Redo** and **Send** (**Add to dish** for a story). Nothing goes out before you press it.
- **The wave** is drawn from how loud you really were. Tap or drag it to jump, and you hear tiny bits as you drag. Letting go carries on if it was playing. Voice comments have the same wave, with play, the time and the words under it. With VoiceOver, swipe up or down on it to move a quarter of a second. Only one thing plays at a time.
- Older voice notes that are longer than the limit still play whole.
- **Hold your own face** for Hear it, Say it again and Take it back.
- After sending, your head says it on the plate.
- A voice review waits 5 seconds on the phone before it's sent, with **Hear it** and **Undo**. Leaving the app sends it right away. Reviewing the same dish again in those seconds replaces the one that's waiting.
- **Written-down words:** the phone turns a voice review into words for the bubble. Only Apple's on-device version is used, so the recording is never sent to Apple. It listens to what you recorded, not the squeezed version. It asks once, after you send your first voice note. If you say no, or the phone can't do your language on its own, the bubble shows no words.
- If the written-down words aren't kind enough for the server, you can send your voice without the words or record it again.
- **A review that didn't send stays with its dish**: "Your review didn't send", with **Throw away** and **Try again**. Comebacks do the same. Force quitting the app loses it.
- **A call stops a recording** and says "A call stopped it. Tap to try again". Leaving the app says "Stopped when you left. Tap to try again". Nothing half-recorded is sent.
- **Silent mode:** the cook speaking on their own, crunches and pokes follow the ring switch. Anything you tap to hear always plays.
- Typed words in any alphabet get your gibberish, and each emoji gets one short sound and mouth movement.
- Tapping or holding while something else is sending says "Still sending, one second", so no tap is ignored.
- Steam, the hat pop, smoke and hearts play small, on the head that's talking. The face doesn't go sooty yet. None of them play with Reduce Motion on.
