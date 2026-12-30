import { onTap } from "../core/dom.js";
import { app } from "../core/app.js";
import { chefHead } from "../core/chef-head.js";
import { showPage, dropPage } from "../core/pages.js";
import { topBar, closeSheet } from "../core/sheets.js";
import { world, onChange } from "../world/world.js";
import { effect } from "../voice/speaker.js";
import { poke } from "../voice/gibberish.js";
import { handle, standing, menu, friendTaps } from "../friends/person-row.js";
import { menuCard, owned, trim } from "./menu-card.js";

app.openProfile = (who) => {
  if (who === "me") { closeSheet(true); return app.go("you"); }
  app.hush();
  const page = showPage("visit cloth profile");
  page.style.setProperty("--cloth", world.cloth(who));
  const draw = () => {
    const at = page.querySelector(".scroll")?.scrollTop || 0, { name } = world.face(who), isFriend = world.standing(who) === "friends";
    page.innerHTML = `${topBar("")}<div class="scroll"><div class="whom"><button type="button" data-tap="poke" aria-label="Poke ${name}">${chefHead(who, 96)}</button><p>${handle(who)}</p><span>${standing(who)}${menu(who)}</span></div>${menuCard({ title: `${owned(who)} MenYou`, under: "This week", dishes: world.menuOf(who), empty: isFriend ? "Nothing on the menu yet." : `Be friends and ${name}'s food shows up here.` })}</div>`;
    trim(page);
    page.querySelector(".scroll").scrollTop = at;
  };
  const stop = onChange(draw), leave = () => { stop(); dropPage(page); };
  onTap(page, {
    ...friendTaps,
    back: leave,
    pick: ({ dish }) => { leave(); app.showDish(dish); },
    poke: (_, head) => { effect(poke(who)); head.animate([{ transform: "none" }, { transform: "translateY(-12%)" }, { transform: "none" }], 160); }
  });
  draw();
};

app.showDish = (id) => {
  closeSheet(true);
  if (app.isWhole) app.feed.whole.close(id);
  app.dishInFront = id;
  app.go("feed");
};
