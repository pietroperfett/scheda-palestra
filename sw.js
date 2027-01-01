/* Service worker: shell offline, solo richieste GET stesso dominio.
   Le chiamate verso ntfy.sh non passano mai da qui. */
const CACHE = 'gym-v21';
const SHELL = [
  './',
  'index.html',
  'styles.css',
  'data.js',
  'core.js',
  'charts.js',
  'notifications.js',
  'views.js',
  'stats.js',
  'app.js',
  'manifest.webmanifest',
  'apple-touch-icon.png',
  'icon-192.png',
  'icon-512.png',
  'fonts/barlow-400-latin.woff2',
  'fonts/barlow-500-latin.woff2',
  'fonts/barlow-600-latin.woff2',
  'fonts/barlow-700-latin.woff2',
  'fonts/barlow-condensed-600-latin.woff2',
  'fonts/barlow-condensed-700-latin.woff2',
  'fonts/barlow-condensed-800-latin.woff2',
  'fonts/barlow-condensed-700-italic-latin.woff2',
  'fonts/barlow-condensed-800-italic-latin.woff2'
];

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE)
      .then(c => c.addAll(SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith('gym-') && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

async function networkFirst(req) {
  const cache = await caches.open(CACHE);
  try {
    const res = await fetch(req);
    if (res && res.ok) {
      cache.put('index.html', res.clone()).catch(() => {});
      return res;
    }
    if (res) return res;
  } catch {}
  const hit = (await cache.match('index.html')) || (await cache.match('./'));
  return hit || new Response('Offline', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}

async function cacheFirst(req) {
  const cache = await caches.open(CACHE);
  const hit = await cache.match(req, { ignoreSearch: true });
  if (hit) return hit;
  try {
    const res = await fetch(req);
    if (res && res.ok) cache.put(req, res.clone()).catch(() => {});
    return res;
  } catch {
    return new Response('', { status: 504, statusText: 'Offline' });
  }
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  let url;
  try { url = new URL(req.url); } catch { return; }
  if (url.origin !== self.location.origin) return;
  if (req.mode === 'navigate') {
    e.respondWith(networkFirst(req));
    return;
  }
  e.respondWith(cacheFirst(req));
});
