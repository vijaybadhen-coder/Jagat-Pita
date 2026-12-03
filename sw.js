const CACHE = 'grb-launch-v4';

const ASSETS = [
  './index.html',
  './manifest.json',
  './logo.jpg',
  './guru.jpg',
  './icon-192.png',
  './icon-512.png'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE)
      .then(cache => cache.addAll(ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(
        keys.filter(key =>
          key.startsWith('grb-') && key !== CACHE
        ).map(key => caches.delete(key))
      )
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const req = event.request;
  const url = new URL(req.url);

  if (req.method !== 'GET') return;
  if (url.origin !== self.location.origin) return;
  if (req.headers.has('Authorization')) return;

  const scope = new URL(self.registration.scope);
  if (!url.pathname.startsWith(scope.pathname)) return;

  const path = url.pathname.slice(scope.pathname.length);
  const isPublicImage =
    /^[a-zA-Z0-9_-]+\.(jpg|jpeg|png|webp)$/i.test(path);

  const allowed =
    ASSETS.includes('./' + path) ||
    isPublicImage ||
    path === '';

  if (!allowed || url.search) return;

  event.respondWith(
    fetch(req).then(async response => {
      if (response.ok && !response.redirected) {
        const cache = await caches.open(CACHE);
        await cache.put(req, response.clone());
      }
      return response;
    }).catch(async () => {
      const cached = await caches.match(req);
      if (cached) return cached;

      if (req.mode === 'navigate') {
        const home = await caches.match('./index.html');
        if (home) return home;
      }

      return new Response('Offline', {status: 503});
    })
  );
});
