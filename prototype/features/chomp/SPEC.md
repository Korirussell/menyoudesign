# Chomp

**Status:** draft · **Owner:** Kori (proposed) · **Files:** `chomp.js`, `chomp-view.js` (your own bite), `munch-view.js` and `muncher.html` (friends munching in the feed). The button is in `review/review-bar.html`, the bite marks in `shared/bites.js`

The app's like. One tap and your head takes a bite out of your friend's dish.

## Chomping

- **Chomp** is the big black button on friends' dishes, in the feed and on the dish screen. **Hold to review** and **Aa** sit next to it as outlines. You can't chomp your own.
- Double-tapping a friend's dish chomps it too. A single tap in the feed still opens it.
- Tap: your head swings in with its mouth open, bites with a crunch, chews twice while crumbs fall, and swings out. About 1.4 seconds.
- The bite mark stays for everyone. Each new chomp takes the next spot around the food (8 spots), so a popular dish gets eaten. In photo view the bites come out of the edge of the photo.
- One chomp per person per dish. The button then says "Chomped", and tapping it says "One chomp each · leave some for the others".
- Chomps are counted first: "3 chomps · 2 reviews". The dish screen shows who chomped, with their heads.
- A chomp is not a review: no streak, no XP, and no notification of its own.
- The cook finds out quietly on their widget (`widgets/SPEC.md`), plus one silent count 30 minutes after posting (`notifications/SPEC.md`).

## Caught munching

In the feed, friends who chomped a dish are still at it when you scroll up on them.

1. **Munching:** as a dish comes in from below, up to 4 heads chew on it at their bite marks and crumbs fall. More chomps, more crumbs.
2. **Caught:** when the middle of the dish passes about 60% of the way down the feed, they freeze with full cheeks and spit crumbs. About 0.6 seconds.
3. **Gone:** they run off to their side and leave their bite marks. Labels come back.

- A small pile of crumbs stays along the bottom of the dish, 9 crumbs per chomp up to 46, so you can tell a popular dish at a glance.
- The first dish in the feed is caught about 1.6 seconds after you open the app.
- Scroll well away and back up on it, and they're munching again.
- No sound and no haptic while scrolling.
- With Reduce Motion on, heads and falling crumbs are left out. The bite marks and the pile stay.
- Only in the feed. Widgets, clips and links show the bite marks alone.

## Stand-in

The food's edge is a rough oval per picture. The real app uses the cut-out's own outline.

## Decide on device

The haptic on the bite, the crunch volume, where exactly in the scroll they get caught, and whether it's still funny on the fortieth dish.

## On iPhone

