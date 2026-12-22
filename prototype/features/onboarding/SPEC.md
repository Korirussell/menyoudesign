# Onboarding

**Status:** draft · **Owner:** Kori (proposed) · **Files:** `welcome.html`, `name.html`, `face.html`, `teach-voice.html`, `open.html`, `invite.html`, `add-widget.html`, `onboarding.js`

From first open to your own head talking in **under 60 seconds**. Three steps: restaurant name, face, sounds. Friends and the widget come after the head has talked, and both can be skipped. No first dish is needed.

| Step | Target |
|---|---|
| Welcome, Continue with Apple | 5 sec |
| 1 · Name | 5 sec |
| 2 · Face and hat | 15 sec |
| 3 · Eight sounds | 25 sec |
| Your head talks | by 50 sec |

## Welcome

- MenYou in handwriting, friends' heads popping out of a plate, "Post what you cook. Friends pop out of the plate."
- **Continue with Apple** starts the clock. Apple gives us the first name, so nothing has to be typed.
- "By continuing you agree to the community rules and privacy." Both open as toasts for now.

## 1 · Name your restaurant

- A storefront with your name over the door, updating as you type.
- Prefilled "<First name>'s Kitchen". Four ideas as chips (Kitchen, Diner, Midnight Snacks, Table). Up to 24 characters.
- Empty name: toast "Give your restaurant a name".
- Opens again from **Restaurant name** in settings, where the button says **Save**.

## 2 · Snap your face

- The front camera with an oval guide. "Live camera only, so every chef is really them." There is no photo library button anywhere, so nobody can upload someone else.
- One tap on the shutter takes both pictures: "mouth closed", then "now say ahh!". These are the two frames the mouth flaps between.
- Then "hello, chef": your head pops in with a hat. **Pick a hat** from the free hats (`levels.json`). **Next: teach it to talk** or **Snap it again**.
- **Camera not working?** or camera permission refused: "The camera is off" with **Open Settings** and **Use a drawn face for now** (an ink face with an open and a closed mouth).
- Opens again from **Your face** in settings, still live camera only, where the button says **Keep this face**.

## 3 · Teach your chef to talk

- Top bar: back, "Teach your chef to talk", "3 of 3" ("N of 8" when opened from the voice settings).
- Your chef head with a bubble: "teach me to talk!", then "say “mo”" while you hold a sound, then the sample line when you hear it back.
- "Hold a sound and say it once. Your chef strings them together into your own gibberish for typed reviews, captions and your greeting."
- 8 sound tiles in a 4×2 grid: ba, ki, mo, pe, nu, ta, ri, so. Dashed and grey until recorded ("hold"), black while recording ("● listening"), ink outline once recorded ("✓ got it").
- Hold a tile to record, release to stop (it stops by itself after 1.5 seconds). The clip is trimmed of silence and played back at once. Holding a recorded tile records it again.
- **Hear my gibberish** says "hi! welcome to my kitchen, you have to try the croffle" in what you've recorded so far (missing sounds use the house voice). Toast "Record a sound first" if none.
- Bottom: **Done · let it talk** when all 8 are recorded, otherwise **Skip · use the house gibberish**. "Your sounds are only used for your chef. Never sold or used for training."
- Opened from **Re-record my sounds** it goes back to the voice settings instead, with a toast.

## Your head talks

- "open for business", confetti, your storefront, and your head pops up and says "welcome to <restaurant>! pull up a chair." in your gibberish by itself. **Say it again** replays it.
- "Open in 41 seconds." shows if it took 60 seconds or less.
- **Next: bring your friends** or **Go straight to my feed**.

## After

- **Bring your friends:** your invite link with Copy, and **Find friends in my contacts**. The contacts permission is only asked when that is tapped. The button says **Later** until you've added someone, then **Next**.
- **Put it on your home screen:** a preview of the widget and the 3 taps to add it. **Got it · open my feed**.
- You land in a feed with the founders' welcome dish. See `feed/SPEC.md`.

## Demo only

- Start it from settings → Demo → **Start as a new person**. **Reset the demo** brings everything back.
- In a browser it uses your real camera and microphone if you allow them. The face is cut to an oval, kept only in the page, and gone on reload. Without a camera it uses Kori's face, and without a microphone a synthesized sound.

## Data

Per user: restaurant name, two face images (closed and open mouth), hat, 8 short audio clips (one per sound), pitch 1–8, speed 1–8.

## Open questions

- When to ask for notifications. Proposed: after your first post or first review, never during onboarding.
- Minimum age and the terms page.
- Whose heads are on the welcome screen in the real app. They need to say yes.

## Decide on device

See `docs/decide-on-device.md`: face cut-out, spotting an open mouth, blocking photos of photos, mic permission timing, noisy kitchens.
