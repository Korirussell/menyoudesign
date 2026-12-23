import { ITEMS, SOURCES, SUGGEST, SAY, XP, STICKER_PACKS, lab } from "../../shared/data.js";
import { LATER } from "../../shared/flags.js";
import { CROFFLE, PHOTO, stickerImg } from "../../shared/assets.js";
import { TABLE_BG } from "../../shared/tables.js";
import { ingredientChips } from "../../shared/ingredients.js";
import { labelView } from "../../shared/context.js";
import { foodNamed, timesMade, timesLine } from "../../shared/food.js";
import { dishView, VIEWS, MAX_STICKERS, STICKER_SIZE } from "../../shared/dish-view.js";

const STEPS = ["snap", "cut", "ready", "style"];
const MAX_LABELS = 4, CAP_MIN_MS = 1000, CAP_MAX_MS = 15000, CARD_W = 358, CARD_H = 292;
const PANELS = [["view", "View"], ["table", "Background"], ["stickers", "Stickers"], ...(LATER ? [["labels", "Labels"]] : [])];
const SETTINGS = ["plain", "check", "marble", "picnic", "butcher", "tatami"];
const PHOTO_VIEWS = ["frame", "photo"];
const cutOf = (c) => (c.noCut ? PHOTO : CROFFLE);
const camPost = (c) => ({ hasPlate: true, img: cutOf(c), full: PHOTO, blob: "mango", rot: c.rot, view: c.view, table: c.table, stickers: c.stickers });
const camCaption = (c) => (c.capKind === "voice" && c.capVoice
  ? { cap: SAY.caption, capKind: "voice", capDur: "0:" + ("0" + Math.round(c.capVoice.ms / 1000)).slice(-2) }
  : { cap: (c.cap || "").trim(), capKind: "typed", capDur: "" });
const withLabels = (c) => c.ingredients.map((x) => c.labels.find((l) => l.t === x.t) || x).concat(c.labels.filter((l) => !c.ingredients.some((x) => x.t === l.t))).map(({ t, sub }) => ({ t, sub, amount: "" }));
const relabel = (labels) => labels.map((x, j) => lab(j, x.t, x.sub, x.px, x.py));

