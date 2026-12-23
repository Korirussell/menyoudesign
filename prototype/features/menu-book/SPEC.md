# Menu book

**Status:** draft · **Owner:** Kori · **Files:** `menu-book.html`, `recipe-card.html`, `recipe-ask.html`, `tell-sheet.html`, `menu-book.js`, `shared/recipe.js`, `shared/ingredients.js`

Every dish someone has posted, kept as searchable recipe cards. It's the part of MenYou that's useful with no friends around: "how did I make that?"

## The book

Opened from the menu book on any restaurant, yours or a friend's.

- Title "Your menu book" or "jennah's menu book", and how many dishes match.
- **Search:** "A dish, an ingredient, anything said". Every word must be found somewhere in the name, food, caption, recipe or order (voice transcripts too), ingredients or tag. The words of a recipe you haven't unlocked never match.
- **All · Cooked · Takeout · Dorm hack** filters, which combine with search. Your own book adds **Saved** once you've saved something, and All includes saved dishes.
- **Most made:** up to 4 foods made more than once, "pasta × 12". Tap to search it, tap again to clear.
- Rows, newest first: the dish, its tag, "12th time making pasta · 6 days ago", and how it was made, with a mic if it was said out loud. A locked one says "Review it to hear how". A saved one says "from jennah · 2 weeks ago". Tap → recipe card.
- Nothing found: "Nothing in the book for that. Try an ingredient."

Going into a card and back keeps the search.

## Recipe card

An ink-edged index card. Also opened from the dish screen.

- The dish on its table, its tag, name, whose kitchen and when.
- The count in handwriting: "First time making pancakes", "12th time making pasta". Takeout says "having".
- **How it's made** (Dorm hack: "The hack", Takeout: "The order"): the recipe, said by the cook's head when you tap ▶. Takeout shows the place in bold, then the order, and is titled "Order card". On your own, **Change** opens the sheet below.
- **What's in it:** the ingredients. On your own, **Fix** turns them into chips: tap one to remove it, **+ Add** to type one, up to 8. **Done** closes it.
- A guess says "Guessed from the photo" with **Looks right** on yours, and "Guessed from the photo · mahdy hasn't checked" on a friend's. Fixing anything counts as checking.
- **Save** (top right, friends' dishes only) keeps it in your book, **Saved ✓** takes it out.
- **See the dish and N reviews.**
- **The other 11 times:** the same food by the same person. Tap → that card.

## Asking for the recipe

- Once a dish of yours has its first review and no recipe, a box shows under it in the feed and on the dish screen: "jennah's review is in", "How did you make it?", **Tell them** and ✕. The question follows the tag: "What's the hack?", "Where's it from?".
- ✕ puts it away for that dish. The recipe card keeps a button with the same question. It never sends a notification.
- **Tell them** opens a sheet. Cooked and Dorm hack: **Voice** (hold, up to 15 seconds) or **Type**, "Kept in your menu book. Friends hear it after they review." Takeout: **The place** and **Your order**, either one is enough.
- Saving with nothing in it: toast "Say it or type it first" or "Add the place or your order".

## Review to hear how

- A friend's recipe opens once you review that dish, by voice or typed. A chomp doesn't open it. Reviewing an old dish works too.
- Always open: photo, name, tag, caption, ingredients, and the whole order card for takeout.
- Locked, the card says "jennah tells you once you've reviewed it." next to their head, with the review buttons at the bottom. Review it there and they start telling it on their own. From anywhere else the toast says "Review posted · jennah's recipe is open".
- The dish screen has a line to the card: "Review it and adil tells you how ›", then "How adil made it ›", or "Where mahdy got it ›".
- No recipe yet: "mahdy hasn't said yet." Nothing is locked.

## Saving a friend's dish

- Works before or after you review it. Saving doesn't unlock anything.
- It points at the friend's dish, so their fixes show up, and it goes if they delete it or either of you blocks the other. Only you see what you saved.
- Saved dishes don't count in "12th time making pasta", Most made or your dish count. The You tab says "23 dishes · 2 saved".

## Rules

- The count is that person's dishes with the same food word, up to and including this one. Takeout and dorm hacks count too.
- Blocked people's books and reported dishes never show.

## Data

The same dishes as the feed, with `food`, `source`, `recipe` (kind, text, duration, and `place` for takeout), `ingredients` and `ingredientsChecked`, plus the list of dishes you saved.

## Simulated here

The ingredient guess is a fixed list in `demo-lines.json`, with one wrong on purpose (Chocolate for the sesame crumble) so fixing it can be tried. The real guess has to be tested on messy real food before launch: dark rooms, sauces, mixed plates, takeout boxes. A wrong guess can matter to someone with an allergy, which is why it stays marked until the cook checks it.

Voice recipes record nothing yet and always come out as the same demo line.
