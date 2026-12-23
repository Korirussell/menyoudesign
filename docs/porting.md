# Phase 2: porting to SwiftUI

Start this only when every `SPEC.md` is marked **ready**. It's done on a Mac with Claude Code.

## Setup

1. Create `ios/` in this repo (or a new app repo that has this one as a folder) with an Xcode project, iOS 17+, SwiftUI.
2. One Swift package per feature folder: `prototype/features/feed` → `ios/Packages/Features/Feed`. `prototype/shared` → `ios/Packages/Core`.
3. Copy `prototype/assets` into the asset catalog with the same names.
4. Turn `prototype/data/*.json` into Swift model types in `Core/Models`. Each feature gets a `MockBackend` that reads that same JSON, so the app runs fully before Supabase exists.

## Prompt per feature

Port one feature per branch (`port/<feature>`), in this order: shell, feed, dish, review, camera, restaurant, levels, friends, notifications, settings, voice, moderation, widgets, chomp, comeback, share. Skip the held parts of levels.

> Read CLAUDE.md, DECISIONS.md, docs/style.md and docs/data-model.md. Port `prototype/features/<feature>` to SwiftUI in `ios/Packages/Features/<Feature>`. Match the HTML screens pixel for pixel at 390×844 and match every behaviour in its SPEC.md, including every state. Use the mock backend. Follow the code rules in CLAUDE.md. When done, list anything in the spec you couldn't match.

Then compare the simulator against `screenshots/` side by side, and fix the differences before merging.

## What changes in the port

- Mouth flap: same timing (`prototype/runtime/talk.js`), driven by the audio level of the real recording when one exists.
- Voice: `AVSpeechSynthesizer.write` into `AVAudioEngine` with time-pitch and EQ for presets and sliders.
- Recording: real microphone, the same 2–20 second limits, slide left to cancel.
- Camera: real capture and subject cut-out (Vision `VNGenerateForegroundInstanceMaskRequest`).
- Widgets: WidgetKit targets for the one widget, in three sizes, in `features/widgets`.
- Everything in `docs/decide-on-device.md` gets decided during the port.

## After the port

Swap each `MockBackend` for a `LiveBackend` on Supabase, using `docs/data-model.md` for the tables.

## Where the iPhone app is

The app lives in `ios/`, one folder per feature in `ios/MenYou/Features`, with shared code in `ios/MenYou/Core`. Where it differs from the prototype, the feature's `SPEC.md` has an "On iPhone" part.

- Launch with `-sample` for made-up friends and no network, and add `-joined` to skip signing up. The UI tests in `ios/MenYouUITests` use both.
- Fields the live kitchen doesn't send yet are optional, and what needs them stays hidden.
- The widget is its own target in `ios/MenYouWidget`. It borrows files from `ios/MenYou/Core`, so a new file it needs has to be ticked for the MenYouWidget target too.
- The app and widget read one chef key through the keychain group `com.korirussell.menyou.shared`.
- Pop-up messages sit under the title, never on it.
