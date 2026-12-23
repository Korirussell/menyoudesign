import { ask } from "../../shared/api.js";
import { shrinkPhoto } from "../../shared/photo.js";

export const SOURCES = [["cooked", "Cooked"], ["takeout", "Takeout"], ["dorm", "Dorm hack"]];
const NAME_MAX = 40;

export default {
  methods: {
    async pickPhoto(e) {
      const [file] = e.target.files;
      e.target.value = "";
      if (!file) return;
      this.hush();
      try {
        const photo = await shrinkPhoto(file);
        this.setState({ screen: "post", draft: { photo, url: URL.createObjectURL(photo), name: "", source: "cooked" } });
      } catch (err) { this.toast("Couldn't open that photo. Try again"); }
    },
    dropDraft() {
      URL.revokeObjectURL(this.state.draft.url);
      this.setState({ screen: "feed", draft: null });
    },
    postDish() {
      return this.busyWith(async () => {
        const { photo, name, source } = this.state.draft;
        await ask("post", { name: name.trim(), source }, { photo });
        this.dropDraft();
        await this.refreshQuietly();
        scrollTo(0, 0);
        this.toast("On the menu");
        this.offerPush();
      });
    }
  },
  vals({ s, self }) {
    const d = s.draft, set = (patch) => self.setState({ draft: { ...d, ...patch } });
    return {
      onPost: s.screen === "post" && !!d, pickPhoto: (e) => self.pickPhoto(e), draftUrl: d ? d.url : "", draftName: d ? d.name : "",
      nameDish: (e) => set({ name: e.target.value.slice(0, NAME_MAX) }), anyFood: !(s.feed && s.feed.cookingOnly),
      sources: SOURCES.map(([id, label]) => ({ label, cls: d && d.source === id ? "on" : "", pick: () => set({ source: id }) })),
      dropDraft: () => self.dropDraft(), postDish: () => self.postDish(), postLabel: s.busy ? "Posting…" : "Put it on the menu"
    };
  }
};
