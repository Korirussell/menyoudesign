import { PHOTO, PLATE, TRAY } from "./sample-photo.js";

const SIDE = 600, LONGEST = 640;
const loaded = (src) => new Promise((done, fail) => { const image = new Image(); image.onload = () => done(image); image.onerror = fail; image.src = src; });
export function board(w, h) { const el = document.createElement("canvas"); [el.width, el.height] = [w, h]; return { el, pen: el.getContext("2d", { willReadFrequently: true }) }; }

function boxOf(mask) {
  const { width: w, height: h } = mask, dots = mask.getContext("2d").getImageData(0, 0, w, h).data;
  let left = w, right = -1, top = h, low = -1, many = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (dots[(y * w + x) * 4 + 3] > 127) { many++; left = Math.min(left, x); right = Math.max(right, x); top = Math.min(top, y); low = Math.max(low, y); }
  return many > w * h * 0.002 ? { x: left, y: top, w: right - left + 1, h: low - top + 1 } : null;
}

export function cutAlong(photo, mask) {
  const box = boxOf(mask);
  if (!box) return null;
  const { el, pen } = board(SIDE, SIDE), scale = SIDE / Math.max(box.w, box.h), x = SIDE / 2 - (box.x + box.w / 2) * scale, y = SIDE / 2 - (box.y + box.h / 2) * scale, w = mask.width * scale, h = mask.height * scale;
  pen.drawImage(mask, x, y, w, h);
  pen.globalCompositeOperation = "source-in";
  pen.drawImage(photo, x, y, w, h);
  return el.toDataURL("image/webp", 0.86);
}

export function copyOf(mask) { const { el, pen } = board(mask.width, mask.height); pen.drawImage(mask, 0, 0); return el; }

export async function samplePhoto() {
  const [image, ...things] = await Promise.all([PHOTO, PLATE, TRAY].map(loaded)), masks = things.map(copyOf);
  return { photo: PHOTO, image, things: masks, mask: copyOf(masks[0]), found: copyOf(masks[0]), cut: cutAlong(image, masks[0]), food: "croffle" };
}

export async function dishShot(dish) {
  const image = await loaded(dish.photo), { el, pen } = board(SIDE, SIDE), mask = board(SIDE, SIDE);
  pen.fillStyle = "#8A5B3A";
  pen.fillRect(0, 0, SIDE, SIDE);
  for (const each of [pen, mask.pen]) each.drawImage(image, 0, 0, SIDE, SIDE);
  const photo = el.toDataURL("image/jpeg", 0.85);
  return { photo, image: await loaded(photo), things: [mask.el], mask: copyOf(mask.el), found: copyOf(mask.el), cut: dish.photo, food: dish.food };
}

export async function ownPhoto(file) {
  const raw = await new Promise((done, fail) => { const reader = new FileReader(); reader.onload = () => done(reader.result); reader.onerror = fail; reader.readAsDataURL(file); });
  const picture = await loaded(raw), scale = Math.min(1, LONGEST / Math.max(picture.width, picture.height)), { el, pen } = board(Math.round(picture.width * scale), Math.round(picture.height * scale));
  pen.drawImage(picture, 0, 0, el.width, el.height);
  const photo = el.toDataURL("image/jpeg", 0.85), blank = board(el.width, el.height).el;
  return { photo, image: await loaded(photo), things: null, mask: blank, found: copyOf(blank), cut: null, food: null };
}
export const PHOTO_SEEN = PHOTO;

export function pickFile(done) {
  const input = Object.assign(document.createElement("input"), { type: "file", accept: "image/*" });
  input.addEventListener("change", () => input.files[0] && done(input.files[0]));
  input.click();
}
