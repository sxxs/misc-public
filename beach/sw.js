const C = "beach-3";
// three.js too: without it the game would not start offline. addAll fetches it with CORS, which cdnjs allows.
const THREE_JS = "https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js";
const FILES = ["./", "./index.html", "./manifest.webmanifest", "./icon-192.png", "./icon-512.png", "./icon-180.png", THREE_JS];
self.addEventListener("install", e => { e.waitUntil(caches.open(C).then(c => c.addAll(FILES)).then(() => self.skipWaiting())); });
// Only our own old caches: other games live on the same origin.
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith("beach-") && x !== C).map(x => caches.delete(x)))).then(() => self.clients.claim())); });
/* Network-first: updates arrive on the next online load; offline the cache answers. */
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  e.respondWith(fetch(e.request).then(res => {
    // three.js and the fonts come from other hosts, partly as opaque responses; keep them too
    if (res.ok || res.type === "opaque") { const cp = res.clone(); caches.open(C).then(c => c.put(e.request, cp)); }
    return res;
  }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => {
    if (r) return r;
    if (e.request.mode === "navigate") return caches.match("./index.html");
    return Response.error();
  })));
});
