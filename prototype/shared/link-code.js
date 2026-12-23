const LETTERS = "abcdefghjkmnpqrstuvwxyz23456789", LENGTH = 12, FAIR_BELOW = 256 - (256 % LETTERS.length);

export function newCode() {
  let code = "";
  while (code.length < LENGTH) {
    const [byte] = crypto.getRandomValues(new Uint8Array(1));
    if (byte < FAIR_BELOW) code += LETTERS[byte % LETTERS.length];
  }
  return code;
}
