import { fileUrl } from "./api.js";
import { hatColor } from "./hats.js";

export function context(self) {
  const s = self.state, V = s.v, members = s.feed ? s.feed.members : [];
  const memberOf = (id) => members.find((m) => m.id === id);
  const headOf = (id, talking) => {
    const m = memberOf(id);
    if (!m) return {};
    const moving = talking ? { open: V.open, loud: V.loud, side: V.side, shout: V.shout, hop: V.hop, fx: s.fx } : {};
    return { face: fileUrl(m.closed), openFace: fileUrl(m.open), hat: hatColor(m.hat), ...moving };
  };
  return { s, self, members, memberOf, headOf, me: s.feed ? s.feed.me : null };
}
