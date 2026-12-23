import { ask } from "./api.js";

export const canPush = () => "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;

const bytesOf = (key) => Uint8Array.from(atob(key.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));

export async function turnOnPush(publicKey) {
  if ((await Notification.requestPermission()) !== "granted") return false;
  const reg = await navigator.serviceWorker.ready;
  const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytesOf(publicKey) });
  const { endpoint, keys } = sub.toJSON();
  await ask("pushOn", { endpoint, keys });
  return true;
}

export async function turnOffPush() {
  await ask("pushOff");
  const sub = await (await navigator.serviceWorker.ready).pushManager.getSubscription();
  if (sub) await sub.unsubscribe();
}
