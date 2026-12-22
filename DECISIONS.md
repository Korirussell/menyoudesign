# Decisions

One line per settled call, newest first. Add a line in the same PR that makes the call. Reverse a decision only by adding a new line that says so.

| Date | Decision |
|---|---|
| 2026-12-22 | Onboarding takes under 60 seconds and ends with your own head talking: restaurant name, face, 8 sounds. Friend invites and the widget prompt come after and can be skipped. No first dish needed. |
| 2026-12-22 | A new person's feed starts with one welcome dish from the founders, ready to review. |
| 2026-12-22 | Faces come only from the live camera, in onboarding and in settings. There is no photo upload, so nobody can add someone else's face. |
| 2026-12-16 | Chefs talk in personal gibberish (Animal Crossing style): in onboarding you record 8 short sounds, and your chef strings them into your own gibberish. It replaces Apple's speech voices, the 6 presets and the quality, tone and intonation sliders; only pitch and speed stay. This reverses the 2026-12-09 voice call. |
| 2026-12-16 | Reviews can be a voice note or typed. A typed review plays back in the reviewer's gibberish. Same rules and XP as voice: one per person per dish, the newer one replaces the older. This changes the 2026-12-10 voice-only call. |
| 2026-12-16 | A post's caption can be typed (played in the owner's gibberish) or a voice note (up to 15 seconds). |
| 2026-12-16 | Posts are styled before posting: a view (plate, square plate, sticker cut-out, or the whole photo), a background (the tables), and up to 5 stickers. Sticker packs unlock by level. Plating still comes only from the photo. |
| 2026-12-15 | Design first: the HTML prototype and specs are finished before any Swift is written. The Swift port is done by prompting Claude Code from this repo. Supabase comes last. |
| 2026-12-15 | Shared repo `menyou-design`, one folder per feature, branch per change, PRs reviewed by the folder owner. |
| 2026-12-11 | Visual style is HEYTEA-like: lots of white, thin ink lines, crayon scribbles, black pill buttons, dishes labelled with leader lines, stick-figure chefs. The warm gingham look is retired. |
| 2026-12-10 | Feed-first, like BeReal and Locket. Three tabs: Feed, camera, You. |
| 2026-12-10 | Your restaurant is your profile. The town is shelved (kept behind a feature flag, off). |
| 2026-12-10 | Levels only, no coins and no shop. XP comes only from real friends. |
| 2026-12-10 | Reviews are voice only: one per person per dish, 2 to 20 seconds, re-recording replaces it. |
| 2026-12-10 | Friends only. No public discover and no stories row. |
| 2026-12-10 | Cut: the Test Kitchen bot, voice effects and disguise, Lock Screen and tinted widgets. |
| 2026-12-10 | Up to 3 dishes a day per person. |
| 2026-12-10 | Up to 4 ingredient labels per dish. |
| 2026-12-09 | Chef voices use Apple's on-device speech plus our own pitch and tone settings. No bundled voice model (too big). |
| 2026-12-09 | Launch widgets: "Fresh from the kitchen" (with the review drop state) and "Your turn". |
