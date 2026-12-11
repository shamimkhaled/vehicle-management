const CACHE_NAME = 'garagehub-pwa-v7';
const STATIC_ASSETS = [
  '/manifest.json',
  '/icon-192.png',
  '/icon-512.png',
  '/icon-maskable-512.png',
  '/apple-touch-icon.png',
  '/favicon.ico',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(STATIC_ASSETS);
    })
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  // Purge ALL older caches immediately to prevent stale styling / code
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.map((key) => {
          if (key !== CACHE_NAME) {
            console.log('[SW] Purging old cache:', key);
            return caches.delete(key);
          }
        })
      );
    })
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  const url = new URL(req.url);

  // 1. Strictly ignore non-HTTP/HTTPS schemes (e.g. chrome-extension://, moz-extension://)
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    return;
  }

  // 2. DO NOT intercept Next.js chunks, dev assets, HMR, or WebSockets!
  // In development, Next.js generates dynamic hash URLs and hot reload modules.
  if (
    url.pathname.startsWith('/_next/') ||
    req.headers.get('Upgrade') === 'websocket'
  ) {
    return; // Pass through to standard browser network pipeline
  }

  // 3. In local development (localhost / 127.0.0.1), always use NETWORK FIRST
  // to guarantee instant hot reload and fresh CSS styling
  if (url.hostname === 'localhost' || url.hostname === '127.0.0.1') {
    if (url.pathname.startsWith('/api/')) {
      event.respondWith(
        fetch(req).catch(async () => {
          const cached = await caches.match(req);
          if (cached) return cached;
          return new Response(JSON.stringify({ error: 'Offline mode active' }), {
            headers: { 'Content-Type': 'application/json' },
            status: 503,
          });
        })
      );
      return;
    }

    // For HTML and other assets on localhost: Network first, never trap stale CSS!
    event.respondWith(
      fetch(req).catch(async () => {
        const cached = await caches.match(req);
        if (cached) return cached;
        return new Response('Offline', { status: 503, statusText: 'Offline' });
      })
    );
    return;
  }

  // 4. Production API Requests: Network first with graceful offline fallback
  if (url.pathname.startsWith('/api/')) {
    event.respondWith(
      fetch(req).catch(async () => {
        const cached = await caches.match(req);
        if (cached) return cached;
        return new Response(JSON.stringify({ error: 'Offline mode active' }), {
          headers: { 'Content-Type': 'application/json' },
          status: 503,
        });
      })
    );
    return;
  }

  // 5. Production Static assets: Network first for navigation, cache fallback
  event.respondWith(
    fetch(req)
      .then((networkResponse) => {
        if (
          networkResponse &&
          networkResponse.status === 200 &&
          req.method === 'GET'
        ) {
          const responseToCache = networkResponse.clone();
          caches.open(CACHE_NAME).then((cache) => {
            try {
              cache.put(req, responseToCache);
            } catch (err) {
              // Ignore cache write errors
            }
          });
        }
        return networkResponse;
      })
      .catch(async () => {
        const cached = await caches.match(req);
        if (cached) return cached;
        if (req.mode === 'navigate') {
          return caches.match('/');
        }
        return new Response('Offline', { status: 503 });
      })
  );
});
