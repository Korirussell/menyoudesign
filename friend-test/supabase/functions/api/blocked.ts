const WORDS = [
  "n[i]gg(a|er|az|as|ers)", "fagg?(ot|ots|s)?", "kikes?", "chinks?", "gooks?", "wetbacks?", "spics?", "trann(y|ies)", "retard(ed|s)?", "coons?", "cunts?", "rap(e|ed|ist|ey)",
  "kys", "kill (your ?self|ur ?self)", "hang yourself", "fat ?ass", "(youre|you are) (so |too )?fat", "lose (some )?weight", "anorexi[ac]", "bulimi[ac]"
];
const LOOKALIKES: Record<string, string> = { "0": "o", "1": "i", "3": "e", "4": "a", "5": "s", "@": "a", "$": "s", "!": "i" };
const LIST = new RegExp(`(^|[^a-z])(${WORDS.join("|")})($|[^a-z])`);

export function isBlocked(words: string) {
  const plain = words.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f'’]/g, "");
  return LIST.test(plain) || LIST.test(plain.replace(/[01345@$!]/g, (mark) => LOOKALIKES[mark]));
}
