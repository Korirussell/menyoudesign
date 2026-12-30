import { PHONE, MIDDLE, THING_SIZES, laidOut, room } from "./room.js";
import { confirmed } from "../world/company.js";

export const CHAIRS = [-46, 134, 46, -134, 178, 2, -75, 90, 112, 68], RIM = 167, LEAN = 9;
const RADII = [167, 156, 145, 134, 123, 112], SIZES = [1, 0.9, 0.8, 0.7];
const FACE = 29, HAT = 17, HAT_UP = 37, ELBOW = 60, WIDE = 36, SLIVER = 3, HEADER = { w: 215, h: 44, at: 54 }, AIR = 4;
const rad = (deg) => (deg * Math.PI) / 180;

const COOK = { x: 39, y: 77, size: 0.6 }, PILL = { x: 40, up: 130, size: 0.4 };
const onStage = (dish, x, y, size) => { const scale = room.scale(dish); return { x: (x - room.middle.x) / scale + MIDDLE.x, y: (y - room.middle.y) / scale + MIDDLE.y, r: 0, s: size / scale }; };
export const headerAt = (dish) => onStage(dish, COOK.x, PHONE.top + COOK.y, COOK.size);
export const pillAt = (dish) => onStage(dish, PILL.x, PHONE.h - PILL.up, PILL.size);

export const halfWide = (dish) => (PHONE.w / 2 - AIR) / room.scale(dish);

export function obstacles(dish) {
  const scale = room.scale(dish), up = (PHONE.top + HEADER.at - room.middle.y) / scale, grown = room.unit / scale;
  const things = laidOut(dish).map((thing) => {
    const spot = room.spot(thing), [w, h] = THING_SIZES[thing.kind];
    return { x: (spot.x - room.middle.x) / scale, y: (spot.y - room.middle.y) / scale, hw: (w / 2) * grown, hh: (h / 2) * grown, turn: thing.turn, round: thing.kind === "place" };
  });
  const w = HEADER.w / scale, h = HEADER.h / scale, wide = halfWide(dish), nameTop = PHONE.h - room.footUp - 100 * room.unit;
  things.push({ x: -room.middle.x / scale + w / 2, y: up + h / 2, hw: w / 2, hh: h / 2, turn: 0, round: false });
  const crew = confirmed(dish).length;
  if (crew) things.push({ x: 0, y: 122, hw: Math.min((crew + 1) * 34, 108), hh: 50, turn: 0, round: false });
  return { things, bounds: { left: -wide, right: wide, top: up + 4, bottom: (nameTop - room.middle.y) / scale } };
}

function gap(x, y, thing) {
  const dx = x - thing.x, dy = y - thing.y;
  if (thing.round) return Math.hypot(dx, dy) - thing.hw;
  const turn = -rad(thing.turn), px = Math.abs(dx * Math.cos(turn) - dy * Math.sin(turn)) - thing.hw, py = Math.abs(dx * Math.sin(turn) + dy * Math.cos(turn)) - thing.hh;
  return Math.hypot(Math.max(px, 0), Math.max(py, 0)) + Math.min(Math.max(px, py), 0);
}

const spotAt = (angle, radius, size) => ({ x: Math.cos(rad(angle)) * radius, y: Math.sin(rad(angle)) * radius, size });

function fits(seat, others, { things, bounds }) {
  const s = seat.size;
  if (Math.abs(seat.x) + WIDE * s > bounds.right || seat.y - (HAT_UP + HAT) * s < bounds.top || seat.y + FACE * s > bounds.bottom) return false;
  if (things.some((t) => Math.max(FACE * s - gap(seat.x, seat.y, t), HAT * s - gap(seat.x, seat.y - HAT_UP * s, t)) > SLIVER)) return false;
  return others.every((o) => Math.hypot(o.x - seat.x, o.y - seat.y) >= ELBOW * Math.max(s, o.size));
}

function best(chair, size, others, space) {
  const wanted = CHAIRS[chair % CHAIRS.length];
  let found = null, least = Infinity;
  for (const radius of RADII) {
    for (let step = 0; step < 90; step++) {
      const off = Math.floor((step + 1) / 2) * (step % 2 ? -4 : 4), cost = Math.abs(off) + (RIM - radius) * 1.1;
      if (cost >= least) continue;
      const seat = spotAt(wanted + off, radius, size);
      if (fits(seat, others, space)) [found, least] = [seat, cost];
    }
  }
  return found;
}

export function seat(guests, dish, taken = {}) {
  const space = obstacles(dish), who = new Set(guests.map((g) => g.who));
  for (const size of SIZES) {
    const seats = Object.fromEntries(Object.entries(taken).filter(([id, s]) => who.has(id) && s.size === size && fits(s, [], space)));
    if (guests.every((guest) => (seats[guest.who] ||= best(guest.chair, size, Object.values(seats), space)))) return seats;
  }
  return Object.fromEntries(guests.map((g) => [g.who, spotAt(CHAIRS[g.chair % CHAIRS.length], RIM, 0.7)]));
}
