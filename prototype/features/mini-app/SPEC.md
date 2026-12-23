# Mini app

**Status:** design only, can't be built before the iPhone app · **Owner:** Kori (proposed) · **Files:** `open-card.html`, `mini-app.html`, `mini-app.js` (camera view in `shared/selfie-view.html`, age step in `shared/age-gate.html`)

Someone without MenYou taps a dish link and answers with their real head, in under a minute, with no App Store and no account. Apple calls this an App Clip: a small piece of the iPhone app that opens from a link.

## The steps

1. **The card.** Tapping the link in Messages slides up Apple's own card: the dish, "Review kori's Hot Honey Pancakes", **Open**. **Use the web page** is the way out.
2. **The plate.** "kori made Hot Honey Pancakes", the dish and its reviews. **Chomp it** or **Say something**.
3. **Birthday,** the first time they say something. Same rules as the web page.
4. **Now your face:** the same two pictures as sign-up, live camera only. **Be a doodle** skips it.
5. **Say it to the plate:** hold to talk for up to 20 seconds, or **Aa** to type. Three starters.
6. **Good to go?** Their head pops out of the plate and says it. A name, **Send to kori** or **Do it again**.
7. **Sent.** "Keep this chef? Your face and your hat come with you." **Get MenYou** or **Done**.

## Rules

- The same safety as the web page: the word filter, one per phone, age first, and the cook okays it. A spoken review is checked on its transcript.
- **"kori can put my real face in a clip"** is off to begin with. Off means a doodle in clips. The cook still sees the real face in the app.
- Phones that can't open it, and Android, get the web page.

## Answering a started clip

`openMiniApp(post, { onAnswer })` is for "Text it to someone without MenYou" (`start-clip/SPEC.md`). The plate has one button, **Answer with my face**, there's no web page and no chomp, and sending says yes to that clip, because answering is what the clip is for. It hands back `{ who, kind, text, dur, recording }`.

## Stand-ins

- Opening it from Instagram isn't shown, because we don't know yet that it works.
- With no camera it uses jennah's face. The transcript of a spoken review is a written line.

## Decide on device

See `docs/decide-on-device.md`: where the card shows up, the size limit, camera and mic questions, and carrying the face into the full app.
