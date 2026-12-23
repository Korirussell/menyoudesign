import { CLIP, drawDish, drawHead } from "./clip-canvas.js";

const W = 720, H = 1280, INK = "#1A1A1A", GREY = "#8A8A8A";
const DISH = { zoom: 0.8, down: 130 }, HEAD = { x: 400, y: 747, size: 257 }, LINK = { x: 130, y: 1010, w: 460, h: 92 };

export function drawPlateCard(canvas, { look, head, dish }) {
  const g = canvas.getContext("2d");
  g.setTransform(CLIP.w / W, 0, 0, CLIP.h / H, 0, 0);
  g.fillStyle = "#FFF";
  g.fillRect(0, 0, W, H);
  g.save();
  g.translate(0, DISH.down);
  drawDish(g, look, DISH.zoom);
  g.restore();
  drawHead(g, head, HEAD);
  g.textAlign = "center";
  g.fillStyle = INK;
  g.font = "112px 'Nanum Pen Script', cursive";
  g.fillText("review my plate", W / 2, 236);
  g.fillStyle = GREY;
  g.font = "400 28px Inter, sans-serif";
  g.fillText(dish + " · menyou.app", W / 2, 284);
  g.setLineDash([12, 10]);
  g.lineWidth = 3;
  g.strokeStyle = GREY;
  g.fillStyle = "#FFF";
  g.beginPath();
  g.roundRect(LINK.x, LINK.y, LINK.w, LINK.h, LINK.h / 2);
  g.fill();
  g.stroke();
  g.setLineDash([]);
  g.fillStyle = GREY;
  g.fillText("your link sticker goes here", W / 2, LINK.y + 56);
}
