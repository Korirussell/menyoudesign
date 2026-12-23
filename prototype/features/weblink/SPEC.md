# Review my plate

**Status:** draft · **Owner:** Kori (proposed) · **Files:** `link-sheet.html`, `web-page.html`, `no-thanks-sheet.html`, `weblink.js` (the story picture is drawn in `shared/plate-card.js`, the word filter is `shared/word-check.js`, the age step is `shared/age-gate.js`)

A link for one of your dishes. Anyone who taps it can chomp it or type a review, with no app and no sign-up. With their real face, it opens the mini app (`mini-app/SPEC.md`).

## Sharing it (the cook)

- **Review my plate · share the link** is on your own dish and on the last posting screen. With no friends yet, that screen has **Send it to the group chat** and **Put it on my story**.
- The sheet shows the story picture: "review my plate" in handwriting, the dish, your head, and a dashed spot for the link sticker. "Slurs and anything about bodies or eating never reach you. You okay the rest."
- **Put it on my story** copies the link and opens the share sheet with the picture. Instagram only makes links tappable with its own link sticker, so you add that yourself.
- **Text a group chat** opens Messages. **Copy the link** and **See what they'll see** are there too.
- **Friends on the page:** every friend who reviewed, and how they show: a doodle, their real face, or left out (`clip-okay/SPEC.md`). Sending the link asks the doodled ones.
- The address is menyou.app/r/ and 12 random letters and numbers, so nobody can guess it. "Works for 7 days." Once sent, **Turn it off now**. That code never works again.

## The page (whoever taps it)

- "Review kori's plate", the dish, the caption, and the reviews that may be there, each playable.
- **Chomp it** works at once, with a doodle head and no age step, because a chomp says nothing.
- A box for up to 80 characters, "hype it, roast it, or just say it", three starters to tap, and **Send**. A name box shows up once they type, and it's optional.
- **Use my real face** opens the mini app.
- **Age first:** Send asks for a birthday before anything leaves the phone, then "Did we get that right?". Under 16 can look and chomp, and can't send. We keep the answer, not the date.
- "kori okays it first, and might put it in a clip with a doodle head." They read this before they send.
- **Sent:** their doodle pops out of the plate and says it, for them only. "It goes on the plate once kori okays it. One review per phone." **Get my own plate reviewed** goes to the App Store.
- One review and one chomp per phone for each dish. Coming back to the link shows the sent screen.

## The word filter

- It checks the line and the name before they're sent. Four things are stopped: slurs and threats, somebody's body, how much somebody eats, and links, phone numbers or usernames.
- The sender sees why, in one line under the box, and can fix it: "That sounds like it's about how much somebody eats. Keep it about the food."
- It reads through capitals, spaced-out letters and number swaps ("e4ting").
- Teasing the food always passes: "duck fat fries", "gordon would cry", "who hurt you".
- The same check runs again when it arrives. The cook only sees a count: "The word filter stopped 1". Never the words.

## Back in the app

- Reviews wait for the cook. One row under Waiting on you: "priya and 2 more reviewed your Hot Honey Pancakes", **Look**. However many come in, it's one buzz per dish.
- On the dish, a box says "3 reviews from your link · Only you can see these until you okay them." Tap one to hear it, then **Okay** or ✕. There's no okay-all, so each one gets read.
- ✕ asks "Not on your plate?": **Just remove it**, or **Report dev and block that phone**. A blocked phone can't review any of your dishes. They aren't told either way. **Turn the whole link off** is there too.
- Until then a review is not in the count, on the plate, on the widget or on the web page. After that it's a normal review, and the cook can still **Remove** it.
- It doesn't count for streaks.
- Chomps need no okay, because there's nothing in them to check.

## Stand-ins

- The page opens inside the phone frame. **End demo** goes back, and **review it from another phone** starts a new visitor.
- After you send a link the first time, reviews arrive by themselves a few seconds later, and the filter stops one.
- `data/blocked-words.json` is a small sample to show how it feels, with the word "slur" in place of real ones. The real list lives on the server, covers more languages and is never in this repo.
- Messages and the App Store are toasts. The story picture is real.

## Open questions

- Word lists miss things and stop harmless ones. The server should also use a moderation service, and somebody has to read reports within a day.
- "One per phone" can be beaten by a private browser window. A limit per link covers the rest.
- Reviews from friends inside the app aren't filtered. You can report and block there. Should they be?
- Age rules for people typing without an account need the legal check too.
- How long to keep reviews the cook never answered.
