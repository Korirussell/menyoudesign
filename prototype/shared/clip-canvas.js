import { HAT, LIP_LINE, jawStretch, headTilt } from "./chef-head.js";
import { ART } from "./assets.js";

export const CLIP = { w: 720, h: 1280 };
const INK = "#1A1A1A", GREY = "#8A8A8A", SCALE = 2.1, CENTER = { x: 360, y: 545 };
const HEAD = { x: 330, y: 700, size: 330 };
const images = {};
const hat = { puff: new Path2D(HAT.puff), folds: new Path2D(HAT.folds), band: new Path2D(HAT.band) };

function image(src) {
  if (!images[src]) { images[src] = new Image(); images[src].src = src; }
  return images[src].complete && images[src].naturalWidth ? images[src] : null;
}

function cover(g, img, x, y, w, h) {
  const k = Math.max(w / img.naturalWidth, h / img.naturalHeight), sw = w / k, sh = h / k;
  g.drawImage(img, (img.naturalWidth - sw) / 2, (img.naturalHeight - sh) / 2, sw, sh, x, y, w, h);
}

function bittenDish(d) {
  const img = image(d.src);
  if (!img) return null;
  const layer = document.createElement("canvas"), g = layer.getContext("2d");
  layer.width = d.w * SCALE;
  layer.height = d.h * SCALE;
  g.scale(SCALE, SCALE);
  if (d.lifted) { g.beginPath(); g.ellipse(d.w / 2, d.h / 2, d.w * 0.29, d.h * 0.36, 0, 0, 7); g.clip(); }
  cover(g, img, 0, 0, d.w, d.h);
  g.globalCompositeOperation = "destination-out";
  for (const c of d.holes) { g.beginPath(); g.arc(c.x, c.y, c.r, 0, 7); g.fill(); }
  return layer;
}

function drawDish(g, look) {
  const d = look.drawing;
  g.save();
  g.translate(CENTER.x, CENTER.y);
  g.scale(SCALE, SCALE);
  g.translate(-179, -146);
  const blob = look.blobOn && image(look.blob);
  if (blob) { g.globalAlpha = 0.55; g.drawImage(blob, 49, 50, 260, 210); g.globalAlpha = 1; }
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
    const fit = look.view === "photo" ? 0.88 : 1;
    const ink = look.bitten && image(look.ink);
    for (const layer of [dish, ink]) if (layer) g.drawImage(layer, (-d.w * fit) / 2, (-d.h * fit) / 2, d.w * fit, d.h * fit);
  }
  g.restore();
}

function drawHead(g, head) {
  const { x, y, size } = HEAD, face = image(head.face), loud = head.open ? head.loud || 0 : 0;
  image(head.openFace);
  if (!face) return;
  g.save();
  g.translate(x + size / 2, y + size * 0.9);
  g.rotate(((6 + headTilt(loud, head.side || 1)) * Math.PI) / 180);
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

function linesOf(g, text, max) {
  const lines = [""];
  for (const word of text.split(" ")) {
    const next = (lines[lines.length - 1] + " " + word).trim();
    if (g.measureText(next).width > max && lines[lines.length - 1]) lines.push(word);
    else lines[lines.length - 1] = next;
  }
  return lines;
}

function drawBubble(g, text) {
  g.font = "400 34px Inter, sans-serif";
  const lines = linesOf(g, text, 560), wide = Math.max(...lines.map((l) => g.measureText(l).width)) + 60, tall = lines.length * 44 + 32;
  g.beginPath();
  g.roundRect(360 - wide / 2, 1070, wide, tall, 34);
  g.fillStyle = "#FFF";
  g.fill();
  g.lineWidth = 2.6;
  g.strokeStyle = INK;
  g.stroke();
  g.fillStyle = INK;
  lines.forEach((l, i) => g.fillText(l, 360, 1070 + 50 + i * 44));
}

export function drawClip(canvas, { look, head, dish, by, text }) {
  const g = canvas.getContext("2d");
  g.fillStyle = "#FFF";
  g.fillRect(0, 0, CLIP.w, CLIP.h);
  g.textAlign = "center";
  g.fillStyle = INK;
  g.font = "84px 'Nanum Pen Script', cursive";
  g.fillText("MenYou", 360, 100);
  g.font = "500 38px Inter, sans-serif";
  g.fillText(dish, 360, 166);
  g.fillStyle = GREY;
  g.font = "300 26px Inter, sans-serif";
  g.fillText(by, 360, 206);
  drawDish(g, look);
  drawHead(g, head);
  drawBubble(g, text);
  g.fillStyle = GREY;
  g.font = "400 24px Inter, sans-serif";
  g.fillText("menyou.app", 360, 1254);
}

export const preloadClip = (look, head) => [look.drawing.src, look.blob, head.face, head.openFace].forEach(image);
