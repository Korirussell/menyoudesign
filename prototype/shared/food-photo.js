const MAX_SIDE = 1600;

export async function readPhoto(file) {
  const picture = await createImageBitmap(file), k = Math.min(1, MAX_SIDE / Math.max(picture.width, picture.height));
  const canvas = Object.assign(document.createElement("canvas"), { width: Math.round(picture.width * k), height: Math.round(picture.height * k) });
  canvas.getContext("2d").drawImage(picture, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", 0.9);
}
