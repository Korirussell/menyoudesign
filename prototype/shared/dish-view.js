import { ART, stickerImg } from "./assets.js";
import { TABLE_BG } from "./tables.js";

export const VIEWS = [["plate", "Plate"], ["square", "Square"], ["sticker", "Sticker"], ["photo", "Photo"]];
export const MAX_STICKERS = 5;
export const STICKER_SIZE = 50;

const FOOD_ONLY = "clip-path:ellipse(29% 36% at 50% 50%);";
const DIE_CUT = "drop-shadow(2.5px 0 0 #FFF) drop-shadow(-2.5px 0 0 #FFF) drop-shadow(0 2.5px 0 #FFF) drop-shadow(0 -2.5px 0 #FFF)";
const RIM = "position:absolute;box-sizing:border-box;background:#FFF;border:1.4px solid #1A1A1A;box-shadow:inset 0 0 0 16px #FFF,inset 0 0 0 17.2px #D6D6D6,0 6px 10px rgba(0,0,0,.06);";
const PLATES = {
  plate: "left:51px;top:18px;width:256px;height:256px;border-radius:50%;",
  square: "left:63px;top:30px;width:232px;height:232px;border-radius:22px;transform:rotate(-4deg);"
};

export function dishView(p) {
  const view = p.view === "photo" && !p.full ? "sticker" : p.view || "sticker";
  const plated = !!PLATES[view];
  const w = p.photo ? (plated ? 244 : 196) : plated ? 200 : 236, left = 179 - w / 2, top = p.photo ? (plated ? 24 : 52) : plated ? 46 : 30;
  const rot = p.photo ? (p.rot ?? -6) : 0;
  const shadow = "drop-shadow(0 6px 8px rgba(0,0,0,.14))";
  return {
    view, table: TABLE_BG[p.table || "plain"] || TABLE_BG.plain, blob: ART["blob_" + p.blob], full: p.full,
    blobOn: view !== "photo", cutOn: view !== "photo", photoOn: view === "photo", plateOn: plated,
    plateCss: plated ? RIM + PLATES[view] : "",
    imgCss: (plated && p.photo ? FOOD_ONLY : "") + `position:absolute;left:${left}px;top:${top}px;width:${w}px;transform:rotate(${rot}deg);filter:${view === "sticker" ? DIE_CUT + " " : ""}${shadow};transition:transform .3s`,
    stickers: (p.stickers || []).map((k) => ({
      src: stickerImg(k.id),
      css: `position:absolute;left:${k.x}px;top:${k.y}px;width:${STICKER_SIZE}px;height:${STICKER_SIZE}px;transform:rotate(${k.rot}deg);z-index:2;filter:${DIE_CUT} drop-shadow(0 2px 3px rgba(0,0,0,.18))`
    }))
  };
}
