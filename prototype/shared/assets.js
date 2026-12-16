export const faceImg = (face, open) => `assets/faces/${face}_${open ? "open" : "closed"}.webp`;
export const dishImg = (key) => `assets/dishes/${key}.svg`;
export const stickerImg = (key) => `assets/stickers/${key}.svg`;
export const photoImg = (key) => `assets/photos/${key}.webp`;

export const ART = new Proxy({}, { get: (_, key) => `assets/art/${String(key)}.svg` });
export const DISH = new Proxy({}, { get: (_, key) => dishImg(String(key)) });
export const CROFFLE = photoImg("croffle_cutout");
export const PHOTO = photoImg("croffle_photo");

export function imageOf(ref) {
  const [kind, key] = ref.split(":");
  return kind === "dish" ? dishImg(key) : photoImg(key);
}
