const table = { plate: "porcelain", middle: 0.53, reveal: 0 };

export const TABLES = {
  "table-loud": { ...table, name: "Plain cloth", why: "The mix you picked, unchanged. A soft tablecloth for each dish and the name in black on top." },
  "table-loud-picnic": { ...table, name: "Picnic", why: "Checked cloths, with the name on white paper strips like a label stuck on the table. The most playful one." },
  "table-loud-round": { ...table, name: "Round table", why: "The page goes back to white and the cloth becomes a round table your friends sit around. The most HEYTEA one." },
  "table-loud-bright": { ...table, name: "Bright", why: "Strong colors with the name in a second color instead of black. The most Frenzy one, and the hardest to scroll past." },
  "table-loud-below": { ...table, middle: 0.43, name: "Name below", why: "The food comes first and bigger, and the name sits under it like a caption." },
  "table-loud-print": { ...table, print: true, name: "Printed cloth", why: "The dish's name is printed all over its own tablecloth, so every post makes its own pattern." }
};