- **The heart** in the middle of the bottom row is the chomp button: solid, in ink, without a face. Tap it or double-tap the plate for a chomp. The widget has the same heart. The app icon keeps its teeth.
- **One bite:** on a tap the heart squashes, pops and settles in about 1.1 seconds (`HeartBeat.swift`). A quarter of the way in it turns tomato, one scalloped bite goes from the upper right and a few crumbs fall. It stays red and bitten.
- **Your head** comes in from the side of the plate, takes your share and sits down.
- **The count:** next to it stands a small copy of your heart and the number: "3", or "3 of 6" on dishes with a `tableFor`. It is black before you eat and tomato and bitten after, with three bites if you devoured. VoiceOver still says "3 chomps" or "3 of 6 ate".
- **One Devour a day:** a tap is a chomp. Hold the heart and it grows and shakes under a "devour" tag. Let go and it loses three quick bites, down to about its left half, while your head slams into the middle of the plate, the table shakes, and it shouts "devour". You get one per day (4 AM to 4 AM, the server's `devourLeft`). It still takes only your own share. Slide off before letting go to change your mind. There is no nibble any more.
- **Devour used up:** the heart doesn't grow, a hold is a plain chomp, and it says "You used today's Devour". The same happens if the server answers that it saved a chomp, for example when you used it on another phone. While the server sends no `devourLeft`, a hold is a plain chomp without a word.
- **Mouth full:** after your chomp the mic glows mango for about 3 seconds. It is skipped if you already reviewed.
- **Shares:** on a new dish the food is cut into one share for each friend it's for (the server's `tableFor`), and a chomp takes that friend's whole share, from the outside in. There are only shares with 3 friends or more; a pair, and any dish from before the race, keeps the old bite marks. On a drink a share is a drop in the level, with the glass left see-through above it.
- **The full meal first:** a dish always arrives whole, whoever has eaten, with the friends who ate already in their seats. Nothing happens while you scroll. When it stops: the cook tells their story (by itself only the first time), the whole meal stays for 2.5 seconds with nothing moving over it (`savours` in `Feasting.swift`), then the friends who ate leave their seats and devour their own shares in the order they really ate, overlapping, about 3 seconds in all even with 9 friends. A Devour gets its slam. Each friend gives their share back (see Giving it back), so the dish ends whole, unless it's a clean plate.
- **Giving it back:** after their share each friend leans over the plate and throws up their own piece of the dish picture. It flies in up to 5 chunks (`GivenBack.swift`), each back to its exact place, and the hole closes when the last one lands. On a drink, drops fall into the glass and the level goes back up. Nothing thrown up leaves the plate or stains the cloth. It comes after every chomp, live ones and yours included. If nothing of theirs is missing, or the plate is clean, nobody throws up.
- **The last bite:** the food is back on the plate by then, so when the last friend has eaten, everyone takes one more bite together, the plate empties and then it shines.
- **Again:** scroll away and it stays as it is until it's off the screen. Come back and it starts from the full meal, without the story. Tap the plate to play it all again from the story.
- **Your chomp** takes your share right away, also during the story (which stops) or the pause; the others eat after it.
- **Away:** friends who haven't chomped or reviewed aren't shown, and neither are you. The others are seated without holes. "2 of 6 ate" says how many are still to come. When someone crashes in, they pop up at their seat.
- **Crash-ins:** a new chomp shows live while you watch. If the devouring hasn't finished, it joins it; otherwise it happens straight away. If several land at once they go one after another. A friend's chomp doesn't stop someone who's talking; your own does.
- **The count** at the bottom says "2 of 6 ate" ("2 of 6 sipped") on dishes with a `tableFor`.
- **The mess:** each friend leaves one kind of faint mess on the cloth (tooth marks, crumbs, a ring, fingerprints, a splat, oil or a fork print), next to their seat. It's always the same kind for the same person in a group. It shows while they eat, then fades out over 0.7 seconds as they sit, so the cloth is clean once everyone is sitting. Your own chomp works the same way. The whole table and the widget show the full meal without any mess, except clean plates, which look clean or gold. Stains stay off the dish name.
- **Swat:** flick a friend sideways and they spin off the table, then jump back in from the other side, take another bite and sit. Anyone can swat anyone who has eaten, on any dish, as often as they like. It's only on your screen and changes nothing. Tapping a friend who left no review swats them too; a tap on one who did still plays it. You can't swat yourself or the cook. VoiceOver has "Swat Ben" as an action. Friends on your own dish sit down like on any other dish. On your own dish the heart is faded, and tapping it says "That's your own food. Go eat it!".
- **Clean plate:** when the server says the plate is `clean` (or, on dishes from before the race, when everyone in the group except the cook has chomped, and that's at least 3 people), the line at the bottom says "clean plate · everyone chomped". Once everyone sits down and the cook's story is over, the food gives way to an empty, shiny plate. Tap it to play the meal again from the story.
- **The time:** when the last friend it's for has eaten, everyone sits and the plate shines, then a card takes the place of the dish's name and buttons for about 5 seconds: "eaten in", a giant "11 seconds" (minutes from 60 seconds up), then "This week's gold is 19 seconds. Ben got the first chomp." Tap it to put it away. It shows once per dish, and afterwards the line at the bottom says "eaten in 11 seconds" ("finished in" for a drink). Until the card has shown, that line keeps counting, so it doesn't give the time away. The time only ever comes from the server's `cleanIn`. When that's empty (over an hour, or no fair time) there is no card, only the clean plate and "clean plate · everyone chomped". There is no timer anywhere.
- **The gold plate:** if the dish is the group's `gold`, the clean plate spins three times, turns gold halfway, shouts "golden!" with a chime and gold crumbs, and the card says "fastest plate this week" and "The old best was 19 seconds. It stays gold until somebody beats it." After that it's a gold plate that says "golden plate" wherever it shows: the feed, the whole table and the widget. When another dish takes the gold, it goes back to a clean white plate.
- **Checking for news:** every 3 seconds only while the dish on screen was called less than 2 minutes ago (`calledAt`) and isn't clean yet. Otherwise every 30 seconds. The notification question waits until the race and its card are over.
- With Reduce Motion on, the heart goes straight to bitten or drained, heads move straight to their place and don't chew or sway, no crumbs fly, the table doesn't shake, and the plate changes to gold without spinning. After the pause the full meal fades to the eaten one and back to whole, and nobody throws up. A clean plate stays eaten.
- **Drinks are sipped, never bitten.** Each friend leans in beside the rim with a bendy straw in their hat's colour. It comes in from the side and stops at their lips, so no straw crosses anyone's eyes. Their cheeks are pulled in, with a few drops instead of crumbs. They sip in the order they really drank, overlapping, then let go and spit it back into the glass before they sit.
- **Sip or chug:** the button is the same heart as a glass: an outline, filled nearly to the top, with a gently moving surface and no straw. A sip sloshes it down to a low puddle and turns it tomato. Holding is the chug: three gulps, down to almost nothing. A tap or a double-tap is a sip. Holding is the chug, and it's the same once-a-day Devour. The kitchen gets them as chomp and devour. Each pull has a soft buzz and a slurp that follows the silent switch.
- **Drink words:** "3 sips", "Sipped", "Sam sipped, no words yet", "One sip each · leave some for the others", "all gone · everyone sipped". When a food would get the clean plate, a drink gets an empty glass that says "all gone". Tap it to bring the drink back.
- **Drink stains** are drips, rings and splashes in the drink's colour. They come and go the same way.
- With Reduce Motion on, sippers fade over to the glass and back, the same 4 stay there, and no drops fall. The straws fade where they are.
- Not built yet: the silent count 30 minutes after posting.

### One dish, several groups

- One bite counts in every group you share. The food is cut into a share for everybody who has to eat, across all of them.
- The plate shines when the first group finishes. Each group gets its own time card, one after the other, and its own golden plate.
