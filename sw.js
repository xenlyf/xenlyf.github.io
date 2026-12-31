const APP_VERSION = '3.4.15';
const CACHE_NAME = 'xenlyf-shell-v3.4.15';
const APP_SHELL = [
  './',
  './index.html',
  './manifest.webmanifest?v=3.4.15',
  './assets/js/theme-bootstrap.js?v=3.4.15',
  './assets/css/app.css?v=3.4.15',
  './assets/js/app.js?v=3.4.15',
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

async function precacheCurrentShell() {
  const cache = await caches.open(CACHE_NAME);
  await Promise.all(APP_SHELL.map(async path => {
    const url = new URL(path, self.registration.scope);
    const request = new Request(url.href, { cache: 'reload' });
    const response = await fetch(request);
    if (!response.ok) throw new Error(`Could not precache ${path}: HTTP ${response.status}`);
    await cache.put(url.href, response);
  }));
}

self.addEventListener('install', event => {
  event.waitUntil(precacheCurrentShell().then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith('xenlyf-shell-') && key !== CACHE_NAME).map(key => caches.delete(key)));
    await self.clients.claim();
    const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const client of windows) client.postMessage({ type: 'XENLYF_VERSION', version: APP_VERSION });
  })());
});

self.addEventListener('message', event => {
  if (event.data?.type === 'SKIP_WAITING') event.waitUntil(self.skipWaiting());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;

  const url = new URL(request.url);
  const isAppCodeOrDocument = request.mode === 'navigate'
    || ['document', 'script', 'style', 'worker', 'manifest'].includes(request.destination)
    || /\.(?:html?|m?js|css|webmanifest)$/i.test(url.pathname);

  if (isAppCodeOrDocument) {
    // Revalidate app code on every online load. The old worker's cache-first policy
    // was the reason a refreshed page could keep executing stale JS and CSS.
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      try {
        const response = await fetch(request, { cache: 'no-cache' });
        if (response && response.ok) await cache.put(request, response.clone());
        return response;
      } catch {
        const cached = await cache.match(request) || await cache.match(new URL(request.url).origin + url.pathname);
        if (cached) return cached;
        if (request.mode === 'navigate') {
          const index = await cache.match(new URL('./index.html', self.registration.scope).href);
          if (index) return index;
        }
        return Response.error();
      }
    })());
    return;
  }

  // Stable media and other shell assets retain a cache-first offline path.
  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    const cached = await cache.match(request);
    if (cached) return cached;
    try {
      const response = await fetch(request);
      if (response && response.ok) await cache.put(request, response.clone());
      return response;
    } catch {
      return Response.error();
    }
  })());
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
