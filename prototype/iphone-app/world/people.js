const face = (name) => ({ closed: `assets/faces/${name}-closed.webp`, open: `assets/faces/${name}-open.webp` });
const CHEF = face("chef");

export const PEOPLE = {
  me: { name: "Kori", username: "kori", hat: "classic", ...face("kori") },
  ben: { name: "Ben", username: "ben_cooks", hat: "mango", ...face("adil") },
  cam: { name: "Cam", username: "cam_cooks", hat: "blueberry", ...face("mahdy") },
  dee: { name: "Dee", username: "dee_cooks", hat: "tomato", ...face("jennah") },
  tre: { name: "Tre", username: "tre_cooks", hat: "matcha", ...face("tre") },
  noor: { name: "Noor", username: "noor_cooks", hat: "tomato", ...face("noor") },
  sam: { name: "Sam", username: "sam_cooks", hat: "pepper", ...face("sam") },
  mika: { name: "Mika", username: "mika_cooks", hat: "mango", common: 2, ...CHEF },
  jo: { name: "Jo", username: "jo_cooks", hat: "pepper", common: 1, ...CHEF },
  lee: { name: "Lee", username: "lee_cooks", hat: "matcha", common: 3, ...CHEF },
  ava: { name: "Ava", username: "ava_cooks", hat: "tomato", common: 2, ...CHEF },
  max: { name: "Max", username: "max_cooks", hat: "blueberry", common: 0, ...CHEF },
  zoe: { name: "Zoe", username: "zoe_cooks", hat: "classic", common: 1, ...CHEF }
};
export const DRAWN = CHEF;
export const FIRST_FRIENDS = ["ben", "cam", "dee", "tre", "noor", "sam"];
