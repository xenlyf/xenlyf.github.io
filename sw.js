const CACHE_NAME = 'xenlyf-shell-v3.4.7';
const APP_SHELL = [
  './',
  './index.html',
  './manifest.webmanifest',
  './assets/css/app.css',
  './assets/js/app.js',
  './assets/js/db.js',
  './assets/js/data.js',
  './assets/js/ui.js',
  './assets/js/views.js',
  './assets/js/backup.js',
  './assets/js/backup-core.js',
  './assets/js/backup-worker.js',
  './assets/icons/favicon.svg',
  './assets/icons/icon-192.png',
  './assets/icons/icon-512.png'
];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(APP_SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith('xenlyf-shell-') && key !== CACHE_NAME).map(key => caches.delete(key)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;
  if (request.mode === 'navigate') {
    // HTML is the deployment entry point: prefer the network so users do not
    // remain pinned to an old document, and fall back to the app shell offline.
    event.respondWith(fetch(request).then(response => {
      if (response && response.ok) {
        const copy = response.clone();
        caches.open(CACHE_NAME).then(cache => cache.put(request, copy));
        caches.open(CACHE_NAME).then(cache => cache.put('./index.html', response.clone()));
      }
      return response;
    }).catch(() => caches.match(request).then(cached => cached || caches.match('./index.html'))));
    return;
  }
  event.respondWith(caches.match(request).then(cached => {
    if (cached) return cached;
    return fetch(request).then(response => {
      if (response && response.ok && request.url.startsWith(self.location.origin)) {
        const copy = response.clone();
        caches.open(CACHE_NAME).then(cache => cache.put(request, copy));
      }
      return response;
    }).catch(() => { throw new Error('This resource is not available offline.'); });
  }));
});

// System notifications open the relevant XENLYF workspace, focusing an existing
// app window when possible instead of creating duplicate tabs.
self.addEventListener('notificationclick', event => {
  const requestedPage = event.notification?.data?.page;
  const allowedPages = new Set(['today','learning','study','reviews','planner','recovery','ritual','command','problems','settings','guide']);
  const page = allowedPages.has(requestedPage) ? requestedPage : 'today';
  event.notification?.close();
  event.waitUntil((async () => {
    const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const client of windows) {
      if (typeof client.focus === 'function') {
        await client.focus();
        client.postMessage({ type: 'XENLYF_NAVIGATE', page });
        return;
      }
    }
    const target = new URL(`?xenlyf-page=${encodeURIComponent(page)}`, self.registration.scope);
    await self.clients.openWindow(target.href);
  })());
});
