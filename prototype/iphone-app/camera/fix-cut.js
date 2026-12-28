import { make, onTap } from "../core/dom.js";
import { app } from "../core/app.js";
import { topBar } from "../core/sheets.js";
import { showPage, dropPage } from "../core/pages.js";
import { world } from "../world/world.js";
import { board, copyOf, cutAlong } from "./shot.js";

const ABOVE = 54, STEPS = 20, TOOLS = { pick: "Tap a thing", erase: "Erase", add: "Bring back" };

export function fixCut(shot, done) {
  const page = showPage("fixing cloth"), { width: w, height: h } = shot.mask, past = [], fit = Math.min(358 / w, 470 / h);
  let mask = copyOf(shot.mask), tool = shot.things ? "pick" : "add", brush = 22, line = null, isChanged = false;
  page.style.setProperty("--cloth", world.cloth("me"));
  page.innerHTML = `${topBar("Fix cut-out")}<div class="table"><canvas width="${w}" height="${h}" style="width:${w * fit}px;height:${h * fit}px" aria-label="Your photo"></canvas><i class="ring" hidden></i></div><div class="tools"></div>`;
  const canvas = page.querySelector("canvas"), pen = canvas.getContext("2d"), ring = page.querySelector(".ring"), kept = board(w, h);

  const show = () => {
    kept.pen.globalCompositeOperation = "source-over";
    kept.pen.clearRect(0, 0, w, h);
    kept.pen.drawImage(mask, 0, 0);
    kept.pen.globalCompositeOperation = "source-in";
    kept.pen.drawImage(shot.image, 0, 0, w, h);
    pen.globalAlpha = 1;
    pen.fillStyle = "#1A1A1A";
    pen.fillRect(0, 0, w, h);
    pen.globalAlpha = 0.4;
    pen.drawImage(shot.image, 0, 0, w, h);
    pen.globalAlpha = 1;
    pen.drawImage(kept.el, 0, 0);
  };
  const tools = () => {
    page.querySelector(".tools").innerHTML = `<div class="chips">${Object.entries(TOOLS).filter(([id]) => id !== "pick" || shot.things).map(([id, name]) => `<button type="button" class="chip" data-tap="tool" data-id="${id}" aria-pressed="${tool === id}">${name}</button>`).join("")}</div>${tool === "pick" ? '<p class="tip">Tap anything in the photo to add it or take it off</p>' : `<label class="brush"><i></i><input type="range" min="8" max="48" value="${brush}" aria-label="Brush size"><i class="big"></i></label>`}<div class="three"><button type="button" class="pill clear" data-tap="undo" ${past.length ? "" : "disabled"}>Undo</button><button type="button" class="pill clear" data-tap="over" ${isChanged ? "" : "disabled"}>Start over</button><button type="button" class="pill main" data-tap="done">Done</button></div><p class="tip soft">Two fingers to zoom and move</p>`;
    page.querySelector("input")?.addEventListener("input", (e) => { brush = +e.target.value; });
  };
  const change = (work) => { past.push(copyOf(mask)); if (past.length > STEPS) past.shift(); work(); isChanged = true; show(); tools(); };
  const spot = (e, up = 0) => { const box = canvas.getBoundingClientRect(); return { x: ((e.clientX - box.left) / box.width) * w, y: ((e.clientY - up * app.zoom() - box.top) / box.height) * h }; };
  const stroke = (from, to) => {
    const p = mask.getContext("2d");
    p.globalCompositeOperation = tool === "add" ? "source-over" : "destination-out";
    Object.assign(p, { lineCap: "round", lineWidth: (brush * 2) / fit, strokeStyle: "#FFF" });
    p.beginPath(); p.moveTo(from.x, from.y); p.lineTo(to.x + 0.01, to.y); p.stroke();
    p.globalCompositeOperation = "source-over";
  };
  const follow = (at) => { ring.hidden = false; Object.assign(ring.style, { width: `${brush * 2}px`, height: `${brush * 2}px`, left: `${canvas.offsetLeft + at.x * fit - brush}px`, top: `${canvas.offsetTop + at.y * fit - brush}px` }); };

  canvas.addEventListener("pointerdown", (e) => {
    if (tool === "pick") return;
    const up = e.pointerType === "touch" ? ABOVE : 0;
    past.push(copyOf(mask));
    if (past.length > STEPS) past.shift();
    line = { at: spot(e, up), up };
    canvas.setPointerCapture(e.pointerId);
    stroke(line.at, line.at); show(); follow(line.at);
  });
  canvas.addEventListener("pointermove", (e) => { if (!line) return; const to = spot(e, line.up); stroke(line.at, to); line.at = to; show(); follow(to); });
  for (const kind of ["pointerup", "pointercancel"]) canvas.addEventListener(kind, () => { if (!line) return; line = null; ring.hidden = true; isChanged = true; tools(); });
  canvas.addEventListener("click", (e) => {
    if (tool !== "pick") return;
    const at = spot(e), solid = (m) => m.getContext("2d").getImageData(Math.floor(at.x), Math.floor(at.y), 1, 1).data[3] > 127, thing = shot.things.find(solid);
    if (!thing) return app.toast("Nothing to pick up there. Try Erase or Bring back");
    change(() => { const p = mask.getContext("2d"); p.globalCompositeOperation = solid(mask) ? "destination-out" : "source-over"; p.drawImage(thing, 0, 0); p.globalCompositeOperation = "source-over"; });
  });
  onTap(page, {
    back: () => { dropPage(page); done(null); },
    tool: ({ id }) => { tool = id; tools(); },
    undo: () => { mask = past.pop(); show(); tools(); },
    over: () => change(() => { mask = copyOf(shot.found); }),
    done: () => {
      if (!past.length) { dropPage(page); return done(null); }
      const cut = cutAlong(shot.image, mask);
      if (!cut) return app.toast("Nothing's left on the plate. Bring something back");
      dropPage(page);
      done({ ...shot, mask, cut, food: null });
    }
  });
  show();
  tools();
}
export { make };
