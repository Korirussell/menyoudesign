import { ART, stickerImg } from "./assets.js";
import { TABLE_BG } from "./tables.js";
import { foodBite, photoBite, biteMask, biteInk } from "./bites.js";

export const VIEWS = [["plate", "Plate"], ["square", "Square"], ["sticker", "Sticker"], ["photo", "Photo"], ["frame", "Framed"]];
export const MAX_STICKERS = 5;
export const STICKER_SIZE = 50;

const FOOD_ONLY = "clip-path:ellipse(29% 36% at 50% 50%);";
const DIE_CUT = "drop-shadow(2.5px 0 0 #FFF) drop-shadow(-2.5px 0 0 #FFF) drop-shadow(0 2.5px 0 #FFF) drop-shadow(0 -2.5px 0 #FFF)";
const RIM = "position:absolute;box-sizing:border-box;background:#FFF;border:1.4px solid #1A1A1A;box-shadow:inset 0 0 0 16px #FFF,inset 0 0 0 17.2px #D6D6D6,0 6px 10px rgba(0,0,0,.06);";
const PLATES = {
  plate: "left:51px;top:18px;width:256px;height:256px;border-radius:50%;",
  square: "left:63px;top:30px;width:232px;height:232px;border-radius:22px;transform:rotate(-4deg);"
};

const CARD = { w: 358, h: 292 };
const WHOLE = { photo: { x: 0, y: 0, ...CARD }, frame: { x: 39, y: 34, w: 280, h: 224 } };
const FRAME = "position:absolute;left:27px;top:22px;width:304px;height:248px;box-sizing:border-box;background:#FFF;border:1.4px solid #1A1A1A;border-radius:3px;box-shadow:0 6px 10px rgba(0,0,0,.08)";

function turned(point, size, deg) {
  const a = (deg * Math.PI) / 180, dx = point.x - size / 2, dy = point.y - size / 2;
  return { x: size / 2 + dx * Math.cos(a) - dy * Math.sin(a), y: size / 2 + dx * Math.sin(a) + dy * Math.cos(a) };
}

export function dishView(p) {
  const view = WHOLE[p.view] && !p.full ? "sticker" : p.view || "sticker";
  const plated = !!PLATES[view], whole = WHOLE[view], bites = p.bites || [];
  const w = p.photo ? (plated ? 244 : 196) : plated ? 200 : 236, left = 179 - w / 2, top = p.photo ? (plated ? 24 : 52) : plated ? 46 : 30;
  const rot = p.photo ? (p.rot ?? -6) : 0;
  const shadow = "drop-shadow(0 6px 8px rgba(0,0,0,.14))";
  const biteAt = (slot) => {
    if (whole) { const b = photoBite(slot, whole.w, whole.h); return { ...b, x: whole.x + b.x, y: whole.y + b.y }; }
    const b = foodBite(p, slot, w, plated), at = turned(b, w, rot);
    return { ...b, x: left + at.x, y: top + at.y };
  };
  const marks = bites.map((_, i) => (whole ? photoBite(i, whole.w, whole.h) : foodBite(p, i, w, plated))), mask = biteMask(marks);
  const holes = marks.filter((m) => !m.white).flatMap((m) => m.circles);
  return {
    view, table: TABLE_BG[p.table || "plain"] || TABLE_BG.plain, blob: ART["blob_" + p.blob], full: p.full, biteAt,
    bitten: bites.length > 0, ink: biteInk(p, marks, whole ? whole.w : w, whole ? whole.h : w, whole ? null : plated),
    drawing: whole ? { src: p.full, ...whole, rot: 0, holes }
      : { src: p.img, x: left, y: top, w, h: w, rot, lifted: plated && p.photo, holes },
    blobOn: !whole, cutOn: !whole, photoOn: !!whole, frameOn: view === "frame", frameCss: FRAME, inkCss: whole ? `position:absolute;left:${whole.x}px;top:${whole.y}px` : "", plateOn: plated,
    plateCss: plated ? RIM + PLATES[view] : "",
    foodCss: `position:absolute;left:${left}px;top:${top}px;width:${w}px;transform:rotate(${rot}deg);filter:${view === "sticker" ? DIE_CUT + " " : ""}${shadow};transition:transform .3s`,
    imgCss: (plated && p.photo ? FOOD_ONLY : "") + `display:block;width:${w}px;` + mask,
    photoCss: whole ? `position:absolute;left:${whole.x}px;top:${whole.y}px;width:${whole.w}px;height:${whole.h}px;object-fit:cover;` + mask : "",
    stickers: (p.stickers || []).map((k) => ({
      src: stickerImg(k.id),
      css: `position:absolute;left:${k.x}px;top:${k.y}px;width:${STICKER_SIZE}px;height:${STICKER_SIZE}px;transform:rotate(${k.rot}deg);z-index:2;filter:${DIE_CUT} drop-shadow(0 2px 3px rgba(0,0,0,.18))`
    }))
  };
}
