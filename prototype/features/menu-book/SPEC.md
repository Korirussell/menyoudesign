# Menu book

**Status:** draft · **Owner:** Kori · **Files:** `menu-book.html`, `recipe-card.html`, `recipe-ask.html`, `tell-sheet.html`, `shopping-sheet.html`, `menu-book.js`, `shared/recipe.js`

Every dish someone has posted, kept as searchable recipe cards. It's the part of MenYou that's useful with no friends around: "how did I make that?"

## The book

Opened from the menu book on any restaurant, yours or a friend's.

- Title "Your menu book" or "jennah's menu book", and how many dishes match.
- **Search:** "A dish, an ingredient, anything said". Every word must be found somewhere in the name, food, caption, recipe or order (voice transcripts too), steps, ingredients or tag.
- **All · Cooked · Takeout · Dorm hack** filters, which combine with search. Your own book adds **Saved** once you've saved something, and All includes saved dishes.
- **Most made:** up to 4 foods made more than once, "pasta × 12". Tap to search it, tap again to clear.
- Rows, newest first: the dish, its tag, "12th time making pasta · 6 days ago", and how it was made, with a mic if it was said out loud. A saved one says "from jennah · 2 weeks ago". Tap → recipe card.
- Nothing found: "Nothing in the book for that. Try an ingredient."

Going into a card and back keeps the search.

## Recipe card

An ink-edged index card. Also opened from the dish screen.

- The dish on its table, its tag, name, whose kitchen and when.
- The count in handwriting: "First time making pancakes", "12th time making pasta". Takeout says "having".
- **How it's made** (Dorm hack: "The hack", Takeout: "The order"): what the cook said, told by their head when you tap ▶. Every friend can read and hear it, reviewed or not. On your own, **Say it again** (or **Change** on an order) opens the sheet below.
- **What's in it:** the ingredients, with the amount if the cook said one.
- **Steps:** numbered and short. Not on order cards.
- **Shopping list:** see below. Not on order cards.
- **Edit** (top right, your own): every ingredient, amount and step becomes a field, with ✕ to remove and **+ Add an ingredient** and **+ Add a step**. **Done** drops empty rows.
- Until the cook has looked, a line says where it came from: "Written up from what you said" or "Guessed from the photo", with **Looks right**. Friends see "Written up from what jennah said · jennah hasn't checked". Editing anything counts as checking.
- **Save** (top right, friends' dishes only) keeps it in your book, **Saved ✓** takes it out.
- **See the dish and N reviews.**
- **The other 11 times:** the same food by the same person. Tap → that card.

## Asking for the recipe

- Once a dish of yours has its first review, or a friend asks, and it has no recipe, a box shows under it in the feed and on the dish screen: "jennah's review is in", "How did you make it?", **Tell them** and ✕. The question follows the tag: "What's the hack?", "Where's it from?".
- ✕ puts it away for that dish. The recipe card keeps a button with the same question. It never sends a notification. The feed shows this box on one dish at a time, the newest.
- **Tell them** opens a sheet. Cooked and Dorm hack: **Voice** (hold, up to 15 seconds) or **Type**, "We write it up as ingredients and steps." Takeout: **The place** and **Your order**, either one is enough, and "Next time": **Order again** or **Skip**.
- Saving with nothing in it: toast "Say it or type it first" or "Add the place or your order".

## Writing it up

- After **Save it** the recipe card opens, says "Writing it up" for a moment, then fills in the ingredients and steps for the cook to check.
- It only writes what was said. No amount said, no amount shown. It never makes one up.
- Ingredients already on the card stay. Amounts are added to them, and new ones go at the end.
- Your own words stay on the card above the steps, so a mistake is easy to spot.
- Saying it again writes the steps again. Saving the same words changes nothing, so edits aren't lost.

## Shopping list

- A sheet for one dish, yours or a friend's: "for Caramel Banana Croffle · only you see this".
- Tap a row to tick it off, ✕ to remove it, type to add something. **Copy what's left** copies the rows you haven't ticked.
- The button on the card then says "Shopping list · got 1 of 4".
- Changing it never changes the recipe card.

## Ask how they made it

- A friend's dish with no recipe has a button on the dish screen and on its card: **Ask how they made it** (Dorm hack: "Ask for the hack", Takeout: "Ask where it's from").
- One tap, once per dish. It then says "Asked ✓" and the toast says "mahdy sees it under the dish".
- The cook sees the same box as above, before any review too: "adil wants to know", or "adil and 2 more want to know". A new ask brings back a box they put away. It never buzzes.
- When they answer, you get a toast if you're in the app and a row in the bell list, "mahdy told you how they made it", which opens the card. That never buzzes either.

## Order again or skip

- On your own order card, "Next time": **Order again** or **Skip**. Tap again to clear it.
- Friends read "mahdy would order it again" or "mahdy says skip it" on the card, and "Where mahdy got it · order again ›" on the dish.
- Rows in the book show it too, and search finds "order again" and "skip".

## Saving a friend's dish

- Works before or after you review it.
- It points at the friend's dish, so their fixes show up, and it goes if they delete it or either of you blocks the other. Only you see what you saved.
- Saved dishes don't count in "12th time making pasta", Most made or your dish count. The You tab says "23 dishes · 2 saved".

## Rules

- The count is that person's dishes with the same food word, up to and including this one. Takeout and dorm hacks count too.
- Blocked people's books and reported dishes never show.

## Data

The same dishes as the feed, with `food`, `source`, `recipe` (kind, text, duration, `steps`, and `place` for takeout), `ingredients` (with an `amount`), `ingredientsChecked`, `recipeAskedBy` and `verdict` (`again`, `skip` or none), plus the dishes you saved and your own changes to each shopping list.

## Simulated here

The ingredient guess is a fixed list in `demo-lines.json`, with one wrong on purpose (Chocolate for the sesame crumble) so fixing it can be tried. The real guess has to be tested on messy real food before launch: dark rooms, sauces, mixed plates, takeout boxes. A wrong guess can matter to someone with an allergy, which is why it stays marked until the cook checks it.

The write-up is not real AI yet. A voice recipe records nothing: it comes out as one of three demo lines (pancakes, croffles, anything else) with ingredients and steps written by hand. A typed recipe is only split into sentences. Mahdy is the only friend who answers an ask, 5 seconds later, with a fixed recipe.
