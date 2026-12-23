# Onboarding

**Status:** draft · **Owner:** Kori (proposed) · **Files:** `welcome.html`, `birthday.html`, `too-young.html`, `name.html`, `face.html`, `open.html`, `invite.html`, `add-widget.html`, `teach-voice.html`, `sounds-sheet.html`, `onboarding.js` (the birthday boxes are in `shared/birthday-fields.html`, the camera view in `shared/selfie-view.html`, the block in `shared/age-block.js`)

From first open to your own head talking in **about 30 seconds**: birthday, restaurant name, face. Your head talks in the house voice at first. You record your own sounds later, after your first voice review. Friends and the widget come after the head has talked, and both can be skipped. No first dish is needed, and notifications aren't asked for here.

| Step | Target |
|---|---|
| Welcome, with the talking head | 5 sec |
| Birthday, Continue with Apple | 8 sec |
| 1 · Name | 5 sec |
| 2 · Face | 13 sec |
| Your head talks | by 35 sec |

## Welcome

- Just MenYou in handwriting and a plate. A head pops out of it and says "ok wait, the crunch on this?? 10/10!" with its hat flying off. About 3 seconds, by itself, with nothing to tap yet. The words are in a bubble too, for phones on silent.
- Then two more heads pop up, with "Post what you eat. Friends pop out of the plate." **Get started** starts the clock.
- Tapping the plate skips the demo, and plays it again once it's over.

## Birthday

- "When's your birthday?" with empty month, day and year boxes that jump to the next one. It comes before Apple sign-in, so nothing is collected from someone too young. It doesn't hint at an age.
- **Continue with Apple.** Apple gives us the first name, so nothing more has to be typed. "By continuing you agree to the community rules and privacy." Both open as toasts for now.
- Not a real date: toast "Check that date".
- **Under 13:** "You can't join MenYou right now. We didn't make an account, and we didn't keep your birthday or anything else about you." There's no way back from here, and opening the app again on that phone lands here too, so nobody can try another birthday. We keep one thing: that this phone is blocked.
- Only the answer (13 or older) is kept, not the date.

## 1 · Name your restaurant

- A storefront with your name over the door, updating as you type.
- Prefilled "<First name>'s Kitchen". Four ideas as chips (Kitchen, Diner, Midnight Snacks, Table). Up to 24 characters.
- Empty name: toast "Give your restaurant a name".
- Opens again from **Restaurant name** in settings, where the button says **Save**.

## 2 · Snap your face

- The front camera with an oval guide. "Live camera only, so every chef is really them." There is no photo library button anywhere, so nobody can upload someone else.
- One press of the shutter for each picture: "mouth closed" (1 of 2), then "now say ahh!" (2 of 2). Nothing is taken by itself, so people get ready first. These are the two frames the mouth flaps between.
- Then "hello, chef": your head pops in with a hat in a random launch colour (`levels.json`). "You got the Matcha hat. Change it any time in your closet." No choice to make here. **Open my restaurant** or **Snap it again**.
- **Camera not working?** or camera permission refused: "The camera is off" with **Open Settings** and **Use a drawn face for now** (an ink face with an open and a closed mouth).
- Opens again from **Your face** in settings, still live camera only, where you can also pick a hat and the button says **Keep this face**.

## Your head talks

- "open for business", confetti, your storefront, and your head pops up and says "welcome to <restaurant>! pull up a chair." in the house voice by itself. **Say it again** replays it.
- "Open in 31 seconds. This is the house voice. You can teach it yours after your first voice review." The time shows if it took 60 seconds or less.
- **Next: bring your friends** or **Go straight to my feed**.

## After

- **Bring your friends:** your invite link with Copy, **Scan a code**, **Show my code** (see `friends/SPEC.md`), and **Find friends in my contacts**. The contacts permission is only asked when that is tapped. The button says **Later** until you've added someone, then **Next**.
- **Put it on your home screen:** a preview of the small widget and the 3 taps to add it. **Got it · open my feed**.
- You land in a feed with the founders' welcome dish. See `feed/SPEC.md`.

## Teach your chef to talk (later)

- A moment after your first **voice** review, a sheet asks "Want typed reviews to sound like you too? Record 3 sounds, about 10 seconds." **Record 3 sounds** or **Not now**. It asks once. It waits for the next voice review if you've moved on to another screen or sheet.
- Also opens from **Re-record my sounds** in the voice settings, and **Record my own** in the type sheet.
- Top bar: back, "Teach your chef to talk", "N of 3".
- Your chef head with a bubble: "teach me to talk!", then "say “ki”" while you hold a sound, then the sample line when you hear it back.
- "Hold a sound and say it once. Your chef mixes the 3 into your own gibberish for typed reviews, captions and your greeting."
- 3 big sound tiles: ba, ki, mo. Dashed and grey until recorded ("hold"), black while recording ("● listening"), ink outline once recorded ("✓ got it").
- Hold a tile to record, release to stop (it stops by itself after 1.5 seconds). The clip is trimmed of silence and played back at once. Holding a recorded tile records it again.
- **Hear my gibberish** says "hi! welcome to my kitchen, you have to try the croffle" in what you've recorded so far. Toast "Record a sound first" if none.
- Bottom: **Done** when all 3 are recorded, otherwise **Skip · use the house voice**. From the type sheet they say **Done · back to my review** and **Not now · use the house voice**, and bring you back to it. "Your sounds are only used for your chef. Never sold or used for training."

## Demo only

- Start it from settings → Demo → **Start as a new person**. **Reset the demo** brings everything back.
- The blocked screen has two small demo links: **End demo** goes back to the app and leaves the block on, so starting as a new person lands on it again. **Clear the block** removes it. So does **Reset the demo**.
- In a browser it uses your real camera and microphone if you allow them. The face is cut to an oval, kept only in the page, and gone on reload. Without a camera it uses Kori's face, and without a microphone a synthesized sound.

## Data

Per user: restaurant name, two face images (closed and open mouth), hat, 3 short audio clips (one per sound), pitch 1–8, speed 1–8.

## Open questions

- **Age rules need a proper legal check before launch.** 13 is the US line for collecting data from children (COPPA). Some countries set it higher, and Texas, Utah, Louisiana and California have passed app store age laws (2026 and 2027, check where each one stands) that expect apps to read the age the store sends. Apple's Declared Age Range may replace or back up our birthday screen.
- An adult who mistypes the year gets blocked too. The real app needs a way to fix that, such as writing to support.
- The real block has to survive deleting the app, so it belongs in the iPhone Keychain.
- The terms page.
- Whose heads are on the welcome screen in the real app. They need to say yes.

## Decide on device

See `docs/decide-on-device.md`: face cut-out, spotting an open mouth, blocking photos of photos, mic permission timing, noisy kitchens.
