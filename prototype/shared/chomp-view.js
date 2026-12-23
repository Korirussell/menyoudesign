const CRUMBS = [[-34, -26, 6], [-14, -40, 4], [16, -38, 5], [36, -20, 4], [30, 16, 6], [-32, 14, 4], [4, 34, 5]];
const HEAD = 92, MOUTH = 0.8;

export function chompView(chomp, biteAt, headOf) {
  if (!chomp) return { chomping: false };
  const b = biteAt(chomp.slot), out = chomp.phase === "in" || chomp.phase === "out";
  return {
    chomping: true, chompHead: headOf(chomp.who, chomp.phase === "in" || chomp.phase === "chew-open"),
    chompCss: `left:${b.x - HEAD / 2}px;top:${b.y - HEAD * MOUTH}px;transform:translate(${out ? b.side * 150 : 0}px,${out ? 30 : 0}px) rotate(${b.side * (out ? 24 : -8)}deg)`,
    crumbsOn: chomp.phase !== "in" && chomp.phase !== "lunge",
    crumbs: CRUMBS.map(([dx, dy, size]) => ({ css: `left:${b.x}px;top:${b.y}px;width:${size}px;height:${size}px;--dx:${dx}px;--dy:${dy}px` }))
  };
}
