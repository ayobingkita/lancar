// Offline support: cache the whole app once, serve it from cache, swap caches when VERSION changes.
const VERSION = 'lancar-2377f5a5a4';
const ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './css/app.css',
  './js/app.js',
  './js/art.js', './js/i18n.js', './js/data/id.js',
  './js/course.js',
  './js/homework.js',
  './js/placement.js',
  './js/quiz.js',
  './js/schedule.js',
  './js/speech.js',
  './js/store.js',
  './js/ui.js',
  './js/data/videos.js',
  './js/data/placement.js',
  './js/data/library.js',
  './js/data/beginner.js',
  './js/data/intermediate.js',
  './js/data/advanced.js',
  './js/steps.js',
  './js/views/settings.js',
  './js/views/parts.js',
  './js/views/welcome.js',
  './js/views/today.js',
  './js/views/course.js',
  './js/views/session.js',
  './js/views/homework.js',
  './js/views/library.js',
  './js/views/progress.js',
  './fonts/familjen-grotesk.woff2',
  './icons/favicon.svg',
  './icons/apple-touch-icon.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(VERSION)
      .then((cache) => cache.addAll(ASSETS.map((url) => new Request(url, { cache: 'reload' }))))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      // Other apps live on this web address too, so only LANCAR's own old caches are deleted.
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('lancar-') && k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;
  event.respondWith(
    caches.open(VERSION).then(async (cache) => {
      const hit = await cache.match(request, { ignoreSearch: true });
      if (hit) return hit;
      if (request.mode === 'navigate') return fetch(request).catch(() => cache.match('./index.html'));
      return fetch(request);
    }),
  );
});
