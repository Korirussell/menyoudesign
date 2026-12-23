import { ask, savedKey, saveKey, tidyCode } from "../../shared/api.js";
import { blobOf } from "../../shared/photo.js";
import { HATS, hatColor } from "../../shared/hats.js";
import { startSelfie, stopSelfie, snapSelfie } from "../../kitchen/selfie.js";

const DOUBLE_TAP_MS = 500, NAME_MAX = 20;
const CUES = { ready: "mouth closed", open: "now say ahh!" };
const onIphone = () => /iPhone|iPad|iPod/.test(navigator.userAgent);
const fromIcon = () => navigator.standalone === true || matchMedia("(display-mode: standalone)").matches;

export default {
  methods: {
    async openDoor() {
      if (savedKey()) return this.enterKitchen();
      const code = tidyCode(new URLSearchParams(location.search).get("g") || "");
      this.setState({ code });
      if (onIphone() && !fromIcon()) return this.setState({ screen: "install" });
      this.startJoining();
    },
    startJoining() {
      this.setState({ screen: "code" });
      if (this.state.code) this.findGroup();
    },
    findGroup() {
      return this.busyWith(async () => {
        const room = await ask("group", { code: tidyCode(this.state.code) });
        this.setState({ room: room.name, screen: "agree" });
      });
    },
    comeBack() {
      return this.busyWith(async () => {
        const key = tidyCode(this.state.key);
        await ask("feed", {}, {}, key);
        saveKey(key);
        await this.enterKitchen();
      });
    },
    openFace(then) {
      this.setState({ screen: "face", faceFor: then, selfie: { step: "ready" } });
      startSelfie("selfie", () => this.state.screen === "face").then(() => {
        const video = document.getElementById("selfie");
        if (this.state.screen === "face" && !(video && video.srcObject)) this.setState({ selfie: { step: "off" } });
      });
    },
    snapFace() {
      const { step, closed, at } = this.state.selfie;
      if (step === "open" && Date.now() - at < DOUBLE_TAP_MS) return;
      const shot = snapSelfie("selfie");
      if (!shot) return this.toast("The camera's still opening. Try again in a second");
      if (step === "ready") return this.setState({ selfie: { step: "open", closed: shot, at: Date.now() } });
      stopSelfie();
      this.setState({ selfie: { step: "got", closed, open: shot } });
    },
    leaveFace() {
      stopSelfie();
      this.setState({ screen: this.state.faceFor === "join" ? "name" : "settings", selfie: null });
    },
    keepFace() {
      return this.busyWith(async () => {
        const { selfie, code, name, hat, faceFor } = this.state;
        const faces = { closed: await blobOf(selfie.closed), open: await blobOf(selfie.open) };
        if (faceFor === "join") {
          const { key } = await ask("join", { code: tidyCode(code), name: name.trim(), hat, agreed: true }, faces);
          saveKey(key);
          if (navigator.storage && navigator.storage.persist) navigator.storage.persist();
        } else await ask("face", { hat }, faces);
        this.setState({ selfie: null });
        await this.enterKitchen();
      });
    }
  },
  vals({ s, self }) {
    const at = s.screen, selfie = s.selfie || {}, got = selfie.step === "got";
    return {
      onInstall: at === "install", onCode: at === "code", onAgree: at === "agree", onName: at === "name", onFace: at === "face",
      groupCode: s.code, hasCode: !!s.code, room: s.room, stayInBrowser: () => self.startJoining(),
      typeCode: (e) => self.setState({ code: e.target.value }), findGroup: () => self.findGroup(), noCode: s.busy || !tidyCode(s.code),
      chefKey: s.key, typeKey: (e) => self.setState({ key: e.target.value }), comeBack: () => self.comeBack(), noKey: s.busy || !tidyCode(s.key),
      agreed: s.agreed, tickAgree: (e) => self.setState({ agreed: e.target.checked }), notAgreed: !s.agreed, toName: () => self.setState({ screen: "name" }),
      myName: s.name, typeName: (e) => self.setState({ name: e.target.value.slice(0, NAME_MAX) }), noName: !s.name.trim(), toFace: () => self.openFace("join"),
      backToAgree: () => self.setState({ screen: "agree" }),
      faceLive: ["ready", "open"].includes(selfie.step), faceOff: selfie.step === "off", faceGot: got, faceCue: CUES[selfie.step] || "",
      snapFace: () => self.snapFace(), faceFlash: selfie.step === "open", snapLabel: selfie.step === "open" ? "Snap 2 of 2: mouth open" : "Snap 1 of 2: mouth closed",
      leaveFace: () => self.leaveFace(), faceAgain: () => self.openFace(s.faceFor), keepFace: () => self.keepFace(),
      myHead: got ? { face: selfie.closed, hat: hatColor(s.hat) } : {},
      hats: HATS.map(([id, color]) => ({ id, head: { face: "assets/chef_closed.svg", hat: color }, bd: s.hat === id ? "#1A1A1A" : "#EBEBEB", pick: () => self.setState({ hat: id }) }))
    };
  }
};
