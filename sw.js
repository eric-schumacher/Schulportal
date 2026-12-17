const CACHE_NAME = "schulportal-offline-v7";

const APP_FILES = ["./index.html", "./schulportal.webmanifest"];
const ARTWORK_FILES = [
  "./button-add.png?v=ui2",
  "./button-delete.png?v=ui2",
  "./button-download.png?v=ui2",
  "./button-incognito.png?v=ui2",
  "./button-upload.webp?v=ui2",
  "./calendar-icon.png?v=ui2",
  "./notes-icon.png?v=ui2",
  "./schulportal-app-icon-transparent-square.png",
  "./schulportal-logo-home.svg?v=ui2",
  "./schulportal-logo.svg?v=noten"
];

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    const preload = (file) => cache.add(new Request(new URL(file, self.registration.scope), { cache: "reload" }));
    await Promise.all(APP_FILES.map(preload));
    await Promise.allSettled(ARTWORK_FILES.map(preload));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter((name) => name.startsWith("schulportal-offline-") && name !== CACHE_NAME)
      .map((name) => caches.delete(name)));
    await self.clients.claim();
  })());
});

async function fetchAndRemember(cache, request, key = request, options) {
  const response = await fetch(request, options);
  if (response.ok) {
    try { await cache.put(key, response.clone()); }
    catch (error) { console.warn("Offline-Speichern fehlgeschlagen:", error); }
  }
  return response;
}

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET" || !request.url.startsWith(self.registration.scope)) return;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    if (request.mode === "navigate") {
      const appPage = new URL("index.html", self.registration.scope).href;
      const isAppPage = [self.registration.scope, appPage].includes(request.url.split("?")[0]);
      if (!isAppPage) return (await cache.match(request)) || fetchAndRemember(cache, request);
      try {
        const response = await fetchAndRemember(cache, request, appPage, { cache: "no-cache" });
        return response.ok ? response : (await cache.match(appPage)) || response;
      } catch {
        return (await cache.match(appPage)) || Response.error();
      }
    }
    return (await cache.match(request)) || fetchAndRemember(cache, request);
  })());
});
