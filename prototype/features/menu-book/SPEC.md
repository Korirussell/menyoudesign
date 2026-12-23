# Menu book

> **Parked behind `?later`** since 2026-12-23: the book, recipes, saving, asking and the recipe box. Still on: the Takeout and Dining hall card and its sheet, which feed the list in `spots/SPEC.md`. Any other link to a card opens the dish.

**Status:** draft · **Owner:** Kori · **Files:** `menu-book.html`, `recipe-card.html`, `recipe-ask.html`, `tell-sheet.html`, `shopping-sheet.html` (parked), `menu-book.js`, `shared/recipe.js`

Every dish someone has posted, kept as searchable recipe cards. It's the part of MenYou that's useful with no friends around: "how did I make that?"

## The book

Opened from the menu book on any restaurant, yours or a friend's.

- Title "Your menu book" or "jennah's menu book", and how many dishes match.
- **Search:** "A dish, an ingredient, anything said". Every word must be found somewhere in the name, food, caption, recipe or order (voice transcripts too), ingredients or tag.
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
- **What's in it:** the ingredients.
- **Edit** (top right, your own): every ingredient becomes a field, with ✕ to remove and **+ Add an ingredient**. **Done** drops empty rows.
- A guess says "Guessed from the photo" with **Looks right** on yours, and "Guessed from the photo · mahdy hasn't checked" on a friend's. Editing anything counts as checking.
- **Save** (top right, friends' dishes only) keeps it in your book, **Saved ✓** takes it out.
- **See the dish and N reviews.**
- **The other 11 times:** the same food by the same person. Tap → that card.

## Asking for the recipe

- Once a dish of yours has its first review, or a friend asks, and it has no recipe, a box shows under it in the feed and on the dish screen: "jennah's review is in", "How did you make it?", **Tell them** and ✕. The question follows the tag: "What's the hack?", "Where's it from?".
- ✕ puts it away for that dish. The recipe card keeps a button with the same question. The feed shows this box on one dish at a time, the newest.
- **Tell them** opens a sheet. Cooked and Dorm hack: **Voice** (hold, up to 15 seconds) or **Type**, "Kept in your menu book. Friends can hear it." Takeout: **The place** and **Your order**, either one is enough, with up to 3 places your group has already used to tap instead of typing, and "Next time": **Order again** or **Skip**.
- Saving with nothing in it: toast "Say it or type it first" or "Add the place or your order".

## Ask how they made it

- A friend's dish with no recipe has a button on the dish screen and on its card: **Ask how they made it** (Dorm hack: "Ask for the hack", Takeout: "Ask where it's from").
- One tap, once per dish. It then says "Asked ✓" and the toast says "mahdy gets one buzz about it".
- The cook sees the same box as above, before any review too: "adil wants to know", or "adil and 2 more want to know". A new ask brings back a box they put away.
- The first ask on a dish buzzes the cook: "adil wants to know how you made your Hot Honey Pancakes". Later asks on the same dish only join the box, and the toast says "mahdy sees it under the dish".
- When they answer, you get a toast if you're in the app and a row in the bell list, "mahdy told you how they made it", which opens the card. That one never buzzes.

## Order again or skip

- On your own order card, "Next time": **Order again** or **Skip**. Tap again to clear it.
- Friends read "mahdy would order it again" or "mahdy says skip it" on the card, and "Where mahdy got it · order again ›" on the dish. "No. 1 on the croffle crew takeout list" opens the list (see `spots/SPEC.md`).
- Rows in the book show it too, and search finds "order again" and "skip".

## Saving a friend's dish

- Works before or after you review it.
- It points at the friend's dish, so their fixes show up, and it goes if they delete it or either of you blocks the other. Only you see what you saved.
- Saved dishes don't count in "12th time making pasta", Most made or your dish count. The You tab says "23 dishes · 2 saved".

## Rules

- The count is that person's dishes with the same food word, up to and including this one. Takeout and dorm hacks count too.
- Blocked people's books and reported dishes never show.

## Parked: the AI card

Open the prototype with `?ai` to see it. It turns the voice note into ingredients with amounts, steps and a shopping list, all editable. Kori wants a simple voice note first, and the AI later if people ask. The rules to keep if it comes back:

- It only writes what was said, and never makes up an amount.
- The cook's own words stay on the card, and it says it's unchecked until the cook has looked.
- A shopping list is for one dish and private.
- Saving the same words again never loses edits.

## Data

The same dishes as the feed, with `food`, `source`, `recipe` (kind, text, duration, and `place` for takeout), `ingredients`, `ingredientsChecked`, `recipeAskedBy` and `verdict` (`again`, `skip` or none), plus the dishes you saved. `steps`, `amount` and the shopping list are only for the parked AI card.

## Simulated here

The ingredient guess is a fixed list in `demo-lines.json`, with one wrong on purpose (Chocolate for the sesame crumble) so fixing it can be tried. The real guess has to be tested on messy real food before launch: dark rooms, sauces, mixed plates, takeout boxes. A wrong guess can matter to someone with an allergy, which is why it stays marked until the cook checks it.

A voice recipe records nothing: it comes out as one of three demo lines (pancakes, croffles, anything else). With `?ai`, the write-up is also faked by hand. Mahdy is the only friend who answers an ask, 5 seconds later, with a fixed recipe.
