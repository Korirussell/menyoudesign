import { make } from "./dom.js";
import { drawn } from "./things.js";
import { ICONS } from "./marks.js";
import { pop } from "./sounds.js";

const CRAYONS = ["#E5392B", "#2F62C9", "#2E8B4E", "#1A1A1A"], ROOM = 10, LEAST = 4;
const MOST_X = 330, LEAST_X = 60, TOP = 165, BOTTOM = 500;

export function leaveSomething(app, post, at) {
  const body = make(`<section class="sheet leave"><h3>Leave something</h3><div class="tray"></div></section>`), tray = body.querySelector(".tray"), spot = { x: Math.max(LEAST_X, Math.min(MOST_X, at.x)), y: Math.max(TOP, Math.min(BOTTOM, at.y)) };
  const drop = (thing) => { app.closeSheet(); post.things.put({ ...thing, at: { ...spot, r: Math.round(Math.random() * 24 - 12) } }, app.me, "left", true); pop(); };
  const choice = (label, art, act) => { const b = make(`<button type="button"><span class="art">${art}</span><span>${label}</span></button>`); b.onclick = act; tray.append(b); };
  choice("Crayon", drawn({ kind: "doodle", of: "smile", colour: CRAYONS[0] }), () => { app.closeSheet(); scribble(app, post); });
  choice("Napkin", `<span class="paper">hi</span>`, () => write(body, (says) => drop({ kind: "napkin", says })));
  choice("Hot sauce", drawn({ kind: "sauce" }), () => drop({ kind: "sauce" }));
  choice("Fork", drawn({ kind: "fork" }), () => drop({ kind: "fork" }));
  app.openSheet(body, "Leave something");
}

function write(body, done) {
  body.querySelector("h3").textContent = "Write on a napkin";
  const form = make(`<form><input maxlength="28" placeholder="keep it short" autocomplete="off" aria-label="Napkin note"><button class="send" aria-label="Leave it">${ICONS.play}</button></form>`);
  form.onsubmit = (e) => { e.preventDefault(); const says = form.querySelector("input").value.trim(); if (says) done(says); };
  body.querySelector(".tray").replaceWith(form);
  form.querySelector("input").focus({ preventScroll: true });
}

function scribble(app, post) {
  const pad = make(`<div class="pad"><svg aria-hidden="true"></svg><div class="crayons">${CRAYONS.map((c, i) => `<button type="button" style="--c:${c}" aria-label="Crayon ${i + 1}" aria-pressed="${!i}"></button>`).join("")}<button type="button" class="finish">Done</button></div></div>`);
  const sheet = pad.querySelector("svg"), strokes = [];
  let colour = CRAYONS[0], line = null;
  const at = (e) => { const box = pad.getBoundingClientRect(), k = box.width / pad.offsetWidth; return [(e.clientX - box.left) / k, (e.clientY - box.top) / k].map((v) => Math.round(v * 10) / 10); };
  app.busy = true;
  sheet.addEventListener("pointerdown", (e) => {
    sheet.setPointerCapture(e.pointerId);
    line = { points: [at(e)], colour, el: document.createElementNS("http://www.w3.org/2000/svg", "path") };
    line.el.setAttribute("stroke", colour);
    sheet.append(line.el);
  });
  sheet.addEventListener("pointermove", (e) => { if (!line) return; line.points.push(at(e)); line.el.setAttribute("d", path(line.points)); });
  const lift = () => { if (line && line.points.length > LEAST) strokes.push(line); else line?.el.remove(); line = null; };
  sheet.addEventListener("pointerup", lift);
  sheet.addEventListener("pointercancel", lift);
  pad.querySelectorAll(".crayons button:not(.finish)").forEach((b, i, all) => { b.onclick = () => { colour = CRAYONS[i]; all.forEach((o) => o.setAttribute("aria-pressed", o === b)); }; });
  pad.querySelector(".finish").onclick = () => {
    pad.remove();
    app.busy = false;
    for (const c of CRAYONS) {
      const same = strokes.filter((s) => s.colour === c);
      if (!same.length) continue;
      const all = same.flatMap((s) => s.points), [xs, ys] = [0, 1].map((k) => all.map((p) => p[k])), x = Math.min(...xs) - ROOM, y = Math.min(...ys) - ROOM, w = Math.max(...xs) - x + ROOM, h = Math.max(...ys) - y + ROOM;
      post.things.put({ kind: "scribble", colour: c, paths: same.map((s) => path(s.points)), box: { x, y, w, h }, at: { x: x + w / 2, y: y + h / 2, r: 0 } }, app.me, "left");
    }
    if (strokes.length) app.toast("Left on the cloth");
  };
  post.el.append(pad);
}

const path = (points) => `M${points.map((p) => p.join(" ")).join("L")}`;
