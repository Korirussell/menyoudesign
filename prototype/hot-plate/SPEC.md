# Hot plate (mockup)

A game around swatting friends off your food, to give people a reason to come back. Kori asked for something with real stakes on 2026-12-24 and picked "Yes, mock it up". **Nothing here is settled**, and the iPhone app waits for it. Open `hot-plate.html`.

**Kori's reaction, 2026-12-24:** likes the plates. Doesn't like the sneaking or playing as the chomper: a chomp should be as simple as a like. Asked what the incentive to swat is. Don't build this version.

## Rules

- A plate stays hot for a day. Three curls of steam thin out one at a time as it cools. A drink has three ice cubes that melt.
- Everyone in the group chomping it makes a clean plate. Going cold costs nobody anything.
- The cook can swat each friend once per dish, by tapping or flicking a head while it's eating. Left alone, friends sit down after about 7 seconds.
- A swatted friend's chomp still counts. They get "Kori swatted you off the banana croffle. Sneak back?" and one more, bigger bite.
- With one friend left, the cook can save the last bite for them, with their name on a flag. Otherwise that friend gets "One chomp from clean, and it's you".
- A clean plate plays a short replay of every bite, swat and sneak, ready to send. Then it lands on the stack of everyone who ate.

## Playing it

- **You cooked** (`cook.js`): friends arrive in waves, "3 hours later" moves the day on.
- **A friend cooked** (`friend.js`): chomp, get swatted into the screen, tap the note, sneak back (`sneak.js`), then finish someone else's plate the next day.
- **Sneaking back:** hold to creep while the cook talks, let go when the cook goes quiet. Getting caught only sets you back. After two catches the cook stops looking.
- 7 or 3 people, food or a drink, and "See it go cold" are next to the phone.

## Claude's additions, not Kori's

- The hold and freeze part of sneaking back.
- Bites stay on a hot plate so you can see how close it is. In the approved feed, friends cough the food back up. Here you tap the plate to see it whole for a moment.
- Everyone who ate gets the plate, not only the cook.

## Open questions

- In a group of 3 one swat and two chomps finish a plate, so clean plates come easily. The 2026-12-23 decision needs at least 3 people besides the cook. This mockup ignores that to see how it feels.
- People who said no to their face in videos should show as doodles in the replay.
- How many swat notes a day are fun before people mute them.

## Stand-ins

- Friends, times and the cook on guard are scripted. In the app the cook isn't there live.
- "Send the video" only says what would happen.
