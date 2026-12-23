const HEAD = 74, MOUTH = 0.8, MAX_HEADS = 4;
const DROPS_EACH = 8, MAX_DROPS = 34, PILE_EACH = 9, MAX_PILE = 46, CARD_H = 292;
const SPIT = [[-62, -14, 8], [-44, -34, 6], [-14, -30, 7], [20, -32, 8], [50, -22, 7], [62, 8, 6], [-56, 20, 7], [34, 34, 6], [-20, 40, 8]];
const scatter = (n) => (Math.sin(n * 91.7) * 4375.5) % 1;
const between = (n, from, to) => from + Math.abs(scatter(n)) * (to - from);

export function crumbPile(count) {
  return Array.from({ length: Math.min(count * PILE_EACH, MAX_PILE) }, (_, i) => {
    const size = between(i + 3, 4, 9);
    return { css: `left:${between(i + 1, 34, 324)}px;top:${CARD_H - between(i + 7, 5, 22) - size / 2}px;width:${size}px;height:${size * 0.8}px;transform:rotate(${between(i, 0, 90)}deg)` };
  });
}

export function munchView(phase, biters, biteAt, faceOf) {
  if (!biters.length || phase === "gone") return { munching: false };
  const spots = biters.map((_, i) => biteAt(i)), caught = phase === "caught" || phase === "run";
  return {
    munching: true, munchCaught: caught, munchDropping: !caught,
    munchers: biters.slice(0, MAX_HEADS).map((who, i) => ({
      open: faceOf(who, true), shut: faceOf(who, false), cls: "muncher " + (phase || "eat"),
      css: `left:${spots[i].x - HEAD / 2}px;top:${spots[i].y - HEAD * MOUTH}px;--away:${spots[i].side};--beat:${-i * 0.13}s`,
      spit: SPIT.map(([dx, dy, size]) => ({ css: `left:50%;top:78%;width:${size}px;height:${size}px;--dx:${dx}px;--dy:${dy}px` }))
    })),
    drops: Array.from({ length: Math.min(biters.length * DROPS_EACH, MAX_DROPS) }, (_, i) => {
      const from = spots[i % spots.length], size = between(i + 5, 5, 9.5);
      return { css: `left:${from.x + scatter(i + 2) * 26}px;top:${from.y}px;width:${size}px;height:${size * 0.85}px;--fall:${CARD_H - 12 - from.y}px;--drift:${scatter(i + 9) * 22}px;animation-duration:${between(i, 0.7, 1.25)}s;animation-delay:${-between(i + 4, 0, 1.2)}s` };
    })
  };
}
