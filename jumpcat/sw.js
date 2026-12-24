// Offline cache for JumpCat. The version and the file list are written by tools/stamp.mjs.
// version:start
const VERSION = '2.1.0';
// version:end
const CACHE_NAME = `jumpcat-${VERSION}`;
// files:start
const FILES = [
  './',
  './index.html',
  './manifest.json?v=2.1.0',
  './icon-192.png',
  './icon-512.png',
  './style.css?v=2.1.0',
  './js/art/backdrop.js?v=2.1.0',
  './js/art/bosses.js?v=2.1.0',
  './js/art/cat.js?v=2.1.0',
  './js/art/knit.js?v=2.1.0',
  './js/art/particles.js?v=2.1.0',
  './js/art/places.js?v=2.1.0',
  './js/art/platforms.js?v=2.1.0',
  './js/art/renderer.js?v=2.1.0',
  './js/art/scenes.js?v=2.1.0',
  './js/art/sky.js?v=2.1.0',
  './js/art/sprite.js?v=2.1.0',
  './js/art/things.js?v=2.1.0',
  './js/art/yarn.js?v=2.1.0',
  './js/audio/arrange.js?v=2.1.0',
  './js/audio/audio.js?v=2.1.0',
  './js/audio/scheduler.js?v=2.1.0',
  './js/audio/sfx.js?v=2.1.0',
  './js/audio/synth.js?v=2.1.0',
  './js/audio/themes.js?v=2.1.0',
  './js/main.js?v=2.1.0',
  './js/shared/balance.js?v=2.1.0',
  './js/shared/const.js?v=2.1.0',
  './js/shared/fixture.js?v=2.1.0',
  './js/shared/rng.js?v=2.1.0',
  './js/shared/songs.js?v=2.1.0',
  './js/shared/texts.js?v=2.1.0',
  './js/shared/view.js?v=2.1.0',
  './js/shell/debug.js?v=2.1.0',
  './js/shell/eggs.js?v=2.1.0',
  './js/shell/hud.js?v=2.1.0',
  './js/shell/icons.js?v=2.1.0',
  './js/shell/input.js?v=2.1.0',
  './js/shell/save.js?v=2.1.0',
  './js/shell/screens.js?v=2.1.0',
  './js/shell/wishes.js?v=2.1.0',
  './js/sim/baum-plan.js?v=2.1.0',
  './js/sim/bosses/baum.js?v=2.1.0',
  './js/sim/bosses/common.js?v=2.1.0',
  './js/sim/bosses/detlef.js?v=2.1.0',
  './js/sim/bosses/gans.js?v=2.1.0',
  './js/sim/bosses/index.js?v=2.1.0',
  './js/sim/bosses/nuss.js?v=2.1.0',
  './js/sim/bosses/saugi.js?v=2.1.0',
  './js/sim/bot.js?v=2.1.0',
  './js/sim/cat.js?v=2.1.0',
  './js/sim/challenges.js?v=2.1.0',
  './js/sim/entities.js?v=2.1.0',
  './js/sim/forks.js?v=2.1.0',
  './js/sim/generator.js?v=2.1.0',
  './js/sim/land.js?v=2.1.0',
  './js/sim/phrases.js?v=2.1.0',
  './js/sim/physics.js?v=2.1.0',
  './js/sim/places.js?v=2.1.0',
  './js/sim/util.js?v=2.1.0',
  './js/sim/weather.js?v=2.1.0',
  './js/sim/world.js?v=2.1.0',
];
// files:end

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(FILES.map((url) => new Request(url, { cache: 'reload' }))))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      // Only our own old caches: other games live on the same origin.
      .then((names) => Promise.all(names.filter((n) => n.startsWith('jumpcat-') && n !== CACHE_NAME).map((n) => caches.delete(n))))
      .then(() => self.clients.claim()),
  );
});

// Network first with a 3 s timeout, the cache as fallback.
async function respond(request) {
  const cache = await caches.open(CACHE_NAME);
  const network = fetch(request).then((response) => {
    if (response.ok && response.type === 'basic') cache.put(request, response.clone());
    return response;
  });
  const cached = async () => (await cache.match(request)) || cache.match(request, { ignoreSearch: true });
  let timer;
  const timeout = new Promise((resolve) => { timer = setTimeout(resolve, 3000, null); });
  try {
    const response = await Promise.race([network, timeout]);
    if (response && response.ok) return response;
    return (await cached()) || response || await network;
  } catch {
    return (await cached()) || Response.error();
  } finally {
    clearTimeout(timer);
  }
}

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.origin !== location.origin || !url.href.startsWith(self.registration.scope)) return;
  event.respondWith(respond(event.request));
});
