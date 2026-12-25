# Onboarding

**Status:** draft · **Owner:** Kori (proposed) · **Files:** `welcome.html`, `birthday.html`, `too-young.html`, `name.html`, `face.html`, `open.html`, `invite.html`, `teach-voice.html`, `sounds-sheet.html`, `onboarding.js` (the birthday boxes are in `shared/birthday-fields.html`, the age check in `shared/birthday-check.html`, the camera view in `shared/selfie-view.html`, the block in `shared/age-block.js`)

From first open to your own head talking in **about 30 seconds**: birthday, then face. Your head talks in the house voice. Then you can send that head to your group chat and snap your first dish. Notifications aren't asked for here.

| Step | Target |
|---|---|
| Welcome, with the talking head | 5 sec |
| Birthday, Continue with Apple | 8 sec |
| Your face | 13 sec |
| Your head talks | by 30 sec |

## Welcome

- Just MenYou in handwriting and a plate. A head pops out of it and says "ok who hurt these pancakes?? 10/10!" with its hat flying off. About 3 seconds, by itself, with nothing to tap yet. The words are in a bubble too, for phones on silent.
- Then two more heads pop up, with "Post what you eat. Friends pop out of the plate." **Get started** starts the clock.
- Tapping the plate skips the demo, and plays it again once it's over.

## Birthday

- "When's your birthday?" with empty month, day and year boxes that jump to the next one. It comes before Apple sign-in, so nothing is collected from someone too young. It doesn't hint at an age.
- **Next** shows the age we worked out, big: "April 17, 2005 · 21 years old", titled "Did we get that right?" Everyone sees this, whatever their age. **Fix my birthday** goes back.
- **Yes, continue with Apple.** Apple gives us the first name, so nothing more has to be typed. "By continuing you agree to the community rules and privacy." Both open as toasts for now.
- Not a real date: toast "Check that date".
- **Under 16**, after that yes: "You can't join MenYou right now. We didn't make an account, and we didn't keep your birthday or anything else about you." There's no way back from here, and opening the app again on that phone lands here too, so nobody can try another birthday. We keep one thing: that this phone is blocked.
- Only the answer (16 or older) is kept, not the date.

## Your restaurant's name

Not a step. You start as "<First name>'s Kitchen", from the name Apple gives us, and rename it whenever you like: **Rename** on your own restaurant, or **Restaurant name** in settings. Both open this screen:

- A storefront with your name over the door, updating as you type.
- Prefilled with the name you have. Four ideas as chips (Kitchen, Diner, Midnight Snacks, Table). Up to 24 characters.
- Empty name: toast "Give your restaurant a name".
- The button says **Save**.

## Snap your face

- "Now your face": the front camera with an oval guide. "Live camera only, so it's really you." There is no photo library button anywhere, so nobody can upload someone else.
- One press of the shutter for each picture: "normal face" (1 of 2), then "yell at the food!" (2 of 2), with a plate of pancakes sliding in under your chin. Nothing is taken by itself, so people get ready first. These are the two frames the mouth flaps between.
- Then "hello, chef": your head pops in with a hat in a random launch colour (`levels.json`). "You got the Matcha hat. Change it any time in your closet." No choice to make here. **Keep it** or **Retake**.
- **I'm in public** skips the camera: "hello, doodle", an ink face you use for now. Your real face is one tap away in settings, and a row under Waiting on you says "Your chef is still a doodle · snap your face when nobody's looking" until you do.
- **Camera not working?** or camera permission refused: "The camera is off" with **Open Settings** and **Be a doodle for now**.
- Opens again from **Your face** in settings, still live camera only, where you can also pick a hat.

## Your head talks

- "open for business", confetti, your storefront, and your head pops up and says "welcome to <restaurant>! pull up a chair." in the house voice by itself. **Say it again** replays it.
- "Open in 31 seconds. Rename your kitchen any time." The time shows if it took 60 seconds or less.
- **Send it to the group chat:** the video is made while your head talks, so one tap opens the share sheet with the clip, "come eat with me on MenYou" and your group link. It looks like the review clips (`share/SPEC.md`), with your restaurant on the sign.
- **Next: snap what you're eating** goes straight to the camera. After posting, **Send it to the group chat** texts the dish's Review my plate link, where friends can chomp it or review it without the app.
- **Not eating? Start a clip with an old photo** opens a clip that a friend finishes (`start-clip/SPEC.md`). **Skip** goes to Bring your friends.

## Coming from a group link

- The welcome screen adds "jennah sent you a group link". Sign-up is the same.
- Then the feed says "Waiting at the door · Someone in jennah's group lets you in." The pancake is there to review meanwhile.
- Once someone okays you, everyone's dishes and the group streak appear.

