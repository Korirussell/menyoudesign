# Sunday Roast

**Status:** draft · **Owner:** Kori · **Files:** `sunday-roast.js` (played by `show`, see `show/SPEC.md`)

An awards show for one group, made every week from what they posted. About 25 seconds, and made to share. It's the one place the app says "roast".

## When

- Ready at noon on Sunday, before struggle meal night, covering the 7 days before it. One buzz: "The Sunday Roast is in". Its switch is "The Sunday Roast · noon on Sunday".
- It sits at the top of the feed, under the struggle meal night table, until the day ends at 4 am, one row per group. After that it stays on the group's sheet until the next one.
- A group needs 3 dishes in the week. With fewer there's no show and no buzz.

## The show

Your own chef hosts, so everyone in the group gets a copy hosted by themselves.

1. "the sunday roast" in handwriting. "croffle crew. the results are in."
2. **Most chomped:** the dish with the most chomps.
3. **Roast of the week:** the friend's review that got the most back, then its comebacks, up to 3 lines. Each person says their own line.
4. **Crime of the week:** the dish with the fewest chomps, at least a day old. "zero chomps. it knows what it did."
5. **Loudest chef:** who left the most reviews. Their head, big. Skipped if nobody left 2.
6. "new week. new crimes. go cook."

One dish never wins two awards. The jokes are about the food, never about the person or about who didn't post.

## Faces

The place for the clip rule is `sunday-<group id>`, so an okay for the whole group covers it every week. Someone who's left out of clips has their dishes left out too. Dishes posted to another group never show.

## Simulated here

The demo doesn't start on a Sunday. Settings → Demo → "Make it Sunday" puts it in the feed. Friends' reviews play as gibberish, like in clips.

## On iPhone: golden plate of the week

- On Sunday the app asks the server for the `week`. If there's anything to show, a full screen opens by itself once, as soon as nothing else is going on. After that, "The week's plates" on the You screen plays it again until the day is over.
- **The replay:** "golden plate of the week" on the cook's cloth. The group's fastest plate plays back from the real bite times, 1.6 times as fast, and never longer than about 11 seconds. Then it spins to gold and the time card says "eaten in 11 seconds. You cooked it. Nobody has beaten it all week." Skip goes on to the awards.
- **And also:** a card for each award, in the winner's cloth: "first bite", "most devoured" and "comeback plate". They pop in one after another. An award with no winner is left out, and so is one won by somebody you hid or who left. With no awards the replay ends with Done.
- With no gold plate the replay is skipped and the awards are called "this week". With nothing at all, nothing opens.
- "See your own stats" goes to your stats on the You screen.
- While the server doesn't know `week`, nothing opens and nothing is said.

### More than one group

Each group with something to show gets its own replay and awards, one after the other, with its name on top. You has a row to watch each one again.
