import { PHONE } from "../feed/room.js";

const SMALLEST = 667, FULL = 844;
export const isPocket = () => innerWidth <= 820;
export let zoom = 1;

export function fitPhone() {
  const phone = document.getElementById("phone"), holder = document.getElementById("holder");
  if (isPocket()) {
    PHONE.h = Math.min(FULL, Math.max(SMALLEST, Math.round((innerHeight / innerWidth) * 390)));
    zoom = Math.min(innerWidth / 390, innerHeight / PHONE.h);
  } else {
    PHONE.h = FULL;
    zoom = Math.min(1, (innerHeight - 56) / FULL);
  }
  phone.style.height = `${PHONE.h}px`;
  phone.style.setProperty("--tall", `${PHONE.h}px`);
  phone.style.transform = `scale(${zoom})`;
  phone.classList.toggle("bezel", !isPocket());
  holder.style.width = `${390 * zoom}px`;
  holder.style.height = `${PHONE.h * zoom}px`;
  if (isPocket()) { holder.style.left = `${(innerWidth - 390 * zoom) / 2}px`; holder.style.top = `${Math.max(0, (innerHeight - PHONE.h * zoom) / 2)}px`; } else holder.style.left = holder.style.top = "";
}

const SIGNS = '<svg width="68" height="13" viewBox="0 0 68 13" fill="currentColor"><rect x="0" y="8" width="3" height="5" rx="1"/><rect x="5" y="5.5" width="3" height="7.5" rx="1"/><rect x="10" y="3" width="3" height="10" rx="1"/><rect x="15" y="0" width="3" height="13" rx="1"/><path d="M29.5 12.4l2.3-2.8a3.6 3.6 0 0 0-4.6 0zM23 5.3l1.6 1.8a7.6 7.6 0 0 1 9.8 0L36 5.3a10 10 0 0 0-13 0z"/><rect x="42.6" y=".6" width="22" height="11.8" rx="3.6" fill="none" stroke="currentColor" stroke-opacity=".45" stroke-width="1.1"/><rect x="44.3" y="2.3" width="18.6" height="8.4" rx="2.1"/><path d="M66 4.4v4.2c1.2-.4 1.7-1.2 1.7-2.1S67.200 4.800 66 4.400z" opacity=".5"/></svg>';
export function clockIn() {
  const bar = document.getElementById("statusbar"), show = () => { bar.innerHTML = `<span>${new Date().toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }).replace(/ [AP]M/, "")}</span>${SIGNS}`; };
  show();
  setInterval(show, 20000);
}
