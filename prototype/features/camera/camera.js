import { PEOPLE, ITEMS, SUGGEST, SAY, XP, lab } from "../../shared/data.js";
import { CROFFLE, PHOTO } from "../../shared/assets.js";
import { TABLE_BG } from "../../shared/tables.js";
import { labelView } from "../../shared/context.js";

const STEPS = ["snap", "cut", "dress", "label", "name"];
const MAX_LABELS = 4;
const relabel = (labels) => labels.map((x, j) => lab(j, x.t, x.sub, x.px, x.py));

export default {
  methods: {
    openCam() {
      this.go({ s: "cam" });
      this.setState({ cam: { step: "snap", table: this.state.table, rot: -6, labels: [], name: "Banana Croffle", cap: "" } });
    },
    setCam(patch) { this.setState({ cam: { ...this.state.cam, ...patch } }); },
    postDish() {
      const c = this.state.cam;
      if (this.state.posts.filter((p) => p.who === "me").length >= XP.dailyPostLimit) {
        this.toast("3 dishes a day max · come back tomorrow");
        return;
      }
      const id = "m" + Date.now();
      const post = {
        id, who: "me", dish: (c.name || "").trim() || "My Croffle", cap: c.cap || "", photo: true, img: CROFFLE, blob: "mango",
        plating: 3, ago: "now", mins: 0, labels: c.labels, reviews: [], table: c.table, rot: c.rot
      };
      this.setState({ posts: [post, ...this.state.posts] });
      this.setCam({ step: "done", id });
      clearTimeout(this._dropT);
      this._dropT = setTimeout(() => this.friendReviews(post), SAY.auto.afterSeconds * 1000);
    },
    friendReviews(post) {
      const who = SAY.auto.author, s = this.state;
      const posts = s.posts.map((p) => (p.id === post.id ? { ...p, reviews: p.reviews.concat([{ who, text: SAY.auto.transcript, dur: "0:05" }]) } : p));
      const streaks = { ...s.streaks };
      if (streaks[who] && streaks[who].st === "theirs") streaks[who] = { days: streaks[who].days, st: "both" };
      const notifs = [{ k: "n" + Date.now(), icon: "mic", who, text: who + " reviewed your " + post.dish, sub: "+20 xp · just now", go: "dish:" + post.id }, ...s.notifs];
      this.setState({ posts, streaks, notifs, drop: { post: post.id, who } });
      this.gainXp(XP.reviewReceived[post.plating], who + " reviewed your " + post.dish);
    }
  },

  vals({ s, self, lvl, friendsShown }) {
    const cam = s.cam || { step: "snap", labels: [], table: "plain", rot: -6 };
    return {
      openCam: () => self.openCam(),
      camSnap: cam.step === "snap", camCut: cam.step === "cut", camDress: cam.step === "dress",
      camLabel: cam.step === "label", camName: cam.step === "name", camDone: cam.step === "done",
      photo: PHOTO, croffle: CROFFLE, camTable: TABLE_BG[cam.table] || TABLE_BG.plain, camRot: cam.rot,
      shutter: () => {
        self.setCam({ step: "cut" });
        clearTimeout(self._camT);
        self._camT = setTimeout(() => self.setCam({ step: "dress" }), 1700);
      },
      camTables: ITEMS.tables.slice(0, 6).map((it) => {
        const own = lvl >= it[2], on = cam.table === it[0];
        return {
          name: it[1], tb: TABLE_BG[it[0]], bd: on ? "#1A1A1A" : "#E4E4E4", op: own ? 1 : 0.45, lock: own ? "" : "🔒 Lv " + it[2],
          pick: () => (own ? self.setCam({ table: it[0] }) : self.toast("Unlocks at Lv " + it[2]))
        };
      }),
      rotL: () => self.setCam({ rot: cam.rot - 15 }),
      rotR: () => self.setCam({ rot: cam.rot + 15 }),
      toLabel: () => self.setCam({ step: "label" }),
      camLabels: cam.labels.map((l, i) => ({ ...labelView(l), remove: () => self.setCam({ labels: relabel(cam.labels.filter((_, j) => j !== i)) }) })),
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
      camBackStep: () => {
        const i = STEPS.indexOf(cam.step);
        if (i <= 0 || cam.step === "done") self.back();
        else self.setCam({ step: STEPS[i === 2 ? 0 : i - 1] });
      },
      post: () => self.postDish(),
      homeScreens: friendsShown.length,
      doneFaces: friendsShown.map((f) => ({ face: PEOPLE[f].c, hat: PEOPLE[f].hat })),
      camFinish: () => self.root("feed")
    };
  }
};
