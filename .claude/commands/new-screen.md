Design a new screen or state for MenYou: $ARGUMENTS

1. Read CLAUDE.md, DECISIONS.md, docs/style.md and the SPEC.md of the feature it belongs to. If it needs a new feature, create `prototype/features/<feature>/` with an HTML file, a JS file and a SPEC.md, and register them in `prototype/app.js` (FEATURES and LAYERS).
2. Build it in the prototype using the existing classes in `prototype/styles.css` and the existing pieces (chef heads, dish cards, pills, sheets). Match the style rules exactly.
3. Wire every tap. Nothing on screen should be dead; if something is not designed yet, show a toast saying so.
4. Cover every state: empty, first time, error, and the normal one.
5. Update the feature's SPEC.md, and add any settled calls to DECISIONS.md.
6. Run `npm start`, click through it, then run `npm run screenshots` and check the new images.
