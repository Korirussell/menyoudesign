import { onTap, any } from "../core/dom.js";
import { app } from "../core/app.js";
import { plateSvg } from "../core/plates.js";
import { showSheet, closeSheet, title } from "../core/sheets.js";
import { world, changed } from "../world/world.js";

const ALL = ["star", "heart", "sparkle", "steam", "egg", "toast", "moon", "zzz", "chili", "yum", "snow", "gift"], MOST = 5, SIZE = 50, SPOTS = [[24, 22], [284, 30], [40, 214], [268, 206], [150, 226]], WIDE = 358, TALL = 292;

app.openStickers = (dish) => {
  let list = dish.stickers.map((s) => ({ ...s })), held = null;
  const { inside } = showSheet("fitted", `<div class="stack wide stickers"><div class="count">${title("Stickers")}<span></span></div><div class="board cloth" style="--cloth:${world.cloth(dish.who)}">${plateSvg(dish.isCut ? dish.plate : "photo")}<img class="${dish.isCut ? "ascut" : "asphoto"}" src="${dish.photo}" alt=""><div class="stuck"></div></div><p class="tip soft">Drag to move · tap one to take it off</p><div class="six"></div><button type="button" class="pill main" data-tap="done">Done</button></div>`, { name: "Stickers" });
  const stuck = inside.querySelector(".stuck"), draw = () => {
    inside.querySelector(".count span").textContent = `${list.length} of ${MOST}`;
    stuck.innerHTML = list.map((s) => `<button type="button" data-id="${s.id}" aria-label="${s.id} sticker, tap to take it off" style="left:${s.x}px;top:${s.y}px;transform:rotate(${s.turn}deg)"><img src="assets/stickers/${s.id}.svg" alt="" draggable="false"></button>`).join("");
    inside.querySelector(".six").innerHTML = ALL.map((id) => `<button type="button" data-tap="add" data-id="${id}" aria-label="Add ${id}" class="${list.some((s) => s.id === id) ? "on" : ""}"><img src="assets/stickers/${id}.svg" alt=""></button>`).join("");
  };
  onTap(inside, {
    add: ({ id }) => {
      if (list.some((s) => s.id === id)) { list = list.filter((s) => s.id !== id); return draw(); }
      if (list.length >= MOST) return app.toast("Up to 5 stickers");
      const [x, y] = SPOTS.find(([a, b]) => !list.some((s) => Math.hypot(s.x - a, s.y - b) < SIZE)) || SPOTS[4];
      list.push({ id, x, y, turn: Math.round(any(-15, 15)) });
      draw();
    },
    done: () => { dish.stickers = list; closeSheet(); changed({ dish: dish.id }); }
  });
  stuck.addEventListener("pointerdown", (e) => { const el = e.target.closest("button"); if (!el) return; const s = list.find((one) => one.id === el.dataset.id); held = { el, s, x: e.clientX, y: e.clientY, from: { ...s }, moved: false }; el.setPointerCapture(e.pointerId); });
  stuck.addEventListener("pointermove", (e) => {
    if (!held) return;
    const dx = (e.clientX - held.x) / app.zoom(), dy = (e.clientY - held.y) / app.zoom();
    if (!held.moved && Math.hypot(dx, dy) < 4) return;
    held.moved = true;
    held.s.x = Math.min(WIDE - SIZE, Math.max(0, held.from.x + dx)); held.s.y = Math.min(TALL - SIZE, Math.max(0, held.from.y + dy));
    held.el.style.left = `${held.s.x}px`; held.el.style.top = `${held.s.y}px`;
  });
  stuck.addEventListener("pointerup", () => { if (held && !held.moved) { list = list.filter((s) => s !== held.s); draw(); } held = null; });
  draw();
};
