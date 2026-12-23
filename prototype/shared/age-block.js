const KEY = "menyou-age-block-", PLACES = ["signup", "link"];
const kept = {};

const read = (place) => { try { return !!localStorage.getItem(KEY + place); } catch (e) { return false; } };

export const ageBlocks = () => Object.fromEntries(PLACES.map((place) => [place, !!kept[place] || read(place)]));

export function blockAge(place) {
  kept[place] = true;
  try { localStorage.setItem(KEY + place, "1"); } catch (e) {}
}

export function clearAgeBlocks() {
  for (const place of PLACES) {
    delete kept[place];
    try { localStorage.removeItem(KEY + place); } catch (e) {}
  }
}
