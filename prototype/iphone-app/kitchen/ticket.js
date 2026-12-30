import { esc } from "../core/dom.js";
import { chefHead } from "../core/chef-head.js";
import { world } from "../world/world.js";
import { list, short, sentence } from "../world/orders.js";

const MOST = 3;
export const heads = (who, size) => `<span class="heads">${who.slice(0, MOST).map((id) => chefHead(id, size)).join("")}${who.length > MOST ? `<em>${who.length - MOST} more</em>` : ""}</span>`;

export function ticketHtml(ticket, { fresh = false } = {}) {
  const dish = world.dish(ticket.dish), { who } = ticket, mine = dish.who !== "me", told = `${who.length > 1 ? `${who.length} friends know` : `${world.name(who[0])} knows`}`, says = ticket.isCooking ? (mine ? "on the way" : told) : mine ? "you asked" : who.length > 1 ? `${who.length} friends want this` : `${world.name(who[0])} wants this`;
  return `<button type="button" class="ticket${ticket.isCooking ? " cooking" : ""}${fresh ? " fresh" : ""}" data-tap="ticket" data-id="${ticket.id}" aria-label="${esc(`${sentence(list(who))}: ${dish.name}${ticket.isCooking ? ", cooking now" : ""}`)}"><span class="torn"><img src="${dish.photo}" alt=""><b>${esc(short(dish))}</b><i>${esc(says)}</i>${mine ? "" : heads(who, 38)}</span>${ticket.isCooking ? `<em class="stamp">${ticket.day ? ticket.day.toLowerCase() : "cooking"}</em>` : ""}</button>`;
}

export const rail = (tickets, { empty = "", fresh = null, more = "" } = {}) => `<div class="rail"><div class="hung${more ? " theirs" : ""}">${tickets.map((t) => ticketHtml(t, { fresh: t.id === fresh })).join("") || (more ? "" : `<p class="ticket none"><span class="torn">${esc(empty)}</span></p>`)}${!more && tickets.length ? '<span class="ticket blank" aria-hidden="true"><span class="torn"></span></span>' : ""}${more ? `<button type="button" class="ticket blank" data-tap="menu-card"><span class="torn"><u>+</u><b>${esc(more)}</b></span></button>` : ""}</div><i class="bar"></i></div>`;
