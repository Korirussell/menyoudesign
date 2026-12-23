import { HAT, LIP_LINE, jawStretch, headTilt } from "./chef-head.js";
import { captionAt } from "./captions.js";

export const CLIP = { w: 1080, h: 1920 };
export const W = 720, H = 1280;
const INK = "#1A1A1A", GREY = "#8A8A8A", SCALE = 3.1, CENTER = { x: 360, y: 500 };
const ALONE = [{ x: 165, y: 650, size: 390 }], BATTLE = [{ x: 26, y: 690, size: 300 }, { x: 318, y: 690, size: 300 }];
const POP_MS = 420, ZOOM = 0.07, SWAP_MS = 220, LEAD = 1.14, QUIET = 0.84, FLINCH = 9, FACE_SCALE = 4;
const CAPTION = { y: 262, size: 92, small: 54, gap: 34, max: 640 };
const images = {}, faces = {};
const hat = { puff: new Path2D(HAT.puff), folds: new Path2D(HAT.folds), band: new Path2D(HAT.band) };

export function image(src) {
  if (!images[src]) { images[src] = new Image(); images[src].src = src; }
  return images[src].complete && images[src].naturalWidth ? images[src] : null;
}

function faceImage(src) {
  const img = image(src);
  if (!img || !src.endsWith(".svg")) return img;
  if (!faces[src]) {
    const { naturalWidth: w, naturalHeight: h } = img, layer = Object.assign(document.createElement("canvas"), { width: w * FACE_SCALE, height: h * FACE_SCALE });
    layer.getContext("2d").drawImage(img, 0, 0, layer.width, layer.height);
    faces[src] = Object.assign(layer, { naturalWidth: layer.width, naturalHeight: layer.height });
  }
  return faces[src];
}

function cover(g, img, x, y, w, h) {
  const k = Math.max(w / img.naturalWidth, h / img.naturalHeight), sw = w / k, sh = h / k;
  g.drawImage(img, (img.naturalWidth - sw) / 2, (img.naturalHeight - sh) / 2, sw, sh, x, y, w, h);
}

const plated = { key: "", layer: null };

function bittenDish(d) {
  const img = image(d.src), key = [d.src, d.w, d.lifted, d.holes.length].join();
  if (!img || plated.key === key) return img && plated.layer;
  const layer = document.createElement("canvas"), g = layer.getContext("2d");
  layer.width = d.w * SCALE;
  layer.height = d.h * SCALE;
  g.scale(SCALE, SCALE);
  if (d.lifted) { g.beginPath(); g.ellipse(d.w / 2, d.h / 2, d.w * 0.29, d.h * 0.36, 0, 0, 7); g.clip(); }
  cover(g, img, 0, 0, d.w, d.h);
  g.globalCompositeOperation = "destination-out";
  for (const c of d.holes) { g.beginPath(); g.arc(c.x, c.y, c.r, 0, 7); g.fill(); }
  return Object.assign(plated, { key, layer }).layer;
}

function drawPhoto(g, d, ink, zoom) {
  const photo = image(d.src), dish = d.holes.length && bittenDish(d), k = Math.max(W / d.w, H / d.h) * zoom;
  if (!photo) return;
  if (!dish) return cover(g, photo, (W - W * zoom) / 2, (H - H * zoom) / 2, W * zoom, H * zoom);
  for (const layer of [dish, ink]) if (layer) g.drawImage(layer, (W - d.w * k) / 2, (H - d.h * k) / 2, d.w * k, d.h * k);
}

export function drawDish(g, look, zoom) {
  const d = look.drawing, ink = look.bitten && image(look.ink);
  if (look.photoOn) return drawPhoto(g, d, ink, zoom);
  g.save();
  g.translate(CENTER.x, CENTER.y);
  g.scale(SCALE * zoom, SCALE * zoom);
  g.translate(-179, -146);
  const blob = look.blobOn && image(look.blob);
  if (blob) { g.globalAlpha = 0.6; g.drawImage(blob, 9, -30, 340, 350); g.globalAlpha = 1; }
  if (look.plateOn) {
    g.fillStyle = "#FFF";
    for (const [inset, line, color] of [[0, 1.4, INK], [17, 1.2, "#D6D6D6"]]) {
      g.beginPath();
      if (look.view === "plate") g.arc(179, 146, 128 - inset, 0, 7);
      else g.roundRect(63 + inset, 30 + inset, 232 - inset * 2, 232 - inset * 2, 22 - inset / 3);
      g.fill();
      g.lineWidth = line;
      g.strokeStyle = color;
      g.stroke();
    }
  }
  const dish = bittenDish(d);
  if (dish) {
    g.translate(d.x + d.w / 2, d.y + d.h / 2);
    g.rotate((d.rot * Math.PI) / 180);
    for (const layer of [dish, ink]) if (layer) g.drawImage(layer, -d.w / 2, -d.h / 2, d.w, d.h);
  }
  g.restore();
}

export const bounce = (t) => 1 + 2.4 * (t - 1) ** 3 + 1.4 * (t - 1) ** 2;

