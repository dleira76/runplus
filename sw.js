// sw.js — cache intelligent : index.html toujours depuis le réseau
const CACHE = 'runplan-static-v1';
const STATIC_ASSETS = [
  '/runplus/manifest.json',
  '/runplus/icon-192.png',
  '/runplus/icon-512.png'
];

self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(
    caches.open(CACHE).then(c => c.addAll(STATIC_ASSETS).catch(() => {}))
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;

  const url = new URL(e.request.url);

  // index.html et racine : toujours réseau, jamais cache
  if (url.pathname === '/runplus/' || url.pathname === '/runplus/index.html') {
    e.respondWith(
      fetch(e.request, { cache: 'no-store' })
        .catch(() => caches.match(e.request)) // fallback offline
    );
    return;
  }

  // sw.js lui-même : toujours réseau
  if (url.pathname === '/runplus/sw.js') {
    e.respondWith(fetch(e.request, { cache: 'no-store' }));
    return;
  }

  // Assets statiques : cache en priorité, réseau en fallback
  e.respondWith(
    caches.match(e.request).then(cached => {
      if (cached) return cached;
      return fetch(e.request).then(res => {
        if (res && res.status === 200) {
          const clone = res.clone();
          caches.open(CACHE).then(c => c.put(e.request, clone));
        }
        return res;
      });
    })
  );
});
