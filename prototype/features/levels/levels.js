import { PEOPLE, ITEMS, UNLOCK, TITLES, titleOf } from "../../shared/data.js";
import { ART } from "../../shared/assets.js";
import { TABLE_BG } from "../../shared/tables.js";

const LEVEL_TABS = [["closet", "Closet"], ["earn", "How to earn"], ["perks", "Perks"]];
const CATEGORIES = [["hats", "Hats"], ["tables", "Tables"], ["stickers", "Stickers"], ["banners", "Banners"]];

function levelUpTitle(lu) {
  if (titleOf(lu) !== titleOf(lu - 1)) return "You're a " + titleOf(lu) + " now";
  const next = TITLES.find((x) => x[0] > lu);
  return "Still a " + titleOf(lu) + (next ? " · " + (next[0] - lu) + " levels to " + next[1] : "");
}

export default {
  vals({ s, self, lvl, need, have, hatFill }) {
    const progress = (s.xp - have) / (need - have), lu = s.levelUp;
    const pick = (it, own, eq) => () => {
      if (!own) return self.toast("Unlocks at Lv " + it[2]);
      if (s.cat === "hats") { self.setState({ hat: it[0] }); self.toast(it[1] + " hat on · your head changes everywhere"); }
      else if (s.cat === "tables") { self.setState({ table: it[0] }); self.toast(it[1] + " is your default table"); }
      else if (s.cat === "banners") { self.setState({ banner: it[0] }); self.toast(it[1] + " on your storefront"); }
      else self.toast(it[1] + " is in your sticker tray");
    };

    return {
      lvl, title: titleOf(lvl), xpText: s.xp.toLocaleString() + " / " + need.toLocaleString() + " xp", xpNum: s.xp.toLocaleString(),
      barW: Math.round(354 * progress), barW2: Math.round(210 * progress), barArt: ART.bar,
      toGo: need - s.xp + " xp to Lv " + (lvl + 1) + " · about " + Math.max(1, Math.ceil((need - s.xp) / 60)) + " days",
      statCloset: Object.values(ITEMS).reduce((a, list) => a + list.filter((it) => lvl >= it[2]).length, 0),
      openLevel: () => self.go({ s: "level" }),
      myFace: PEOPLE.me.c, myFaceOpen: PEOPLE.me.o, hatFill,

      tabCloset: s.levelTab === "closet", tabEarn: s.levelTab === "earn", tabPerks: s.levelTab === "perks",
      ltabs: LEVEL_TABS.map(([id, label]) => {
        const on = s.levelTab === id;
        return { label, c: on ? "#1A1A1A" : "#9A9A9A", b: on ? "1.5px solid #1A1A1A" : "1.5px solid transparent", pick: () => self.setState({ levelTab: id }) };
      }),
      cats: CATEGORIES.map(([id, label]) => {
        const on = s.cat === id;
        return { label, bg: on ? "#1A1A1A" : "#FFF", fg: on ? "#FFF" : "#666", bd: on ? "#1A1A1A" : "#DADADA", pick: () => self.setState({ cat: id }) };
      }),
      items: ITEMS[s.cat].map((it) => {
        const own = lvl >= it[2];
        const eq = (s.cat === "hats" && s.hat === it[0]) || (s.cat === "tables" && s.table === it[0]) || (s.cat === "banners" && s.banner === it[0]);
        const sticker = s.cat === "stickers";
        return {
          name: it[1], sub: eq ? (sticker ? "In your tray" : "Wearing") : own ? (sticker ? "In your tray" : "Lv " + it[2]) : "🔒 Lv " + it[2],
          op: own ? 1 : 0.45, border: eq ? "#1A1A1A" : "#EBEBEB",
          hat: s.cat === "hats", fill: it[3] || "#FFF", tbl: s.cat === "tables", tb: TABLE_BG[it[0]] || "",
          other: sticker || s.cat === "banners", emoji: sticker ? "✦" : "▭",
          pick: pick(it, own, eq)
        };
      }),
      nextUnlock: (() => { for (let L = lvl + 1; L < 30; L++) if (UNLOCK[L]) return "Next at Lv " + L + ": " + UNLOCK[L].join(", "); return ""; })(),
      freezes: lvl >= 5 ? "1 held · 1 more on Monday" : "Unlocks at Lv 5",

      levelUpShow: !!lu, luNum: lu || 0, luTitle: lu ? levelUpTitle(lu) : "",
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
