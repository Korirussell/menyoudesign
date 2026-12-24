const CUTS = {
  curls: { back: "", front: (c) => `<g fill="${c}"><circle cx="82" cy="104" r="24"/><circle cx="106" cy="78" r="26"/><circle cx="150" cy="66" r="28"/><circle cx="194" cy="78" r="26"/><circle cx="218" cy="104" r="24"/></g>` },
  long: { back: (c) => `<path fill="${c}" d="M56 130C50 40 250 40 244 130L252 246Q226 262 210 240L206 120H94L90 240Q74 262 48 246Z"/>`, front: (c) => `<path fill="${c}" d="M70 124C76 58 224 58 230 124C200 116 176 104 158 84C140 106 108 120 70 124Z"/>` },
  fringe: { back: "", front: (c) => `<path fill="${c}" d="M64 136C58 48 242 48 236 136L224 118L206 128L190 112L170 128L150 112L130 128L112 112L94 128L78 118Z"/>` }
};

export function doodle({ skin, hair, cut, glasses, freckles, beard }, open) {
  const { back, front } = CUTS[cut];
  const face = "M72 120C72 50 228 50 228 120V168C228 236 188 270 150 270S72 236 72 168Z";
  const mouth = open
    ? `<ellipse cx="150" cy="226" rx="30" ry="28" fill="#1A1A1A"/><path d="M130 240Q150 226 170 240Q164 254 150 254T130 240Z" fill="#E8837A" stroke="none"/><path d="M128 208H172" stroke="#FFF" stroke-width="9"/>`
    : `<path d="M126 218q24 14 48 0"/>`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="300" height="291" viewBox="0 0 300 291" fill="none" stroke="#1A1A1A" stroke-width="5" stroke-linecap="round" stroke-linejoin="round">`
    + `<path d="${face}" stroke-width="24"/><path d="${face}" stroke="#FFF" stroke-width="18"/>` + (back ? back(hair) : "") + `<path d="${face}" fill="${skin}"/>`
    + (beard ? `<path d="M74 172C80 200 104 196 118 200Q150 188 182 200C196 196 220 200 226 172C228 236 188 270 150 270S72 236 74 172Z" fill="${hair}"/>` : "")
    + `<path d="M112 146v8M188 146v8" stroke-width="11"/><path d="M150 160l-8 26h13"/>`
    + (freckles ? `<path d="M100 184h.1M112 192h.1M196 192h.1M204 182h.1" stroke-width="6" stroke="${hair}"/>` : "")
    + (glasses ? `<circle cx="112" cy="150" r="25"/><circle cx="188" cy="150" r="25"/><path d="M137 148q13-8 26 0"/>` : "")
    + mouth + front(hair) + "</svg>";
  return "data:image/svg+xml," + encodeURIComponent(svg);
}
