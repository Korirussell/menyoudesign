# Levels

**Status:** draft · **Owner:** Adil · **Files:** `level.html`, `level-up.html`, `levels.js`

## Chef level screen

- Card: title · Lv N, total XP, the crayon progress bar, "N xp to Lv N+1 · about N days", your chef figure.
- "Next at Lv N: …" (what unlocks next).
- Tabs:
  - **Closet:** chips Hats / Tables / Stickers / Banners and a grid of items. Owned items can be equipped ("Wearing"); locked ones are faded with "🔒 Lv N" and toast "Unlocks at Lv N". Equipping a hat changes your head everywhere; a table becomes your default; a banner goes on your storefront.
  - **How to earn:** the XP table and the rules (better plating earns more; one review per friend per day counts; old dishes and friendships under 24 hours don't earn; reviews need 2 seconds).
  - **Perks:** streak freeze ("Unlocks at Lv 5", then "1 held · 1 more on Monday"). "Perks never change plating or how much you earn."

## Level up

Full screen over everything: "level up" in handwriting, confetti, your chef cheering, "Lv N", "You're a <title> now" or "Still a <title> · N levels to <next>", the unlocks card, **Try it on your next dish** (equips the new hat/table and opens the camera) and **Nice** (closes).

## Rules

Curve, XP values, titles and items are in `data/levels.json` and `docs/product.md`.
