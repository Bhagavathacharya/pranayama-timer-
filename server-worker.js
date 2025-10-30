/* Ramana Prāṇāyāma PWA Service Worker */
const CACHE_NAME = "ramana-pranayama-v1.0.0";
const APP_SHELL = [
  "./",
  "./index.html",
  "./main.html",
  "./profile.html",
  "./admin.html",
  "./css/style.css",
  "./js/app.js",
  "./manifest.json"
  // (icons will be cached on-demand)
];

self.addEventListener("install", (e) => {
  e.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL))
  );
  self.skipWaiting();
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.map((k) => (k === CACHE_NAME ? null : caches.delete(k))))
    )
  );
  self.clients.claim();
});

/* Strategy:
 * - HTML navigations: network-first → fallback to cache → final fallback index.html
 * - Static assets (css/js): cache-first
 */
self.addEventListener("fetch", (e) => {
  const req = e.request;

  // Handle navigations
  if (req.mode === "navigate") {
    e.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((c) => c.put(req, copy));
          return res;
        })
        .catch(async () => {
          const cache = await caches.open(CACHE_NAME);
          const cached = await cache.match(req);
          return cached || cache.match("./index.html");
        })
    );
    return;
  }

  // Static assets → cache-first
  if (req.method === "GET") {
    e.respondWith(
      caches.match(req).then((hit) => {
        if (hit) return hit;
        return fetch(req).then((res) => {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((c) => c.put(req, copy));
          return res;
        });
      })
    );
  }
});
