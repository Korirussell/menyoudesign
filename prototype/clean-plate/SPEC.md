# Clean plate (mockup)

Four ways to make a clean plate rare. Made on 2026-12-25 after Kori turned down all ten in `eat-more/`, and asked for a swat that does nothing, leftovers for one person, and a clean plate that's "a rare thing that everyone aims to do". **Nothing here is settled**, and the iPhone app waits for Kori's pick. Open `clean-plate.html`.

## The same in every version

- A chomp is one tap, and it takes your share off the plate. The food really disappears, so you can see how close it is.
- Friends still cough it all up when the dish comes into view, so you see it whole, then they eat it back down.
- Swat anybody, as often as you like. They fly off and come straight back. No note, no count, nothing changes, and only you see it.
- One bite takes one friend. Friends who haven't opened the app in 7 days don't count, and it needs 3 people besides the cook.
- A clean plate goes on the shelf of everyone who ate, for good, with everybody's bite in the rim. The shelf says how many tries it took.
- Going cold costs nothing. While it's hot you can see who hasn't eaten. Once it's cold the sleeping faces go away, so nobody gets blamed.

## The four

| Version | What makes it rare | Leftovers | What you win |
| --- | --- | --- | --- |
| Golden Plate (`golden.js`), Claude's pick | One dish a week turns gold, picked at random after it's posted. 24 hours. | Everybody who ate can send one box | A gold plate |
| The Race (`race.js`) | Every dish, 24 hours | The cook gets one box per dish | A plate in the cook's color |
| Pass the Box (`pass-the-box.js`) | One box has to reach everybody in 24 hours | You eat your bite and pick who's next. After 3 hours it goes back to the sender. | A plate everybody passed on |
| Potluck (`potluck.js`) | Everybody cooks once in a week, then you all eat | Your leftovers can fill one friend's spot a week | One plate for the group's week |

## Why Golden Plate

In The Race, how rare it is depends on the size of the group. If each friend has an 80% chance of eating in time (a guess), a cook with 3 friends gets a clean plate on about half of their dishes (0.8 x 0.8 x 0.8), and a cook with 6 friends on about a quarter. Golden Plate caps it at one a week for any group, and it asks for one extra note a week.

## Not shown

The 3 hour return in Pass the Box, the 7 day rule, and what happens in a week when nobody posts.

## Changes settled calls if picked

Swats become unlimited (today it's one per friend per dish, by the cook only). Golden Plate, leftovers and Pass the Box each add a note.
