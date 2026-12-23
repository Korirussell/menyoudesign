# Show

**Status:** draft · **Owner:** Kori · **Files:** `show.html`, `show.js` (the picture is drawn in `shared/show-canvas.js`)

The player for videos made of several scenes: the Sunday Roast and your year. A feature hands it a list of scenes, and this plays, records and shares them.

- Plays by itself when it opens. One scene per line: who says it, the words, the picture, a yellow award ribbon if there is one, and the sign at the bottom.
- **Play it** (or tapping the picture) replays and **Stop** stops. **Share it** records it as it plays and opens the phone's share sheet, or downloads it. Same size and captions as a clip (see `share/SPEC.md`).
- **Faces:** the clip rule applies to each video on its own (see `clip-okay/SPEC.md`). A line under the video says who is a doodle and who is left out. Sharing buzzes the doodled friends to okay their real face.
