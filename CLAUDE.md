# MenYou design repo

MenYou is an iOS app for friends who cook. Post a dish, and friends leave voice reviews that pop out of your plate as talking chef heads. This repo is **phase 1: design**. It holds a clickable HTML prototype and a spec for every screen. Phase 2 ports the prototype to SwiftUI, and the backend (Supabase) comes last.

The prototype is the source of truth. If the prototype and a doc disagree, the prototype wins, and the doc gets fixed in the same PR.

## Read before you work

1. `DECISIONS.md`: settled product calls. Never undo one without the person asking.
2. `docs/product.md`: what the app is and the core loop.
3. `docs/style.md`: the visual rules. Every new screen follows them.
4. The `SPEC.md` of the feature you're touching.

## Code rules

- No comments in code. A short comment is OK only for a genuinely tricky part.
- The file and folder structure is the context. Put things where their name says they go, and name new files so their path explains them.
- One feature = one folder in `prototype/features/<feature>/`. It contains the feature's HTML screens, one JS file, and `SPEC.md`.
- Shared logic goes in `prototype/shared/`. Mock data goes in `prototype/data/*.json`; it is the data model, so name fields the way the real app should.
- No build step and no frameworks beyond the vendored Preact runtime. Plain ES modules.
- Keep the folders mirroring the future Swift packages: `features/feed` becomes `Features/Feed`.

## How the prototype works

- `prototype/app.js` lists every feature and every screen layer in draw order. A new screen must be added to `LAYERS`, and a new feature to `FEATURES`.
- Screens are HTML templates: `{{ name }}` fills a value, `<sc-if value="{{ flag }}">` shows a block, `<sc-for list="{{ items }}" as="item">` repeats a block, and `onClick="{{ fn }}"` binds a handler.
- `<chef-head of="{{ head }}" size="34">` draws every chef head and `<dish-card of="{{ dish }}">` every dish. Reuse them (`PARTS` in `app.js`); get a head from `ctx.headOf(who, talking)`.
- Each feature JS exports `{ methods, vals(ctx) }`. `methods` are added to the app, and `vals` returns the names its templates use. `ctx` comes from `shared/context.js`.
- State lives in one object (`shared/state.js`). Change it only with `setState`.
- The screen is a 390×844 phone (iPhone 15/16). Positions are absolute pixels inside that frame.

## Workflow

- Branch per feature: `design/<feature>-<thing>`, for example `design/feed-empty-state`.
- Every PR that changes behaviour also updates that feature's `SPEC.md`, and `DECISIONS.md` if a call was made.
- Before opening a PR, run the prototype, click through the screens you changed, and refresh their screenshots in `screenshots/`.
- Anything that can only be judged on a real phone (haptics, camera feel, audio timing, widgets) goes in `docs/decide-on-device.md` instead of blocking the design.

## Who owns what

- Kori: feed, dish, review, camera, shell
- Adil: restaurant, levels, friends, notifications, settings, voice, widgets, moderation

Owners review every PR that touches their folders.
