const CACHE_NAME = 'gnc-parent-v6';
const FONT_CACHE = 'gnc-fonts-v1';
const CORE_ASSETS = [
  '/',
  '/index.html',
  '/manifest.webmanifest',
  '/logo-192.png',
  '/logo-512.png',
  '/logo-maskable-192.png',
  '/logo-maskable-512.png',
  '/apple-touch-icon.png',
];
const BUILD_ASSETS = [];

const FONT_ORIGINS = new Set([
  'https://fonts.googleapis.com',
  'https://fonts.gstatic.com',
]);

self.addEventListener('install', (event) => {
  const assets = Array.from(new Set([...CORE_ASSETS, ...BUILD_ASSETS]));
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) =>
        Promise.allSettled(
          assets.map((url) =>
            cache.add(new Request(url, { cache: 'reload' }))
          )
        )
      )
      .catch(() => undefined)
  );
  // Activate immediately only on first install; updates wait for user reload or SKIP_WAITING.
  if (!self.registration.active) {
    self.skipWaiting();
  }
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k !== CACHE_NAME && k !== FONT_CACHE)
            .map((k) => caches.delete(k))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

// Notifications, which arrive whether or not the app is open.
self.addEventListener('push', (event) => {
  let note = {};
  try {
    note = event.data.json();
  } catch {
    // A message that cannot be read still shows the college name.
  }
  event.waitUntil(
    self.registration.showNotification(note.title || 'Guru Nanak College', {
      body: note.body || '',
      icon: '/logo-192.png',
      tag: note.tag,
      renotify: Boolean(note.tag),
      data: { open: note.open },
    })
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const open = event.notification.data && event.notification.data.open;
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windows) => {
      // Reuse the open app; the visit form is not the app.
      const app = windows.find((w) => !new URL(w.url).searchParams.has('visit'));
      if (app) {
        app.postMessage({ type: 'OPEN', open });
        return app.focus();
      }
      return self.clients.openWindow(open ? `/?open=${open}` : '/');
    })
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const reqUrl = new URL(request.url);

  // Cache Google Fonts separately so deploys never drop English/Tamil webfonts.
  if (FONT_ORIGINS.has(reqUrl.origin)) {
    if (reqUrl.origin === 'https://fonts.gstatic.com') {
      // Font binaries are immutable -> cache-first
      event.respondWith(
        caches.open(FONT_CACHE).then((cache) =>
          cache.match(request).then((cached) => {
            if (cached) return cached;
            return fetch(request)
              .then((res) => {
                if (res.ok || res.type === 'opaque') {
                  cache.put(request, res.clone());
                }
                return res;
              })
              .catch(() => cached || Response.error());
          })
        )
      );
    } else {
      // Font CSS -> stale-while-revalidate
      event.respondWith(
        caches.open(FONT_CACHE).then((cache) =>
          cache.match(request).then((cached) => {
            const networkFetch = fetch(request)
              .then((res) => {
                if (res.ok || res.type === 'opaque') {
                  cache.put(request, res.clone());
                }
                return res;
              })
              .catch(() => cached);
            return cached || networkFetch;
          })
        )
      );
    }
    return;
  }

  // Never intercept other cross-origin requests or API endpoints.
  if (reqUrl.origin !== self.location.origin) return;
  if (reqUrl.pathname.startsWith('/api/')) return;

  // Navigation requests: network-first, fallback to cached app shell (works for / and /?visit).
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((res) => {
          if (res.ok) {
            const clone = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put('/index.html', clone));
          }
          return res;
        })
        .catch(() =>
          caches.match('/index.html').then((cached) => cached || caches.match('/'))
        )
    );
    return;
  }

  // Content-hashed Vite build assets: cache-first.
  if (reqUrl.pathname.startsWith('/assets/')) {
    event.respondWith(
      caches.open(CACHE_NAME).then((cache) =>
        cache.match(request).then((cached) => {
          if (cached) return cached;
          return fetch(request).then((res) => {
            if (res.ok) {
              cache.put(request, res.clone());
            }
            return res;
          });
        })
      )
    );
    return;
  }

  // Web app manifest: network-first so Android Chrome/WebAPK always sees display/icon changes.
  if (reqUrl.pathname === '/manifest.webmanifest') {
    event.respondWith(
      fetch(request)
        .then((res) => {
          if (res.ok) {
            const clone = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
          }
          return res;
        })
        .catch(() => caches.match(request))
    );
    return;
  }

  // Other same-origin static files (icons): stale-while-revalidate.
  event.respondWith(
    caches.open(CACHE_NAME).then((cache) =>
      cache.match(request).then((cached) => {
        const networkFetch = fetch(request)
          .then((res) => {
            if (res.ok) {
              cache.put(request, res.clone());
            }
            return res;
          })
          .catch(() => cached);
        return cached || networkFetch;
      })
    )
  );
});
