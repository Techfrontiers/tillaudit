const prefix = "tillaudit-" + self.registration.scope + "-";
const cacheName = prefix + "OFFLINE_VERSION";
const files = ["OFFLINE_FILES"];
self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName);
    await cache.addAll(files.map(path => new Request(new URL(path, self.registration.scope), {cache: "reload"})));
    // An updated worker waits for open tills to finish using the previous export.
  })());
});
self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith(prefix) && /^[a-f0-9]{16}$/.test(key.slice(prefix.length)) && key !== cacheName) {
        await caches.delete(key);
      }
    }
    await self.clients.claim();
  })());
});
self.addEventListener("fetch", event => {
  if (event.request.method !== "GET" || !event.request.url.startsWith(self.registration.scope)) return;
  event.respondWith((async () => {
    const url = new URL(event.request.url);
    url.search = "";
    if (url.pathname.endsWith("/")) url.pathname += "index.html";
    const cache = await caches.open(cacheName);
    return await cache.match(url.href) || fetch(event.request);
  })());
});
