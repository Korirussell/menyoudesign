import { FOOD } from "../conversation/food.js";
import { Slices } from "./slices.js";

const SCALE = 2, GAP = 5, FAST = 9, CENTRE = FOOD / 2;
const rad = (d) => (d * Math.PI) / 180;

export class Shares extends Slices {
  add(who, photo, ready = false) {
    const piece = this.pieces[who], image = new Image();
    piece.grown = ready ? 1 : 0;
    image.onload = () => { piece.image = image; this.drawn = ""; };
    image.src = `assets/photos/${photo}.webp`;
  }

  tick(dt) {
    for (const piece of this.bites) if (piece.image && piece.grown < 1) { piece.grown = Math.min(1, piece.grown + dt * FAST * (1.06 - piece.grown)); this.drawn = ""; }
    super.tick(dt);
  }

  draw(state = this.drawn) {
    if (!this.pieces) return;
    this.drawn = state;
    const { pen } = this;
    pen.setTransform(SCALE, 0, 0, SCALE, 0, 0);
    pen.globalCompositeOperation = "source-over";
    pen.clearRect(0, 0, FOOD, FOOD);
    for (const { image, grown, start, end, gone } of this.bites) {
      if (!image) continue;
      const middle = rad((start + end) / 2), far = CENTRE * (1 - gone);
      pen.save();
      pen.translate(CENTRE + Math.cos(middle) * GAP, CENTRE + Math.sin(middle) * GAP);
      pen.beginPath();
      pen.moveTo(0, 0);
      pen.arc(0, 0, far, rad(start), rad(end));
      pen.closePath();
      pen.clip();
      pen.scale(grown, grown);
      pen.drawImage(image, -CENTRE, -CENTRE, FOOD, FOOD);
      pen.restore();
    }
  }
}
