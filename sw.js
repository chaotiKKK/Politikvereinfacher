const CACHE = "bilanz-v155";
const PRECACHE = [
  "./deutschland-bilanz-optimiert.html",
  "./css/style.css",
  "./js/core.js",
  "./js/util.js",
  "./js/charts.js",
  "./js/charts-data.js",
  "./js/parteien.js",
  "./js/widgets.js",
  "./js/settings.js",
  "./js/ui.js",
  "./js/wirkung.js",
  "./js/status.js",
  "./js/wahlen.js",
  "./js/boot.js",
  "./js/chart-image.js",
  "./js/app.js",
  "./js/chrome.js",
  "./js/share.js",
  "./js/bookmarks.js",
  "./manifest.json",
  "./icons/icon-192.png",
  "./icons/chaotikkk-logo.jpg",
  "./icons/icon-512.png",
  "./data/fakten.json",
  "./data/wirkung.json",
  "./data/wahlen.json",
  "./konflikte-weltkarte.html",
  "./js/konflikte.js",
  "./lib/leaflet/leaflet.js",
  "./lib/leaflet/leaflet.css"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) =>
      Promise.allSettled(PRECACHE.map((u) => cache.add(u)))
    )
  );
});

self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "SKIP_WAITING") {
    self.skipWaiting();
  }
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    caches.match(req).then((cached) => {
      const network = fetch(req)
        .then((res) => {
          if (res && res.status === 200) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(req, copy));
          }
          return res;
        })
        .catch(() => cached);
      return cached || network;
    })
  );
});
