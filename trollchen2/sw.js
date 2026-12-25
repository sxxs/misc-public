// Network first, cache as fallback - new versions arrive on the next online start.
const CACHE = 'trollchen2-3.3.2';
const CORE = ['./', 'index.html', 'style.css?v=3.3.2', 'fonts.css?v=3.3.2', 'manifest.json', 'icon-192.png'].concat(['sim', 'levels', 'unten', 'tower', 'proof', 'stimme', 'akte', 'duell', 'audio', 'musik', 'stift', 'render', 'share', 'main', 'editor', 'solver'].map(f => f + '.js?v=3.3.2'));
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('trollchen2-') && n !== CACHE).map(n => caches.delete(n)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  const clip = u.pathname.endsWith('.mp3');      // voice clips never change: cache first
  const net = () => fetch(e.request).then(r => { if (r.ok && r.status === 200) { const c = r.clone(); caches.open(CACHE).then(k => k.put(e.request, c)); } return r; });
  e.respondWith(clip ? caches.match(e.request).then(r => r || net()) : net().catch(() => caches.match(e.request, { ignoreSearch: e.request.mode === 'navigate' })));
});
