const FILES = "kitchen-files";

addEventListener("install", () => skipWaiting());
addEventListener("activate", (e) => e.waitUntil(clients.claim()));

addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || !url.pathname.startsWith("/storage/v1/object/sign/")) return;
  e.respondWith(keptFile(e.request, url.origin + url.pathname));
});

async function keptFile(request, name) {
  const box = await caches.open(FILES), kept = await box.match(name);
  if (kept) return kept;
  const res = await fetch(request);
  if (res.ok) await box.put(name, res.clone());
  return res;
}

addEventListener("push", (e) => {
  const { title, body, dish } = e.data.json();
  e.waitUntil(registration.showNotification(title, { body, icon: "assets/icon-192.png", tag: title, data: { dish } }));
});

addEventListener("notificationclick", (e) => {
  e.notification.close();
  const { dish } = e.notification.data;
  e.waitUntil(clients.matchAll({ type: "window" }).then(async ([open]) => {
    if (!open) return clients.openWindow("./?dish=" + dish);
    open.postMessage({ dish });
    return open.focus();
  }));
});
