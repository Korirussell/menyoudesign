# menyou-design

The design repo for MenYou: a clickable prototype of the whole app and a spec for every screen. We finish the design here first, then port it to SwiftUI by prompting Claude Code (see `docs/porting.md`). The backend comes last.

## Run the prototype

You need [Node.js](https://nodejs.org) (LTS). This works the same on Windows and Mac.

```
npm install
npm start
```

Open http://localhost:3000. The page needs a local server, so double-clicking `index.html` won't work.

The prototype isn't published anywhere. GitHub Pages holds only the friend test (see `friend-test/README.md`), because the prototype has real people's faces in it.

Screenshots of every screen and state are in `screenshots/`. To refresh them after a change:

```
npx playwright install chromium
npm run screenshots
```

## What's where

```
CLAUDE.md             rules every Claude session reads first
DECISIONS.md          settled product calls, one line each
docs/
  product.md          what the app is, the loop, levels, widgets
  style.md            the visual rules
  data-model.md       how the mock data becomes the real tables
  decide-on-device.md things only a real iPhone can settle
  porting.md          phase 2: the SwiftUI port
  ideas-later.md      saved ideas, not in v1
  history/            the older town design, for reference only
prototype/
  index.html, app.js  the phone frame and the list of features and screens
  features/<feature>/ screens (.html), logic (.js) and SPEC.md
  shared/             data loading, state, shared view helpers
  data/               mock data as JSON (the first draft of the data model)
  runtime/            the small template renderer and the mouth-flap timing
  assets/             faces, dishes, art
friend-test/          the temporary shared web app for the 30-day friend test
screenshots/          every screen, generated
tools/                the screenshot script
.claude/commands/     /new-screen, /check-spec, /port-feature
```

## Working together

1. Pull `main`, then make a branch: `design/<feature>-<thing>`.
2. Ask Claude Code for the change, or run `/new-screen <what you want>`.
3. Click through it at localhost:3000. Make sure the feature's `SPEC.md` matches, and refresh the screenshots.
4. Open a PR. The owner of that feature folder (see `CLAUDE.md`) reviews it and merges.
5. When you settle something, add a line to `DECISIONS.md`.

Design is done when every `SPEC.md` says **ready**. Use `/check-spec <feature>` to get one there.

## Demo controls

Add `?levels` to the address to see the held levels design. Settings has a Demo group: show the empty feed, start as a new person (onboarding), and reset everything. In the browser console, `menyou` is the running app (for example `menyou.go({ s: "level" })`).
