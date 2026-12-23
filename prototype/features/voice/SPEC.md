# Voice

**Status:** draft · **Owner:** Adil · **Files:** `voice.html`, `voice.js`

"Your chef's voice", opened from settings. Your chef talks in your own gibberish, built from 3 sounds you record after your first voice review (see `onboarding/SPEC.md`), and in the house voice until then. It says your greeting, your typed reviews and your typed captions. Voice notes are always your real voice.

- Your chef head with a bubble while testing. **Test it** says "welcome in! table for one?" in your gibberish with a flapping mouth (becomes **Stop**). **Random** sets random pitch and speed.
- **Your sounds:** the 3 sounds (ba, ki, mo) as tiles, black when recorded. Tap one to hear it. "3 sounds in your voice", or "Using the house gibberish" if you skipped.
- **Re-record my sounds** opens Teach your chef to talk.
- **Fine-tune:** sliders 1–8 for Pitch (low–high) and Speed (slow–fast), applied on top of your sounds.
- Footnote: "Your chef says your greeting, typed reviews and typed captions in this gibberish. Voice notes are always your real voice."

## How gibberish is made

Text is split into 2-letter chunks. Each chunk always maps to the same one of your 3 sounds at the same one of 9 pitches, so 3 sounds still give 27 syllables and a word sounds the same every time. Sounds play sped up and slightly pitch-jittered, one per step, with short gaps between words and longer ones at punctuation. Capitals, "?", "..." and "!" change how it sounds (see Talking heads in `review/SPEC.md`). The mouth opens on every syllable. Without recorded sounds, a synthesized "house" voice with 8 sounds is used. Shared code: `shared/gibberish.js`.

## Decide on device

Whether 3 sounds is enough variety, the playback speed-up, and how it sounds through the phone speaker.
