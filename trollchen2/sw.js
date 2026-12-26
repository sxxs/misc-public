// Files of a version never change (?v=) and come from the cache. The page itself is asked for in the net, but not for longer than two seconds.
// Every cache holds one matching set: only 'install' writes the page. The voice clips live in a cache of their own that survives updates;
// raise its number when a clip is recorded again under the same name.
const CACHE = 'trollchen2-3.9.1', STIMME = 'trollchen2-stimme-1';
const CORE = ['./', 'index.html', 'style.css?v=3.9.1', 'fonts.css?v=3.9.1', 'manifest.json', 'icon-192.png'].concat(['umzug', 'app', 'sim', 'levels', 'unten', 'tower', 'proof', 'stimme', 'akte', 'duell', 'audio', 'musik', 'stift', 'render', 'share', 'menue', 'main', 'editor', 'solver'].map(f => f + '.js?v=3.9.1'));
const clip = u => new URL(u).pathname.endsWith('.mp3');
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil((async () => {
  for (const n of await caches.keys()) {
    if (!n.startsWith('trollchen2-') || n === CACHE || n === STIMME) continue; const old = await caches.open(n);
    if (!n.startsWith('trollchen2-stimme')) { const neu = await caches.open(STIMME); for (const r of await old.keys()) if (clip(r.url)) await neu.put(r, await old.match(r)); }
    await caches.delete(n);
  }
  await self.clients.claim();
})()); });
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url); if (r.method !== 'GET' || u.origin !== location.origin) return;
  const seite = r.mode === 'navigate', fest = clip(r.url) || u.searchParams.has('v');
  const net = () => fetch(r).then(a => { if (a.ok && a.status === 200 && !seite && fest) { const c = a.clone(); caches.open(clip(r.url) ? STIMME : CACHE).then(k => k.put(r, c)).catch(() => {}); } return a; });
  // other games on this address may have thrown our cache away: fetch the whole set again
  if (seite) e.waitUntil(caches.open(CACHE).then(async k => { if (!await k.match('./')) await k.addAll(CORE); }).catch(() => {}));
  if (fest) return e.respondWith(caches.match(r).then(a => a || net()));
  const da = () => caches.open(CACHE).then(k => k.match(r, { ignoreSearch: seite })).then(a => a || (seite ? caches.open(CACHE).then(k => k.match('./')) : undefined));
  e.respondWith(new Promise(ok => { let fertig = false; const gib = a => { if (a && !fertig) { fertig = true; ok(a); } }, t = setTimeout(() => da().then(gib), 2000); net().then(a => { clearTimeout(t); gib(a); }, () => { clearTimeout(t); da().then(a => gib(a || Response.error())); }); }));
});
