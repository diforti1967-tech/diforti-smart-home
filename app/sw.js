/* Service worker Casa Diforti — cache offline */
const CACHE = 'diforti-v12';
const ASSETS = [
  './', './index.html', './manifest.webmanifest',
  './assets/css/styles.css',
  './assets/js/vendor.js', './assets/js/brands.js', './assets/js/core.js',
  './assets/js/integrations.js', './assets/js/views.js', './assets/js/views2.js',
  './assets/js/voice.js', './assets/js/app.js', './assets/js/env.js',
  './assets/img/icon.svg'
];
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.pathname.indexOf('/api/') === 0) return;
  e.respondWith(
    caches.match(req).then(hit => hit || fetch(req).then(res => {
      if (res.ok && url.origin === location.origin) {
        const copy = res.clone();
        caches.open(CACHE).then(c => c.put(req, copy));
      }
      return res;
    }).catch(() => caches.match('./index.html')))
  );
});
