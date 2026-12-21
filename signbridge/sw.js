/* SignBridge service worker: offline after first load. */
var CACHE = "signbridge-v1.5.0";
var ASSETS = ["./", "index.html", "styles.css", "app.js", "data.js", "signs.js", "core.js", "manifest.json", "icon.svg"];
self.addEventListener("install", function (event) {
  event.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(ASSETS); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener("activate", function (event) {
  event.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener("fetch", function (event) {
  if (event.request.method !== "GET") return;
  /* Cross-origin requests (MediaPipe CDN + model) go straight to the
     network: never cache the big model/WASM in the app cache. */
  if (new URL(event.request.url).origin !== self.location.origin) return;
  /* Network-first so updates arrive immediately; cache is the offline fallback. */
  event.respondWith(
    fetch(event.request).then(function (res) {
      var copy = res.clone();
      caches.open(CACHE).then(function (c) { c.put(event.request, copy); });
      return res;
    }).catch(function () { return caches.match(event.request); })
  );
});