## After

- **Bring your friends:** your group link with Copy, **Scan a code**, **Show my code** (see `friends/SPEC.md`), and **Find friends in my contacts**. The contacts permission is only asked when that is tapped. The button says **Later** until you've added someone, then **Open my feed**.
- Help with the widget comes after your first dish or your first group, not here (`widgets/SPEC.md`).
- With no friends yet, the feed starts with "What are you eating? Snap it and send it to your group chat." **Snap it**, **Text my group link**. The founders' welcome dish is under it. See `feed/SPEC.md`.

## Teach your chef to talk (saved for later, behind `?later`)

The first version uses the house voice for everyone. This is kept for when people ask for their own.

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

- Start it from settings → Demo → **Start as a new person**, or **Start from a group link** (jennah lets you in after 5 seconds). **Reset the demo** brings everything back.
- The blocked screen has two small demo links: **End demo** goes back to the app and leaves the block on, so starting as a new person lands on it again. **Clear the block** removes it. So does **Reset the demo**.
- In a browser it uses your real camera and microphone if you allow them. The face is cut to an oval, kept only in the page, and gone on reload. Without a camera it uses Kori's face, and without a microphone a synthesized sound.

## Data

Per user: restaurant name, two face images (closed and open mouth), hat, 3 short audio clips (one per sound, later), pitch 1–8, speed 1–8.

## Open questions

- **Age rules need a proper legal check before launch.** 16 clears the US line of 13 for collecting data from children (COPPA) and the highest line in Europe, but Texas, Utah, Louisiana and California have passed app store age laws (2026 and 2027, check where each one stands) that expect apps to read the age the store sends. Apple's Declared Age Range may replace or back up our birthday screen.
- The real block has to survive deleting the app, so it belongs in the iPhone Keychain.
- The terms page.
- Whose heads are on the welcome screen in the real app. They need to say yes.

## Decide on device

See `docs/decide-on-device.md`: face cut-out, spotting an open mouth, blocking photos of photos, mic permission timing, noisy kitchens.

## On iPhone

- **Joining is a walk across tablecloths:** mango for the code, matcha for the rules, pink for your name, sky for your face. Your chef then lands on a plate, on the cloth of the hat you pick, and the cloth changes as you try hats. What you type goes on a taped paper slip, and so do the rules.
- The guide is a head outline with ears: "Your whole head in the outline, hair and ears too."
- Each head is cut out along its real outline, without neck, shoulders or background. Hair past the jaw stays, trimmed round at the chin.
- The two pictures are levelled and lined up by the eyes, so the head doesn't jump when the mouth opens. The open mouth sits where the head splits to talk. The hair above the hat line is rounded off, since the hat covers it, so the face fills the sticker and stays readable at 24 points.
- If the phone can't find your head, it asks once: "Couldn't see your whole head. Face the light, fit it in the outline and snap again." If it misses again, you get the old oval, so nobody gets stuck.
- **Snap your face again** is under your head in the You tab. Faces saved before this stay oval until that person snaps again.
- **A full group stops you at the code screen:** "That group is full". A group has 8 seats.
- **Joining twice makes one person.** The app picks a random join ID the first time you tap **That's my chef** and keeps it in the keychain until your chef key is saved. If the answer gets lost, or you force quit, trying again finds the same person and keeps your newest name, hat and face. A half-done join also gets past the full-group check, because one of the 8 seats may be yours. The ID can fetch your chef key, so it's never logged.
- **Teach your chef to talk** comes right after your face, once your chef is saved. Hold ba, ki and mo and say each one once. Each plays back as you let go, and after the third your chef says "welcome in! table for one?" with them. Tap a sound to hear it, hold it to redo it. **Skip, use the house voice** is always there. The mic question comes when you first hold a sound. While the server doesn't know about sounds, this step isn't there. See `voice/SPEC.md`.
- **Before joining** you read what's saved, who sees it and the rules, then tick two boxes: "I'm 18 or older" and "I agree to the test's rules". The page scrolls and **Next: your name** stays at the bottom, grey until both are ticked. Kori's email and the privacy page are linked there and in the You tab.

### Without a group code

- Before anything shows, the app asks the server whether it signs people up without codes. If not, the code screen stays. It remembers a yes for a day.
- Welcome → the rules and both ticks → name and username → face and hat → the feed.
- The username is checked when you leave its box, before your face. If somebody has it, the line under the box says so and you stay there. It's checked again at the very end; if somebody took it meanwhile, you're back on the name screen with your face kept. No connection, or too many checks, never stops you here.
- People already in pick a username the next time they open the app. You can change it in You.
