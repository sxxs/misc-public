// Offline cache for JumpCat. The version and the file list are written by tools/stamp.mjs.
// version:start
const VERSION = '2.5.1';
// version:end
const CACHE_NAME = `jumpcat-${VERSION}`;
// files:start
const FILES = [
  './',
  './index.html',
  './manifest.json?v=2.5.1',
  './icon-192.png?v=2.5.1',
  './icon-512.png?v=2.5.1',
  './apple-touch-icon.png?v=2.5.1',
  './style.css?v=2.5.1',
  './umzug.js?v=2.5.1',
  './js/art/backdrop.js?v=2.5.1',
  './js/art/bosses.js?v=2.5.1',
  './js/art/cat.js?v=2.5.1',
  './js/art/knit.js?v=2.5.1',
  './js/art/particles.js?v=2.5.1',
  './js/art/places.js?v=2.5.1',
  './js/art/platforms.js?v=2.5.1',
  './js/art/renderer.js?v=2.5.1',
  './js/art/scenes.js?v=2.5.1',
  './js/art/sky.js?v=2.5.1',
  './js/art/skylane.js?v=2.5.1',
  './js/art/sprite.js?v=2.5.1',
  './js/art/things.js?v=2.5.1',
  './js/art/yarn.js?v=2.5.1',
  './js/audio/arrange.js?v=2.5.1',
  './js/audio/audio.js?v=2.5.1',
  './js/audio/scheduler.js?v=2.5.1',
  './js/audio/sfx.js?v=2.5.1',
  './js/audio/synth.js?v=2.5.1',
  './js/audio/themes.js?v=2.5.1',
  './js/main.js?v=2.5.1',
  './js/shared/balance.js?v=2.5.1',
  './js/shared/const.js?v=2.5.1',
  './js/shared/fixture.js?v=2.5.1',
  './js/shared/rng.js?v=2.5.1',
  './js/shared/texts.js?v=2.5.1',
  './js/shared/view.js?v=2.5.1',
  './js/shell/debug.js?v=2.5.1',
  './js/shell/eggs.js?v=2.5.1',
  './js/shell/hud.js?v=2.5.1',
  './js/shell/icons.js?v=2.5.1',
  './js/shell/input.js?v=2.5.1',
  './js/shell/save.js?v=2.5.1',
  './js/shell/screens.js?v=2.5.1',
  './js/shell/share.js?v=2.5.1',
  './js/shell/update.js?v=2.5.1',
  './js/shell/wishes.js?v=2.5.1',
  './js/sim/baum-plan.js?v=2.5.1',
  './js/sim/bosses/baum.js?v=2.5.1',
  './js/sim/bosses/common.js?v=2.5.1',
  './js/sim/bosses/detlef.js?v=2.5.1',
  './js/sim/bosses/gans.js?v=2.5.1',
  './js/sim/bosses/index.js?v=2.5.1',
  './js/sim/bosses/nuss.js?v=2.5.1',
  './js/sim/bosses/saugi.js?v=2.5.1',
  './js/sim/bot.js?v=2.5.1',
  './js/sim/cat.js?v=2.5.1',
  './js/sim/challenges.js?v=2.5.1',
  './js/sim/entities.js?v=2.5.1',
  './js/sim/forks.js?v=2.5.1',
  './js/sim/generator.js?v=2.5.1',
  './js/sim/land.js?v=2.5.1',
  './js/sim/phrases.js?v=2.5.1',
  './js/sim/physics.js?v=2.5.1',
  './js/sim/places.js?v=2.5.1',
  './js/sim/sky.js?v=2.5.1',
  './js/sim/util.js?v=2.5.1',
  './js/sim/weather.js?v=2.5.1',
  './js/sim/world.js?v=2.5.1',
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

// Files with ?v= never change: an exact match from the cache, the network only on a miss. Never another
// version's file, or old and new modules would run together. Only `install` fills the cache.
async function versioned(request) {
  const cache = await caches.open(CACHE_NAME);
  return (await cache.match(request)) || fetch(request);
}

// The page itself: network first, so that a new version is found at once; on a weak line the complete old set.
async function page(request) {
  const cache = await caches.open(CACHE_NAME);
  const cached = () => cache.match('./index.html');
  let timer;
  const timeout = new Promise((resolve) => { timer = setTimeout(resolve, 1500, null); });
  try {
    const response = await Promise.race([fetch(request), timeout]);
    if (response && response.ok) return response;
    return (await cached()) || response || await fetch(request);
  } catch {
    return (await cached()) || Response.error();
  } finally {
    clearTimeout(timer);
  }
}

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.origin !== location.origin || !url.href.startsWith(self.registration.scope)) return;
  const start = new URL('./', self.registration.scope).pathname;
  if (event.request.mode === 'navigate') {
    // gallery.html and audiotest.html are for development and always come from the network
    if (url.pathname === start || url.pathname === `${start}index.html`) event.respondWith(page(event.request));
  } else if (url.searchParams.has('v')) event.respondWith(versioned(event.request));
});
