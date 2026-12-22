import { ITEMS, FREE_HATS, UNLOCK, TITLES, titleOf } from "../../shared/data.js";
import { ART } from "../../shared/assets.js";
import { TABLE_BG } from "../../shared/tables.js";

const LEVEL_TABS = [["closet", "Closet"], ["earn", "How to earn"], ["perks", "Perks"]];
const FREE_CATEGORIES = ["hats", "tables"];
const CATEGORIES = [["hats", "Hats"], ["tables", "Tables"], ["stickers", "Stickers"], ["banners", "Banners"]];

function levelUpTitle(lu) {
  if (titleOf(lu) !== titleOf(lu - 1)) return "You're a " + titleOf(lu) + " now";
  const next = TITLES.find((x) => x[0] > lu);
  return "Still a " + titleOf(lu) + (next ? " · " + (next[0] - lu) + " levels to " + next[1] : "");
}

export default {
  vals({ s, self, lvl, need, have, headOf, LEVELS }) {
    const progress = (s.xp - have) / (need - have), lu = s.levelUp;
    const owns = (it) => !LEVELS || lvl >= it[2];
    const closet = LEVELS ? ITEMS : { hats: ITEMS.hats.filter((h) => FREE_HATS.includes(h[0])), tables: ITEMS.tables };
    const cat = closet[s.cat] ? s.cat : "hats";
    const pick = (it, own, eq) => () => {
      if (!own) return self.toast("Unlocks at Lv " + it[2]);
      if (cat === "hats") { self.setState({ hat: it[0] }); self.toast(it[1] + " hat on · your head changes everywhere"); }
      else if (cat === "tables") { self.setState({ table: it[0] }); self.toast(it[1] + " is your default table"); }
      else if (cat === "banners") { self.setState({ banner: it[0] }); self.toast(it[1] + " on your storefront"); }
      else self.toast(it[1] + " is in your sticker tray");
    };

    return {
      lvl, title: titleOf(lvl), xpText: s.xp.toLocaleString() + " / " + need.toLocaleString() + " xp", xpNum: s.xp.toLocaleString(),
      barW: Math.round(354 * progress), barW2: Math.round(210 * progress), barArt: ART.bar,
      toGo: need - s.xp + " xp to Lv " + (lvl + 1) + " · about " + Math.max(1, Math.ceil((need - s.xp) / 60)) + " days",
      statCloset: Object.values(closet).reduce((a, list) => a + list.filter(owns).length, 0),
      closetTitle: LEVELS ? "Chef level" : "Your closet", levelsOff: !LEVELS,
      openLevel: () => self.go({ s: "level" }),
      meHead: headOf("me"), meCheer: { ...headOf("me"), open: true, face: headOf("me").openFace, loud: 0.6 },

      tabCloset: !LEVELS || s.levelTab === "closet", tabEarn: LEVELS && s.levelTab === "earn", tabPerks: LEVELS && s.levelTab === "perks",
      ltabs: LEVEL_TABS.map(([id, label]) => {
        const on = s.levelTab === id;
        return { label, c: on ? "#1A1A1A" : "#9A9A9A", b: on ? "1.5px solid #1A1A1A" : "1.5px solid transparent", pick: () => self.setState({ levelTab: id }) };
      }),
      cats: CATEGORIES.filter(([id]) => LEVELS || FREE_CATEGORIES.includes(id)).map(([id, label]) => {
        const on = cat === id;
        return { label, bg: on ? "#1A1A1A" : "#FFF", fg: on ? "#FFF" : "#666", bd: on ? "#1A1A1A" : "#DADADA", pick: () => self.setState({ cat: id }) };
      }),
      items: closet[cat].map((it) => {
        const own = owns(it);
        const eq = (cat === "hats" && s.hat === it[0]) || (cat === "tables" && s.table === it[0]) || (cat === "banners" && s.banner === it[0]);
        const sticker = cat === "stickers";
        return {
          name: it[1], sub: eq ? (sticker ? "In your tray" : cat === "tables" ? "Your default" : "Wearing") : own ? (sticker ? "In your tray" : LEVELS ? "Lv " + it[2] : "free") : "🔒 Lv " + it[2],
          op: own ? 1 : 0.45, border: eq ? "#1A1A1A" : "#EBEBEB",
          hat: cat === "hats", fill: it[3] || "#FFF", tbl: cat === "tables", tb: TABLE_BG[it[0]] || "",
          other: sticker || cat === "banners", emoji: sticker ? "✦" : "▭",
          pick: pick(it, own, eq)
        };
      }),
      nextUnlock: (() => { for (let L = lvl + 1; L < 30; L++) if (UNLOCK[L]) return "Next at Lv " + L + ": " + UNLOCK[L].join(", "); return ""; })(),
      freezes: s.freezes + " held · 1 more on Monday",

      levelUpShow: LEVELS && !!lu, luNum: lu || 0, luTitle: lu ? levelUpTitle(lu) : "",
      luUnlocks: (UNLOCK[lu] || []).join(" + "), confetti: ART.confetti,
      luTry: () => {
        const tb = ITEMS.tables.find((x) => x[2] === lu), hb = ITEMS.hats.find((x) => x[2] === lu);
        self.setState({ levelUp: null, ...(tb ? { table: tb[0] } : {}), ...(hb ? { hat: hb[0] } : {}) });
        self.openCam();
      },
      luClose: () => self.setState({ levelUp: null })
    };
  }
};
