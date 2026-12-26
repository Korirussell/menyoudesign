# Voice

**Status:** draft · **Owner:** Adil · **Files:** `voice.html`, `voice.js`

"Your chef's voice", opened from settings. Everyone's chef talks in the house voice, made your own with pitch and speed. Recording 3 sounds of your own is saved for later, behind `?later`, and everything about sounds below only shows there. It says your greeting, your typed reviews and your typed captions. Voice notes are always your real voice.

- Your chef head with a bubble while testing. **Test it** says "welcome in! table for one?" with a flapping mouth (becomes **Stop**). **Random** sets random pitch and speed.
- **Your sounds** (`?later`): the 3 sounds (ba, ki, mo) as tiles, black when recorded. Tap one to hear it. "3 sounds in your voice", or "Using the house voice" if you skipped.
- **Re-record my sounds** (`?later`) opens Teach your chef to talk.
- **Fine-tune:** sliders 1–8 for Pitch (low–high) and Speed (slow–fast), applied on top of your sounds.
- Footnote: "Your chef says your greeting, typed reviews and typed captions in the house voice. Make it higher, lower, faster or slower. Voice notes are always your real voice."

## How gibberish is made

Text is split into 2-letter chunks. Each chunk always maps to the same one of your 3 sounds at the same one of 9 pitches, so 3 sounds still give 27 syllables and a word sounds the same every time. Sounds play sped up and slightly pitch-jittered, one per step, with short gaps between words and longer ones at punctuation. Capitals, "?", "..." and "!" change how it sounds (see Talking heads in `review/SPEC.md`). The mouth opens on every syllable. Without recorded sounds, a synthesized "house" voice with 8 sounds is used. Shared code: `shared/gibberish.js`.

## Decide on device

Whether 3 sounds is enough variety, the playback speed-up, and how it sounds through the phone speaker.

## On iPhone

- Everything typed plays in the writer's gibberish: reviews, comebacks and stories. Pokes use the same voice. Real voice is the small mic beside the box: short notes that get squeaky if you talk too long (see `review/SPEC.md`).
- **Your three sounds** are trimmed of silence, cut at 1.4 seconds and made equally loud on the phone before they're sent. Under 0.1 seconds, or too quiet: "Didn't catch that. Hold it and say “ba” out loud".
- **More sounds:** once your three are in, You shows eight circles: ba, ki and mo, then wee, nom, yah, boo and pip dashed. Hold a dashed one to add it, one at a time. Tap a recorded one to hear it, hold it to redo it, and the small x deletes it. Your gibberish uses every sound you have. Signing up still asks for three.
- **How squeaky:** a slider from deep to squeaky, on the teach screen once your three sounds are in, and in You under "Your chef's voice". It changes how fast your sounds are played, from 0.85 to 2.2 times, and starts at 1.45, which is 45 of 100. Letting go says "welcome in! table for one?" in your voice with the mouth moving. Slower voices leave more time per syllable, faster ones less. The house voice follows it too. The app sends it as `squeak` (0 to 100) and everyone's `members[].squeak` comes back in the feed, so friends hear it. On a server without it, it stays on your phone, everyone else sounds like 45, and it's sent once the server can take it.
- **The house voice** is tuned by who you are: its pitch, how deep the throat sounds, its speed and its vowels all differ, so two people who skip don't sound the same.
- The app downloads each person's sounds once and keeps them ready. If they aren't there yet it waits up to 1.5 seconds, then uses the house voice.
- Friends' sounds come with the feed and are only used for their chef.
- There are no pitch or speed sliders yet.
