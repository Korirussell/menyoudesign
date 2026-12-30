import { isFrench } from "../core/look.js";

export const PHONE = { w: 390, h: 844, top: 47 };
export const MIDDLE = { x: 195, y: 198 }, STAGE = { w: 390, h: 400 };
export const SIDE = 16, NAME_UP = 199;
const HEADER = isFrench ? 126 : 99, NAME_ROOM = 94, WANTED = 405, MIDDLE_AT = 192, ALONE = 1.16, SHORT = 760, FOOT = isFrench ? { tall: 262, short: 206 } : { tall: 249, short: 204 }, WITH_THINGS = 0.94;

export const THING_SIZES = { receipt: [74, 60], place: [84, 84], photo: [92, 112] };

export const laidOut = (dish) => (isFrench ? dish.things.filter((t) => t.kind === "photo") : dish.things);

export const room = {
  get isShort() { return PHONE.h < SHORT; },
  get footUp() { return room.isShort ? FOOT.short : FOOT.tall; },
  get space() { return PHONE.h - PHONE.top - HEADER - room.footUp - NAME_ROOM; },
  get unit() { return Math.min(room.space / WANTED, 1); },
  get middle() { return { x: 195, y: PHONE.top + HEADER + (room.space * MIDDLE_AT) / WANTED }; },
  nameWide: PHONE.w - SIDE * 2 + 2,
  spot(thing) {
    const half = 34 * room.unit;
    return { x: Math.min(PHONE.w - half, Math.max(half, room.middle.x + thing.x * 300 * room.unit)), y: room.middle.y + thing.y * 300 * room.unit };
  },
  scale: (dish) => room.unit * (laidOut(dish).length ? WITH_THINGS : ALONE)
};
