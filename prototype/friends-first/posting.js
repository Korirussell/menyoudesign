import { make } from "../conversation/dom.js";
import { plate } from "../conversation/plates.js";
import { shutter } from "../conversation/sounds.js";
import { screen, button, line, listed } from "./people.js";

export function postingScreen(app) {
  const { groups, friends } = app.state, { mine } = app.words, el = screen(app, { title: mine.name.toLowerCase(), cloth: app.people.you.cloth, back: () => app.close(), look: "posting" }), body = el.querySelector(".body");
  const ready = groups.filter((g) => !g.waiting?.includes("you"));
  let picked = ready[0]?.id;
  const all = friends.length ? `All ${friends.length} friends see it.` : "Nobody sees it until you add a friend.";
  body.append(make(`<div class="serving">${plate("porcelain")}<img src="assets/photos/${mine.photo}.webp" alt=""></div>`));
  if (app.rule === "pick" && ready.length) {
    const who = make(`<fieldset class="racing"><legend>Who's racing?</legend></fieldset>`), draw = () => who.querySelectorAll("button").forEach((one) => one.setAttribute("aria-pressed", String(one.value === (picked || ""))));
    who.append(...[...ready, { id: "", name: "Nobody, just sharing" }].map((group) => {
      const one = button(group.name, () => { picked = group.id; draw(); }, "pill");
      one.value = group.id;
      return one;
    }));
    draw();
    body.append(who, line(all));
  } else if (app.rule === "five") body.append(line(`${all} The first five to eat finish the plate.`));
  else body.append(line(ready.length ? `${all} It counts in ${listed(ready.map((g) => g.name))}.` : all));
  body.append(button("Post it", () => { shutter(); app.postMine(picked); }, "go"));
  return el;
}
