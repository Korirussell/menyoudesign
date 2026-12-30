const frames = Object.fromEntries([...document.querySelectorAll("iframe")].map((frame) => [frame.dataset.look, frame])), other = { french: "cloth", cloth: "french" };
const together = document.getElementById("together"), lights = document.getElementById("lights"), tabs = [...document.querySelectorAll("[role=tab]")];
const isOn = (button) => button.getAttribute("aria-pressed") === "true", flip = (button) => button.setAttribute("aria-pressed", !isOn(button));
const send = (look, what) => frames[look].contentWindow.postMessage(what, "*");
let leads = "french", front = null;

addEventListener("message", ({ source, data }) => {
  const from = Object.keys(frames).find((look) => frames[look].contentWindow === source);
  if (!from || !data) return;
  if (data.touched && leads !== from) { leads = from; send(other[from], { quiet: true }); }
  if (data.dish && from === leads) { front = data.dish; if (isOn(together)) send(other[from], { dish: data.dish }); }
});
together.addEventListener("click", () => { flip(together); if (isOn(together) && front) send(other[leads], { dish: front }); });
lights.addEventListener("click", () => { flip(lights); for (const look in frames) send(look, { isDark: isOn(lights) }); });
for (const tab of tabs) tab.addEventListener("click", () => {
  for (const each of tabs) { each.setAttribute("aria-selected", each === tab); document.querySelector(`figure[data-look=${each.dataset.look}]`).toggleAttribute("data-off", each !== tab); }
  if (leads !== tab.dataset.look) { send(leads, { quiet: true }); leads = tab.dataset.look; }
});
