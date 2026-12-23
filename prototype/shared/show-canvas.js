import { CLIP, W, H, image, drawDish, drawHead, drawCaption, drawSign, outlined, bounce } from "./clip-canvas.js";
import { captionAt } from "./captions.js";

const INK = "#1A1A1A", GREY = "#8A8A8A", POP_MS = 380, STAGGER_MS = 110;
const SPOTS = [[105, 392], [275, 376], [445, 376], [615, 392], [95, 545], [625, 545], [100, 720], [620, 720]];
const BIG = { x: 165, y: 650, size: 390 }, SMALL = { x: 200, y: 760, size: 320 };

const PLACES = { dish: BIG, winner: { x: 120, y: 545, size: 480 } };

const landed = (elapsed, i) => (elapsed == null ? 1 : bounce(Math.max(0, Math.min(1, (elapsed - i * STAGGER_MS) / POP_MS))));

function write(g, text, y, font, color = INK) {
  g.font = font;
  g.textAlign = "center";
  g.fillStyle = color;
  g.fillText(text, W / 2, y);
}

function food(g, src, x, y, size, turn, k) {
  const img = image(src);
  if (!img || k <= 0) return;
  g.save();
  g.translate(x, y);
  g.rotate((turn * Math.PI) / 180);
  g.scale(k, k);
  const h = (size * img.naturalHeight) / img.naturalWidth;
  g.drawImage(img, -size / 2, -h / 2, size, h);
  g.restore();
}

const paint = (g, src, alpha) => {
  const blob = image(src);
  if (blob) { g.globalAlpha = alpha; g.drawImage(blob, 60, 290, 600, 440); g.globalAlpha = 1; }
};

function ribbon(g, text, elapsed) {
  const k = landed(elapsed, 1);
  if (k <= 0) return;
  g.save();
  g.translate(W / 2, 372);
  g.rotate((-4 * Math.PI) / 180);
  g.scale(k, k);
  g.font = "88px 'Nanum Pen Script', cursive";
  g.textAlign = "center";
  const wide = g.measureText(text).width + 72;
  g.beginPath();
  g.roundRect(-wide / 2, -64, wide, 100, 18);
  g.fillStyle = "#F6DA8B";
  g.fill();
  g.lineWidth = 4;
  g.strokeStyle = INK;
  g.stroke();
  g.fillStyle = INK;
  g.fillText(text, 0, 12);
  g.restore();
}

const PICTURES = {
  roast(g, { blob }) {
    paint(g, blob, 0.7);
    write(g, "the sunday", 480, "150px 'Nanum Pen Script', cursive");
    write(g, "roast", 640, "230px 'Nanum Pen Script', cursive");
  },
  winner(g, { blob }) { paint(g, blob, 0.7); },
  title(g, { year, blob }) {
    paint(g, blob, 0.7);
    write(g, year, 610, "330px 'Nanum Pen Script', cursive");
  },
  count(g, { n, unit, images }, elapsed) {
    images.forEach((src, i) => food(g, src, ...SPOTS[i], 160, (i % 2 ? 7 : -7), landed(elapsed, i)));
    write(g, String(n), 588, "300 190px Inter, sans-serif");
    write(g, unit, 632, "500 36px Inter, sans-serif");
  },
  food(g, { line, images }, elapsed) {
    images.forEach((src, i, all) => food(g, src, W / 2 + (i - (all.length - 1) / 2) * 118, 405 + (i % 2) * 60, 230, (i - (all.length - 1) / 2) * 7, landed(elapsed, i)));
    write(g, line, 660, "118px 'Nanum Pen Script', cursive");
  },
  dish(g, { look }, elapsed, ms) { drawDish(g, look, 1 + 0.07 * Math.min(1, (elapsed == null ? ms : elapsed) / ms)); },
  end(g, { big = "review my plate" }) {
    write(g, big, 500, (big.length > 15 ? "104px" : "118px") + " 'Nanum Pen Script', cursive");
    write(g, "menyou.app", 575, "500 44px Inter, sans-serif", GREY);
  }
};

export function drawShow(canvas, { scene, head, elapsed, ms }) {
  const g = canvas.getContext("2d");
  g.setTransform(CLIP.w / W, 0, 0, CLIP.h / H, 0, 0);
  g.fillStyle = "#FFF";
  g.fillRect(0, 0, W, H);
  PICTURES[scene.picture](g, scene, elapsed, ms);
  drawHead(g, head, { ...(PLACES[scene.picture] || SMALL), scale: landed(elapsed, 0) });
  if (scene.award) ribbon(g, scene.award, elapsed);
  g.textAlign = "center";
  g.font = "68px 'Nanum Pen Script', cursive";
  outlined(g, "MenYou", W / 2, 128);
  drawCaption(g, elapsed == null ? { ...captionAt(scene.text, ms, 0), now: -1 } : captionAt(scene.text, ms, elapsed));
  if (scene.sign) drawSign(g, ...scene.sign);
}

export const preloadShow = (scenes) => scenes.flatMap((x) => [...(x.images || []), x.blob, ...(x.look ? [x.look.drawing.src, x.look.blob, x.look.ink] : [])]).filter(Boolean).forEach(image);
