/* Service worker for GTAIM6, made by src/build.py from src/sw.js.
   Network-first for the page itself so new builds appear right away when online,
   with offline cache fallback for assets, fonts and icons. */
const VERSION = 'a535dc7f44d9';
const FILES = ["./", "index.html", "manifest.webmanifest", "assets/art.js?v=1cf79f826a", "assets/fonts/barlow-condensed-500.woff2", "assets/fonts/barlow-condensed-600.woff2", "assets/fonts/barlow-condensed-700.woff2", "assets/fonts/barlow-condensed-800.woff2", "assets/fonts/pixelify-sans-700.woff2", "assets/icons/icon-192.png", "assets/icons/icon-512.png", "assets/intro/gtaim6-logo.png"];
const CACHE = 'gtaim6-' + VERSION;
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    const old = (await caches.keys()).filter(k => k.startsWith('gtaim6-') && k !== CACHE);
    await Promise.all(old.map(k => caches.delete(k)));
    await self.clients.claim();
    if (old.length) for (const c of await self.clients.matchAll({ type: 'window' })) c.postMessage({ type: 'updated', version: VERSION });
  })());
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  if (req.url.endsWith('/firebase-applet-config.json')) return;
  /* always try the network first for HTML/navigation so updates show immediately */
  if (req.mode === 'navigate' || req.url.endsWith('/index.html') || req.url.endsWith('/')) {
    e.respondWith(
      fetch(req, { cache: 'no-store' })
        .then(res => {
          const copy = res.clone();
          caches.open(CACHE).then(c => c.put('index.html', copy));
          return res;
        })
        .catch(() => caches.match('index.html', { cacheName: CACHE }))
    );
    return;
  }
  e.respondWith(caches.match(req, { cacheName: CACHE }).then(r => r || fetch(req)));
});
