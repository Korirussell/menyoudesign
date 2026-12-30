import { esc } from "../core/dom.js";
import { chefHead } from "../core/chef-head.js";
import { world } from "../world/world.js";
import { list, short, sentence } from "../world/orders.js";

const MOST = 3;
export const heads = (who, size) => `<span class="heads">${who.slice(0, MOST).map((id) => chefHead(id, size)).join("")}${who.length > MOST ? `<em>+${who.length - MOST}</em>` : ""}</span>`;

export function ticketHtml(ticket, { fresh = false } = {}) {
  const dish = world.dish(ticket.dish), says = `${sentence(list(ticket.who))} ${ticket.who.length > 1 || ticket.who[0] === "me" ? "want" : "wants"}`;
  return `<button type="button" class="ticket${ticket.isCooking ? " cooking" : ""}${fresh ? " fresh" : ""}" data-tap="ticket" data-id="${ticket.id}" aria-label="${esc(`${says} ${dish.name}${ticket.isCooking ? ", cooking now" : ""}`)}"><span class="torn">${heads(ticket.who, 26)}<img src="${dish.photo}" alt=""><b>${esc(short(dish))}</b></span>${ticket.isCooking ? '<i class="stamp">cooking</i>' : ""}</button>`;
}

export const rail = (tickets, { empty = "", fresh = null } = {}) => `<div class="rail"><div class="hung">${tickets.map((t) => ticketHtml(t, { fresh: t.id === fresh })).join("") || `<p class="ticket none"><span class="torn">${esc(empty)}</span></p>`}</div><i class="bar"></i></div>`;
