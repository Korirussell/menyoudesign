import { ITEMS, SUGGEST, SAY, STREAK, XP, STICKER_PACKS, lab } from "../../shared/data.js";
import { CROFFLE, PHOTO, stickerImg } from "../../shared/assets.js";
import { TABLE_BG } from "../../shared/tables.js";
import { labelView } from "../../shared/context.js";
import { dishView, VIEWS, MAX_STICKERS, STICKER_SIZE } from "../../shared/dish-view.js";

const STEPS = ["snap", "cut", "dress", "label", "name"];
const MAX_LABELS = 4, CAP_MIN_MS = 1000, CAP_MAX_MS = 15000, CARD_W = 358, CARD_H = 292;
const PANELS = [["view", "View"], ["table", "Background"], ["stickers", "Stickers"]];
const camPost = (c) => ({ photo: true, img: CROFFLE, full: PHOTO, blob: "mango", rot: c.rot, view: c.view, table: c.table, stickers: c.stickers });
const camCaption = (c) => (c.capKind === "voice" && c.capVoice
  ? { cap: SAY.caption, capKind: "voice", capDur: "0:" + ("0" + Math.round(c.capVoice.ms / 1000)).slice(-2) }
  : { cap: (c.cap || "").trim(), capKind: "typed", capDur: "" });
const relabel = (labels) => labels.map((x, j) => lab(j, x.t, x.sub, x.px, x.py));

