import { onTap, wait } from "../core/dom.js";
import { chefHead, setMouth } from "../core/chef-head.js";
import { plateSvg } from "../core/plates.js";
import { showPage, dropPage } from "../core/pages.js";
import { giantName } from "../feed/giant-name.js";
import { popHeart } from "../feed/like-pop.js";
import { Food } from "../feed/food.js";
import { biteFor } from "../feed/bites.js";
import { effect } from "../voice/speaker.js";
import * as sounds from "../voice/effects.js";

const SAMPLE = { food: "croffle", photo: "assets/food/croffle.webp", isCut: true, sizes: { me: "devour" } }, LOWER_RIGHT = 2, QUICK = 320, FRAME = 16;

export function firstLike(done) {
  const el = showPage("visit joining liking cloth"), food = new Food(SAMPLE);
  el.style.setProperty("--cloth", "#F0B4CB");
  el.innerHTML = `<div class="scroll fixed"><div class="headline">${giantName("Double tap to like", 354)}</div><p class="lead" aria-live="polite">Try it on this one.</p><button type="button" class="practice" data-tap="plate" aria-label="Double tap the croffle to like it"><span class="stage">${plateSvg("porcelain")}</span><span class="rings"><i></i><i></i></span><span class="biter">${chefHead("me", 92)}</span></button><i class="gap"></i><button type="button" class="pill clear" data-tap="next">Skip</button></div>`;
  const $ = (q) => el.querySelector(q), plate = $(".practice"), lead = $(".lead");
  $(".practice .stage").append(food.el);
  food.mark("me", biteFor(SAMPLE, "me", LOWER_RIGHT));
  let tapped = 0, isLiked = false;

  const chomp = async () => {
    const head = $(".biter .chef");
    plate.classList.add("biting");
    setMouth(head, 0.9);
    await wait(260);
    effect(sounds.crunch());
    food.eat("me", true);
    food.kick(1.6);
    const chewing = setInterval(() => food.tick(FRAME / 1000), FRAME);
    for (let i = 0; i < 4; i++) { setMouth(head, i % 2 ? 0.7 : 0); await wait(120); }
    setMouth(head, 0);
    plate.classList.remove("biting");
    setTimeout(() => clearInterval(chewing), 900);
  };
  const like = (e) => {
    isLiked = true;
    plate.classList.add("liked");
    popHeart(plate, e);
    chomp();
    $(".headline").innerHTML = giantName("That's a like", 354);
    lead.textContent = "Your chef takes a bite and sits down at the plate.";
    const next = $("[data-tap=next]");
    next.className = "pill main";
    next.textContent = "Let's eat";
  };
  onTap(el, {
    plate: (_, button, e) => {
      if (isLiked) return;
      if (tapped) { clearTimeout(tapped); return like(e); }
      tapped = setTimeout(() => { tapped = 0; if (!isLiked) lead.textContent = "One more, a little quicker."; }, QUICK);
    },
    next: () => { clearTimeout(tapped); dropPage(el); done(); }
  });
}