export default {
  methods: {
    openCam() {
      const last = this.state.posts.filter((p) => p.who === "me").sort((a, b) => a.mins - b.mins)[0];
      this.go({ s: "cam" });
      this.setState({ capRec: null, adding: null, cam: { ingredients: SAY.guess.ingredients.map((t) => ({ t, sub: "", amount: "" })), checked: false, step: "snap", source: LATER ? (last && last.source) || "cooked" : null, table: LATER ? this.state.table : SETTINGS[(SETTINGS.indexOf(last && last.table) + 1) % SETTINGS.length], group: last && this.state.groups.some((g) => g.id === last.group) ? last.group : null, rot: -6, view: "plate", panel: "view", noCut: false, cutFailed: false, stickers: [], labels: [], name: SAY.guess.dish, cap: "", capKind: "voice", capVoice: null } });
    },
    setCam(patch) { this.setState({ cam: { ...this.state.cam, ...patch } }); },
    addSticker(id) {
      const c = this.state.cam;
      if (c.stickers.length >= MAX_STICKERS) return this.toast("Up to 5 stickers");
      const n = c.stickers.length, x = [24, 284, 40, 268, 150][n], y = [22, 30, 214, 206, 226][n];
      this.setCam({ stickers: c.stickers.concat([{ id, x, y, rot: Math.round(Math.random() * 30 - 15) }]) });
    },
    grabSticker(i, e) {
      const x0 = e.clientX, y0 = e.clientY, start = this.state.cam.stickers[i];
      let moved = 0;
      const move = (ev) => {
        const dx = ev.clientX - x0, dy = ev.clientY - y0;
        moved = Math.max(moved, Math.abs(dx) + Math.abs(dy));
        const x = Math.max(-10, Math.min(CARD_W - STICKER_SIZE + 10, start.x + dx)), y = Math.max(-10, Math.min(CARD_H - STICKER_SIZE + 10, start.y + dy));
        this.setCam({ stickers: this.state.cam.stickers.map((k, j) => (j === i ? { ...k, x, y } : k)) });
      };
      const up = () => {
        removeEventListener("pointermove", move);
        if (moved < 5) this.setCam({ stickers: this.state.cam.stickers.filter((_, j) => j !== i) });
      };
      addEventListener("pointermove", move);
      addEventListener("pointerup", up, { once: true });
    },
    startCapRec(keep) {
      if (this.state.capRec) return;
      this.stopPlay();
      this.setState({ capRec: { ms: 0 } });
      this._keepCap = keep;
      clearInterval(this._capT);
      this._capT = setInterval(() => {
        const r = this.state.capRec;
        if (!r) return clearInterval(this._capT);
        if (r.ms + 100 >= CAP_MAX_MS) return this.endCapRec();
        this.setState({ capRec: { ms: r.ms + 100 } });
      }, 100);
      addEventListener("pointerup", () => this.endCapRec(), { once: true });
    },
    endCapRec() {
      const r = this.state.capRec;
      clearInterval(this._capT);
      if (!r) return;
      this.setState({ capRec: null });
      if (r.ms < CAP_MIN_MS) return this.toast("Hold a little longer · at least 1 second");
      this._keepCap(r.ms + 100);
    },
    seersOf(group) {
      const { friends, blocked, groups } = this.state, only = groups.find((g) => g.id === group);
      return friends.filter((who) => !blocked[who] && (!only || only.members.includes(who)));
    },
    postDish() {
      const c = this.state.cam;
      const dish = (c.name || "").trim() || SAY.guess.dish;
      const id = "m" + Date.now(), seers = this.seersOf(c.group);
      const post = {
        id, who: "me", dish, food: foodNamed(dish, this.state.posts, SAY.guess.food), source: c.source, group: c.group, recipe: null, askedBy: [], verdict: null, ingredients: LATER ? withLabels(c) : [], checked: c.checked, ...camCaption(c), hasPlate: true, img: cutOf(c), full: PHOTO, blob: "mango",
        ago: "now", mins: 0, days: 0, labels: c.labels, reviews: [], bites: [], table: c.table, rot: c.noCut ? 0 : c.rot, view: c.view, stickers: c.stickers
      };
      this.setState({ posts: [post, ...this.state.posts] });
      this.keepStreaks(c.group);
      this.setCam({ step: "done", id });
      clearTimeout(this._dropT);
      clearTimeout(this._biteT);
      if (seers.includes(SAY.autoBite.author)) this._biteT = setTimeout(() => this.friendBites(id, SAY.autoBite.author), SAY.autoBite.afterSeconds * 1000);
      if (seers.includes(SAY.auto.author)) this._dropT = setTimeout(() => this.friendReviews(post), SAY.auto.afterSeconds * 1000);
    },
    friendReviews(post) {
      const who = SAY.auto.author, s = this.state;
      const posts = s.posts.map((p) => (p.id === post.id ? { ...p, reviews: p.reviews.concat([{ who, kind: "voice", text: SAY.auto.transcript, dur: "0:05" }]), bites: p.bites.includes(who) ? p.bites : p.bites.concat([who]) } : p));
      const notifs = [{ k: "n" + Date.now(), kind: "review", icon: "mic", who, text: who + " reviewed your " + post.dish, sub: "just now", go: "dish:" + post.id }, ...s.notifs];
      this.setState({ posts, notifs, drop: { post: post.id, who } });
      this.friendKeeps(who);
      this.gainXp(XP.reviewReceived, who + " reviewed your " + post.dish);
    }
  },

  vals({ s, self, lvl, friendsShown, headOf, LEVELS }) {
    const cam = s.cam || { step: "snap", labels: [], table: "plain", rot: -6, view: "plate", panel: "view", stickers: [], ingredients: [], capKind: "voice", source: "cooked" };
    const food = foodNamed(cam.name || "", s.posts, SAY.guess.food), posted = s.posts.find((p) => p.id === cam.id), draft = { who: "me", mins: 0, food, source: cam.source };
    const groups = s.groups.filter((g) => g.members.length), seers = self.seersOf(cam.group), dressing = cam.step === "style", look = dishView(camPost(cam));
    const cc = {
      ...look, img: cutOf(cam),
      stickers: look.stickers.map((k, i) => (dressing ? { ...k, cls: "stk", grab: (e) => self.grabSticker(i, e) } : { ...k, css: k.css + ";pointer-events:none" })),
      labels: cam.labels.map((l, i) => ({ ...labelView(l), remove: () => dressing && self.setCam({ labels: relabel(cam.labels.filter((_, j) => j !== i)) }) }))
    };
    return {
      cc, openCam: () => self.openCam(),
      camExtras: LATER, camPlain: !LATER, camHasGroups: friendsShown.length > 0 && groups.length > 0,
      camGroups: [{ id: null, name: "All friends" }, ...groups].map((g) => ({ name: g.name, on: cam.group === g.id, bg: cam.group === g.id ? "#1A1A1A" : "#FFF", fg: cam.group === g.id ? "#FFF" : "#1A1A1A", pick: () => self.setCam({ group: g.id }) })),
      camRank: () => { self.root("feed"); self.openTell(cam.id); },
      camSnap: cam.step === "snap", camCut: cam.step === "cut", camReady: cam.step === "ready", camStyle: cam.step === "style", camDone: cam.step === "done",
      photo: PHOTO, croffle: CROFFLE, camThumb: cutOf(cam),
      camCutFine: !cam.noCut, camCanTurn: !look.photoOn, camFramed: cam.noCut && !cam.cutFailed, camCutFailed: !!cam.cutFailed,
      useFrame: () => self.setCam({ noCut: true, view: "frame" }), useCut: () => self.setCam({ noCut: false, view: "plate" }),
      camSources: SOURCES.map((x) => ({ name: x.name, bg: cam.source === x.id ? "#1A1A1A" : "#FFF", fg: cam.source === x.id ? "#FFF" : "#1A1A1A", pick: () => self.setCam({ source: x.id }) })),
      camSourceHint: LATER && SOURCES.find((x) => x.id === cam.source).hint + (cam.source === "cooked" ? " · gets the chef's hat badge" : ""),
      camTimes: timesLine(posted ? timesMade(s.posts, posted) : timesMade([draft, ...s.posts], draft), draft),
      camChips: ingredientChips(self, cam.ingredients, (ingredients) => self.setCam({ ingredients, checked: true })), camGuessed: cam.checked ? "tap one to remove it" : "guessed from the photo, tap one if it's wrong",
      camPanels: PANELS.map(([id, label]) => ({ label, bg: cam.panel === id ? "#1A1A1A" : "#FFF", fg: cam.panel === id ? "#FFF" : "#1A1A1A", pick: () => self.setCam({ panel: id }) })),
      panelView: cam.panel === "view", panelTable: cam.panel === "table", panelStickers: cam.panel === "stickers", panelLabels: cam.panel === "labels",
      camViews: VIEWS.filter(([id]) => (cam.noCut ? PHOTO_VIEWS.includes(id) : id !== "frame")).map(([id, label]) => ({
        label, bd: cam.view === id ? "#1A1A1A" : "#E4E4E4", pick: () => self.setCam({ view: id }),
        src: PHOTO_VIEWS.includes(id) ? PHOTO : CROFFLE,
        frame: { plate: "border-radius:50%;border:1.2px solid #1A1A1A;background:#FFF", square: "border-radius:9px;border:1.2px solid #1A1A1A;background:#FFF", sticker: "", photo: "", frame: "border:1.2px solid #1A1A1A;background:#FFF;padding:5px" }[id],
        imgCss: PHOTO_VIEWS.includes(id) ? "width:100%;height:100%;object-fit:cover;border-radius:4px" : "width:34px;" + (id === "sticker" ? "filter:drop-shadow(1.5px 0 0 #FFF) drop-shadow(-1.5px 0 0 #FFF) drop-shadow(0 1.5px 0 #FFF) drop-shadow(0 -1.5px 0 #FFF) drop-shadow(0 1px 2px rgba(0,0,0,.3))" : "")
      })),
      stickerCount: (cam.stickers || []).length + " of " + MAX_STICKERS,
      stickerTiles: STICKER_PACKS.flatMap((pk) => pk.stickers.map((id) => {
        const own = !LEVELS || lvl >= pk.level;
        return { src: stickerImg(id), op: own ? 1 : 0.35, lock: own ? "" : "🔒 " + pk.level, add: () => (own ? self.addSticker(id) : self.toast(pk.name + " stickers unlock at Lv " + pk.level)) };
      })),
      shutter: () => {
        self.setCam({ step: "cut" });
        clearTimeout(self._camT);
        self._camT = setTimeout(() => self.setCam({ step: "ready", ...(self.state.badCut ? { noCut: true, cutFailed: true, view: "frame" } : {}) }), 1700);
      },
      camTables: ITEMS.tables.slice(0, LEVELS ? 6 : 8).map((it) => {
        const own = !LEVELS || lvl >= it[2], on = cam.table === it[0];
        return {
          name: it[1], tb: TABLE_BG[it[0]], bd: on ? "#1A1A1A" : "#E4E4E4", op: own ? 1 : 0.45, lock: own ? "" : "🔒 Lv " + it[2],
          pick: () => (own ? self.setCam({ table: it[0] }) : self.toast("Unlocks at Lv " + it[2]))
        };
      }),
      rotL: () => self.setCam({ rot: cam.rot - 15 }),
      rotR: () => self.setCam({ rot: cam.rot + 15 }),
      toStyle: () => self.setCam({ step: "style" }), toReady: () => self.setCam({ step: "ready" }),
      suggest: SUGGEST.map((g) => {
        const used = cam.labels.some((l) => l.t === g[0]);
        return {
          t: g[0], bg: used ? "#1A1A1A" : "#FFF", fg: used ? "#FFF" : "#1A1A1A",
          add: () => {
            if (used) return self.setCam({ labels: relabel(cam.labels.filter((l) => l.t !== g[0])) });
            if (cam.labels.length >= MAX_LABELS) return self.toast("Up to 4 labels");
            self.setCam({ labels: cam.labels.concat([lab(cam.labels.length, g[0], g[1], g[2], g[3])]) });
          }
        };
      }),
      labelCount: cam.labels.length + " of 4",
      camNameVal: cam.name || "", camCapVal: cam.cap || "",
      onName: (e) => self.setCam({ name: e.target.value }),
      onCap: (e) => self.setCam({ cap: e.target.value }),
      capTypedOn: cam.capKind !== "voice", capVoiceOn: cam.capKind === "voice",
      capTypedBg: cam.capKind !== "voice" ? "#1A1A1A" : "#FFF", capTypedFg: cam.capKind !== "voice" ? "#FFF" : "#1A1A1A",
      capVoiceBg: cam.capKind === "voice" ? "#1A1A1A" : "#FFF", capVoiceFg: cam.capKind === "voice" ? "#FFF" : "#1A1A1A",
      pickCapTyped: () => self.setCam({ capKind: "typed" }), pickCapVoice: () => self.setCam({ capKind: "voice" }),
      capRecording: !!s.capRec, capHas: !s.capRec && !!cam.capVoice, capEmpty: !s.capRec && !cam.capVoice,
      capRecSec: s.capRec ? "0:" + ("0" + Math.floor(s.capRec.ms / 1000)).slice(-2) : "",
      capVoiceSec: cam.capVoice ? "0:" + ("0" + Math.round(cam.capVoice.ms / 1000)).slice(-2) : "",
      capHold: () => self.startCapRec((ms) => self.setCam({ capVoice: { ms } })),
      capClear: () => self.setCam({ capVoice: null }),
      capHear: () => { const ms = self.say(SAY.caption, "me", "voice"); clearTimeout(self._next); self._next = setTimeout(() => self.stopPlay(), ms); },
      camBackStep: () => {
        const i = STEPS.indexOf(cam.step);
        if (i <= 0 || cam.step === "done") self.back();
        else self.setCam({ step: STEPS[i === 2 ? 0 : i - 1] });
      },
      post: () => self.postDish(),
      camDoneTitle: friendsShown.length ? "Now on " + seers.length + (seers.length === 1 ? " home screen" : " home screens") : "Now show the group chat",
      camDoneSub: friendsShown.length ? "Your dish just landed on your friends' widgets and feeds. Watch who takes the first chomp." : "They can chomp it or review it without the app.",
      doneFaces: seers.map((f) => headOf(f)),
      camAlone: friendsShown.length === 0, camTogether: friendsShown.length > 0, camSend: () => { self.makeLink(cam.id); self.sendLink(posted, "Demo · Messages opens with your dish"); self.afterPosting(); },
      camRoast: () => { self.root("feed"); self.openLink(cam.id); },
      camFinish: () => self.afterPosting()
    };
  }
};