export function drawHead(g, head, { x, y, size, scale: popped = 1, tilt = 6 }) {
  const face = faceImage(head.face), loud = head.open ? head.loud || 0 : 0;
  image(head.openFace);
  if (!face || popped <= 0) return;
  g.save();
  g.translate(x + size / 2, y + size * 0.9 + (1 - popped) * 120);
  g.scale(popped, popped);
  g.rotate(((tilt + headTilt(loud, head.side || 1)) * Math.PI) / 180);
  g.translate(-size / 2, -size * 0.9);
  const nw = face.naturalWidth, nh = face.naturalHeight, lip = LIP_LINE;
  if (head.open) {
    g.drawImage(face, 0, nh * lip, nw, nh * (1 - lip), 0, size * lip, size, size * (1 - lip) * jawStretch(loud));
    g.drawImage(face, 0, 0, nw, nh * lip + 2, 0, 0, size, size * lip + (2 * size) / nh);
  } else g.drawImage(face, 0, 0, size, size);
  g.translate(size * 0.5, -size * 0.02);
  g.rotate((-8 * Math.PI) / 180);
  g.scale((size * 0.72) / 40, (size * 0.72) / 40);
  g.translate(-20, -18);
  g.strokeStyle = INK;
  g.lineJoin = g.lineCap = "round";
  g.lineWidth = 1.5;
  g.fillStyle = head.hat;
  g.fill(hat.puff); g.stroke(hat.puff);
  g.lineWidth = 1; g.stroke(hat.folds); g.lineWidth = 1.5;
  g.fillStyle = "#FFF";
  g.fill(hat.band); g.stroke(hat.band);
  g.restore();
}

export function outlined(g, text, x, y) {
  g.lineJoin = "round";
  g.lineWidth = 16;
  g.strokeStyle = "#FFF";
  g.strokeText(text, x, y);
  g.fillStyle = INK;
  g.fillText(text, x, y);
}

export function drawCaption(g, { words, now }) {
  if (!words.length) return;
  const wide = (size) => {
    g.font = `500 ${size}px Inter, sans-serif`;
    return words.reduce((sum, w) => sum + g.measureText(w).width, 0) + (words.length - 1) * CAPTION.gap;
  };
  const size = Math.max(CAPTION.small, Math.min(CAPTION.size, (CAPTION.size * CAPTION.max) / wide(CAPTION.size)));
  let x = (W - wide(size)) / 2;
  g.textAlign = "left";
  words.forEach((word, i) => {
    const w = g.measureText(word).width;
    if (i === now) {
      g.fillStyle = INK;
      g.beginPath();
      g.roundRect(x - 16, CAPTION.y - size * 0.92, w + 32, size * 1.28, 26);
      g.fill();
      g.fillStyle = "#FFF";
      g.fillText(word, x, CAPTION.y);
    } else outlined(g, word, x, CAPTION.y);
    x += w + CAPTION.gap;
  });
}

export function drawSign(g, dish, by) {
  g.textAlign = "center";
  g.font = "500 34px Inter, sans-serif";
  const line = by + " · menyou.app", dishWide = g.measureText(dish).width;
  g.font = "400 23px Inter, sans-serif";
  const wide = Math.max(dishWide, g.measureText(line).width) + 84;
  g.beginPath();
  g.roundRect((W - wide) / 2, 1046, wide, 104, 52);
  g.fillStyle = "#FFF";
  g.fill();
  g.lineWidth = 2.6;
  g.strokeStyle = INK;
  g.stroke();
  g.fillStyle = INK;
  g.font = "500 34px Inter, sans-serif";
  g.fillText(dish, W / 2, 1092);
  g.fillStyle = GREY;
  g.font = "400 23px Inter, sans-serif";
  g.fillText(line, W / 2, 1127);
}

function drawHeads(g, heads, { turn, before, spoken, popped }) {
  const spots = heads.length > 1 ? BATTLE : ALONE, swapped = Math.min(1, spoken / SWAP_MS);
  const lead = (i) => (heads.length < 2 ? 1 : i === turn ? (before === turn ? 1 : swapped) : before === i ? 1 - swapped : 0);
  heads.map((head, i) => [head, i]).sort(([, a], [, b]) => lead(a) - lead(b)).forEach(([head, i]) => {
    const on = lead(i), away = i ? 1 : -1;
    if (heads.length < 2) return drawHead(g, head, { ...spots[0], scale: popped });
    drawHead(g, head, { ...spots[i], scale: popped * (QUIET + (LEAD - QUIET) * on), tilt: away * (-6 * on + FLINCH * (1 - on)) });
  });
}

export function drawClip(canvas, { look, heads, turn = 0, before = turn, dish, by, text, ms, elapsed, since = elapsed, long = ms }) {
  const g = canvas.getContext("2d"), playing = elapsed != null, seen = since ?? long;
  g.setTransform(CLIP.w / W, 0, 0, CLIP.h / H, 0, 0);
  g.fillStyle = "#FFF";
  g.fillRect(0, 0, W, H);
  drawDish(g, look, 1 + ZOOM * Math.min(1, seen / long));
  drawHeads(g, heads, { turn, before, spoken: playing ? elapsed : SWAP_MS, popped: since == null ? 1 : bounce(Math.min(1, since / POP_MS)) });
  g.textAlign = "center";
  g.font = "68px 'Nanum Pen Script', cursive";
  outlined(g, "MenYou", W / 2, 128);
  drawCaption(g, playing ? captionAt(text, ms, elapsed) : { ...captionAt(text, ms, 0), now: -1 });
  drawSign(g, dish, by);
}

export const preloadClip = (look, heads) => [look.drawing.src, look.blob, look.ink, ...heads.flatMap((h) => [h.face, h.openFace])].filter(Boolean).forEach(image);