export default {
  methods: {
    openCam() {
      this.go({ s: "cam" });
      this.setState({ cam: { step: "snap", table: this.state.table, rot: -6, view: "plate", panel: "view", stickers: [], labels: [], name: "Banana Croffle", cap: "", capKind: "typed", capVoice: null, capRec: null } });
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
    startCapRec() {
      if (this.state.cam.capRec) return;
      this.stopPlay();
      this.setCam({ capRec: { ms: 0 } });
      clearInterval(this._capT);
      this._capT = setInterval(() => {
        const r = this.state.cam && this.state.cam.capRec;
        if (!r) return clearInterval(this._capT);
        if (r.ms + 100 >= CAP_MAX_MS) return this.endCapRec();
        this.setCam({ capRec: { ms: r.ms + 100 } });
      }, 100);
      addEventListener("pointerup", () => this.endCapRec(), { once: true });
    },
    endCapRec() {
      const r = this.state.cam && this.state.cam.capRec;
      clearInterval(this._capT);
      if (!r) return;
      if (r.ms < CAP_MIN_MS) { this.setCam({ capRec: null }); return this.toast("Hold a little longer · at least 1 second"); }
      this.setCam({ capRec: null, capVoice: { ms: r.ms + 100 } });
    },
    postDish() {
      const c = this.state.cam;
      if (this.state.posts.filter((p) => p.who === "me" && p.days === 0).length >= XP.dailyPostLimit) {
        this.toast("3 dishes a day max · come back tomorrow");
        return;
      }
      const id = "m" + Date.now();
      const post = {
        id, who: "me", dish: (c.name || "").trim() || "My Croffle", ...camCaption(c), photo: true, img: CROFFLE, full: PHOTO, blob: "mango",
        ago: "now", mins: 0, days: 0, labels: c.labels, reviews: [], bites: [], table: c.table, rot: c.rot, view: c.view, stickers: c.stickers
      };
      this.setState({ posts: [post, ...this.state.posts] });
      this.setCam({ step: "done", id });
      clearTimeout(this._dropT);
      if (this.state.friends.includes(SAY.auto.author)) this._dropT = setTimeout(() => this.friendReviews(post), SAY.auto.afterSeconds * 1000);
    },
    friendReviews(post) {
      const who = SAY.auto.author, s = this.state;
      const posts = s.posts.map((p) => (p.id === post.id ? { ...p, reviews: p.reviews.concat([{ who, kind: "voice", text: SAY.auto.transcript, dur: "0:05" }]), bites: p.bites.includes(who) ? p.bites : p.bites.concat([who]) } : p));
      const streaks = { ...s.streaks };
      if (streaks[who] && streaks[who].st === "theirs") streaks[who] = { ...streaks[who], st: "both", left: STREAK.windowHours };
      const notifs = [{ k: "n" + Date.now(), kind: "review", icon: "mic", who, text: who + " reviewed your " + post.dish, sub: "just now", go: "dish:" + post.id }, ...s.notifs];
      this.setState({ posts, streaks, notifs, drop: { post: post.id, who } });
      this.gainXp(XP.reviewReceived, who + " reviewed your " + post.dish);
    }
  },

  vals({ s, self, lvl, friendsShown, headOf, LEVELS }) {
    const cam = s.cam || { step: "snap", labels: [], table: "plain", rot: -6, view: "plate", panel: "view", stickers: [], capKind: "typed" };
    const dressing = cam.step === "dress", look = dishView(camPost(cam));
    const cc = {
      ...look, img: CROFFLE,
      stickers: look.stickers.map((k, i) => (dressing ? { ...k, cls: "stk", grab: (e) => self.grabSticker(i, e) } : { ...k, css: k.css + ";pointer-events:none" })),
      labels: cam.step === "label" ? cam.labels.map((l, i) => ({ ...labelView(l), remove: () => self.setCam({ labels: relabel(cam.labels.filter((_, j) => j !== i)) }) })) : []
    };
    return {
      cc, openCam: () => self.openCam(),
      camSnap: cam.step === "snap", camCut: cam.step === "cut", camDress: cam.step === "dress",
      camLabel: cam.step === "label", camName: cam.step === "name", camDone: cam.step === "done",
      photo: PHOTO, croffle: CROFFLE, 
      camPanels: PANELS.map(([id, label]) => ({ label, bg: cam.panel === id ? "#1A1A1A" : "#FFF", fg: cam.panel === id ? "#FFF" : "#1A1A1A", pick: () => self.setCam({ panel: id }) })),
      panelView: cam.panel === "view", panelTable: cam.panel === "table", panelStickers: cam.panel === "stickers",
      camViews: VIEWS.map(([id, label]) => ({
        label, bd: cam.view === id ? "#1A1A1A" : "#E4E4E4", pick: () => self.setCam({ view: id }),
        src: id === "photo" ? PHOTO : CROFFLE,
        frame: { plate: "border-radius:50%;border:1.2px solid #1A1A1A;background:#FFF", square: "border-radius:9px;border:1.2px solid #1A1A1A;background:#FFF", sticker: "", photo: "" }[id],
        imgCss: id === "photo" ? "width:100%;height:100%;object-fit:cover;border-radius:4px" : "width:34px;" + (id === "sticker" ? "filter:drop-shadow(1.5px 0 0 #FFF) drop-shadow(-1.5px 0 0 #FFF) drop-shadow(0 1.5px 0 #FFF) drop-shadow(0 -1.5px 0 #FFF) drop-shadow(0 1px 2px rgba(0,0,0,.3))" : "")
      })),
      stickerCount: (cam.stickers || []).length + " of " + MAX_STICKERS,
      stickerTiles: STICKER_PACKS.flatMap((pk) => pk.stickers.map((id) => {
        const own = !LEVELS || lvl >= pk.level;
        return { src: stickerImg(id), op: own ? 1 : 0.35, lock: own ? "" : "🔒 " + pk.level, add: () => (own ? self.addSticker(id) : self.toast(pk.name + " stickers unlock at Lv " + pk.level)) };
      })),
      shutter: () => {
        self.setCam({ step: "cut" });
        clearTimeout(self._camT);
        self._camT = setTimeout(() => self.setCam({ step: "dress" }), 1700);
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
      toLabel: () => self.setCam({ step: "label" }),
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
      toName: () => self.setCam({ step: "name" }),
      camNameVal: cam.name || "", camCapVal: cam.cap || "",
      onName: (e) => self.setCam({ name: e.target.value }),
      onCap: (e) => self.setCam({ cap: e.target.value }),
      capTypedOn: cam.capKind !== "voice", capVoiceOn: cam.capKind === "voice",
      capTypedBg: cam.capKind !== "voice" ? "#1A1A1A" : "#FFF", capTypedFg: cam.capKind !== "voice" ? "#FFF" : "#1A1A1A",
      capVoiceBg: cam.capKind === "voice" ? "#1A1A1A" : "#FFF", capVoiceFg: cam.capKind === "voice" ? "#FFF" : "#1A1A1A",
      pickCapTyped: () => self.setCam({ capKind: "typed" }), pickCapVoice: () => self.setCam({ capKind: "voice" }),
      capRecording: !!cam.capRec, capHas: !cam.capRec && !!cam.capVoice, capEmpty: !cam.capRec && !cam.capVoice,
      capRecSec: cam.capRec ? "0:" + ("0" + Math.floor(cam.capRec.ms / 1000)).slice(-2) : "",
      capVoiceSec: cam.capVoice ? "0:" + ("0" + Math.round(cam.capVoice.ms / 1000)).slice(-2) : "",
      capHold: () => self.startCapRec(),
      capClear: () => self.setCam({ capVoice: null }),
      capHear: () => { const ms = self.say(SAY.caption, "me", "voice"); clearTimeout(self._next); self._next = setTimeout(() => self.stopPlay(), ms); },
      camBackStep: () => {
        const i = STEPS.indexOf(cam.step);
        if (i <= 0 || cam.step === "done") self.back();
        else self.setCam({ step: STEPS[i === 2 ? 0 : i - 1] });
      },
      post: () => self.postDish(),
      camDoneTitle: friendsShown.length ? "Now on " + friendsShown.length + " home screens" : "Your first dish is up",
      camDoneSub: friendsShown.length ? "Your dish just landed on your friends' widgets and feeds. Watch who takes the first bite." : "Invite a friend and it lands on their home screen.",
      doneFaces: friendsShown.map((f) => headOf(f)),
      camFinish: () => self.root("feed")
    };
  }
};
