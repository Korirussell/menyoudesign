import { BITES } from "../world/world.js";
import { PHONE, MIDDLE, THING_SIZES, laidOut, room } from "./room.js";

export const CHAIRS = [-46, 134, 46, -134, 178, 2, -75, 90, 112, 68];
export const ROW = { left: 38, apart: 47, size: 0.62 };
const HEADER = { w: 215, h: 44, at: 54 }, COOK = { x: 39, y: 77, size: 0.6 }, PILL = { x: 40, up: 130, size: 0.4 }, AIR = 4;

export const halfWide = (dish) => (PHONE.w / 2 - AIR) / room.scale(dish);
const onStage = (dish, x, y, size) => { const scale = room.scale(dish); return { x: (x - room.middle.x) / scale + MIDDLE.x, y: (y - room.middle.y) / scale + MIDDLE.y, r: 0, s: size / scale }; };

export function rowSpots(count) {
  const seats = Math.max(count, BITES), apart = Math.min(ROW.apart, (ROW.apart * (BITES - 1)) / (seats - 1));
  return Array.from({ length: seats }, (_, i) => ROW.left + i * apart);
}
export const rowOf = (dish, count, up = room.rowUp) => rowSpots(count).map((x) => onStage(dish, x, PHONE.h - up, ROW.size));
export const headerAt = (dish) => onStage(dish, COOK.x, PHONE.top + COOK.y, COOK.size);
export const pillAt = (dish) => onStage(dish, PILL.x, PHONE.h - PILL.up, PILL.size);

export function obstacles(dish) {
  const scale = room.scale(dish), up = (PHONE.top + HEADER.at - room.middle.y) / scale, grown = room.unit / scale;
  const things = laidOut(dish).map((thing) => {
    const spot = room.spot(thing), [w, h] = THING_SIZES[thing.kind];
    return { x: (spot.x - room.middle.x) / scale, y: (spot.y - room.middle.y) / scale, hw: (w / 2) * grown, hh: (h / 2) * grown, turn: thing.turn, round: thing.kind === "place" };
  });
  const w = HEADER.w / scale, h = HEADER.h / scale, wide = halfWide(dish), nameTop = PHONE.h - room.footUp - 100 * room.unit;
  things.push({ x: -room.middle.x / scale + w / 2, y: up + h / 2, hw: w / 2, hh: h / 2, turn: 0, round: false });
  return { things, bounds: { left: -wide, right: wide, top: up - 6, bottom: (nameTop - room.middle.y) / scale } };
}
