export const faceImg = (face, open) => `assets/faces/${face}_${open ? "open" : "closed"}.webp`;
export const stickerImg = (key) => `assets/stickers/${key}.svg`;
export const cutoutId = (src) => src.split("/").pop().replace(".webp", "");
export const photoImg = (key) => `assets/photos/${key}.webp`;

export const ART = new Proxy({}, { get: (_, key) => `assets/art/${String(key)}.svg` });
export const CROFFLE = photoImg("croffle_cutout");
export const PHOTO = photoImg("croffle_photo");
export const PANCAKES = photoImg("pancakes_plate_cutout");
