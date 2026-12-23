# Levels

**Status:** draft · **Owner:** Adil · **Files:** `level.html`, `level-up.html`, `levels.js`

## At launch: Your closet

Levels, XP and unlocks are held until after launch. This screen opens from **Closet** on your restaurant and shows only:

- Your chef head in what it's wearing.
- **Hats:** 6 hats (Classic, Tomato, Matcha, Midnight, Pizza, Blueberry), marked `free` in `data/levels.json`.
- **Tables:** all 8. The one you pick is your default background.

No level badges, titles, XP or locks show anywhere in the app. Every sticker is open too. Nothing in the app says "free".

## Held for later

Everything below still works. Open the prototype with `?levels` at the end of the address to see it. `shared/flags.js` holds the switch.

## Chef level screen

- Card: title · Lv N, total XP, the crayon progress bar, "N xp to Lv N+1 · about N days", your chef figure.
- "Next at Lv N: …" (what unlocks next).
- Tabs:
  - **Closet:** chips Hats / Tables / Stickers / Banners and a grid of items. Owned items can be equipped ("Wearing"); locked ones are faded with "🔒 Lv N" and toast "Unlocks at Lv N". Equipping a hat changes your head everywhere; a table becomes your default; a banner goes on your storefront.
  - **How to earn:** the XP table and the rules (one review per friend per day counts; old dishes and friendships under 24 hours don't earn; reviews need 2 seconds).
  - **Perks:** streak freeze ("1 held · a new one on the 1st"). "Perks never change how much you earn."

## Level up

Full screen over everything: "level up" in handwriting, confetti, your chef cheering, "Lv N", "You're a <title> now" or "Still a <title> · N levels to <next>", the unlocks card, **Try it on your next dish** (equips the new hat/table and opens the camera) and **Nice** (closes).

## Rules

Curve, XP values, titles and items are in `data/levels.json` and `docs/product.md`.
