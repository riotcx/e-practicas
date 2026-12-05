const scope = new URL(self.registration.scope);
const cachePrefix = `workos:${scope.pathname}:`;
const CACHE_VERSION = `${cachePrefix}v5`;
const STATIC_CACHE = `${CACHE_VERSION}-static`;
const FONT_CACHE = `${CACHE_VERSION}-fonts`;
const appUrl = (path) => new URL(path, scope).href;

const PRECACHE_ASSETS = [
  "./",
  "index.html",
  "manifest.json",
  "favicon.svg",
  "icon-192.png",
  "icon-512.png",
].map(appUrl);

// 1. Instalación y Precaching
self.addEventListener("install", (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(STATIC_CACHE).then((cache) => {
      return cache.addAll(PRECACHE_ASSETS).catch((err) => {
        console.warn("[SW] Precaching error:", err);
      });
    })
  );
});

// 2. Activación y Limpieza de Cachés Antiguas
self.addEventListener("activate", (event) => {
  const allowedCaches = [STATIC_CACHE, FONT_CACHE];
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.map((key) => {
          const isLegacyCache = scope.pathname === "/" && /^workos-v\d+-(static|fonts)$/.test(key);
          if (isLegacyCache || (key.startsWith(cachePrefix) && !allowedCaches.includes(key))) {
            return caches.delete(key);
          }
        })
      );
    }).then(() => self.clients.claim())
  );
});

// 3. Manejo de Mensajes para Activación Inmediata de Actualizaciones
self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "SKIP_WAITING") {
    self.skipWaiting();
  }
});

// 4. Estrategias de Fetching Inteligente
self.addEventListener("fetch", (event) => {
  // Solo interceptar peticiones HTTP(S) GET
  if (event.request.method !== "GET" || !event.request.url.startsWith("http")) {
    return;
  }

  const url = new URL(event.request.url);

  // A. Omitir endpoints en tiempo real (Firebase Auth, Firestore, WebSockets, APIs backend)
  if (
    (url.hostname.endsWith(".googleapis.com") && url.hostname !== "fonts.googleapis.com") ||
    url.hostname.includes("firebase") ||
    url.hostname.includes("cloudfunctions.net") ||
    url.pathname.startsWith("/api/") ||
    url.pathname.startsWith(`${scope.pathname}api/`)
  ) {
    return;
  }

  // B. Omitir archivos de desarrollo de Vite
  if (url.pathname.startsWith(`${scope.pathname}src/`) || url.pathname.includes("hot-update") || url.pathname.includes("@vite")) {
    return;
  }

  // C. Estrategia Stale-While-Revalidate para Google Fonts
  if (url.hostname === "fonts.googleapis.com" || url.hostname === "fonts.gstatic.com") {
    event.respondWith(
      caches.open(FONT_CACHE).then((cache) => {
        return cache.match(event.request).then((cachedResponse) => {
          const fetchPromise = fetch(event.request).then((networkResponse) => {
            if (networkResponse.ok) {
              cache.put(event.request, networkResponse.clone());
            }
            return networkResponse;
          }).catch(() => cachedResponse);

          return cachedResponse || fetchPromise;
        });
      })
    );
    return;
  }

  if (url.origin !== scope.origin || !url.pathname.startsWith(scope.pathname)) {
    return;
  }

  // D. Estrategia Network-First para Navegación HTML
  // Garantiza que el usuario reciba siempre la versión desplegada más reciente, con fallback offline
  if (event.request.mode === "navigate" || url.pathname === scope.pathname || url.pathname.endsWith(".html")) {
    event.respondWith(
      fetch(event.request)
        .then((response) => {
          if (response.ok) {
            const clone = response.clone();
            caches.open(STATIC_CACHE).then((cache) => cache.put(event.request, clone));
          }
          return response;
        })
        .catch(async () => {
          const cache = await caches.open(STATIC_CACHE);
          const cached = await cache.match(event.request);
          if (cached) return cached;
          const fallback = await cache.match(appUrl("index.html"));
          if (fallback) return fallback;
          return new Response("Work OS está sin conexión. Conéctate a internet para sincronizar.", {
            headers: { "Content-Type": "text/html; charset=utf-8" },
          });
        })
    );
    return;
  }

  // E. Estrategia Cache-First para Assets Compilados con Hash
  if (url.pathname.startsWith(`${scope.pathname}assets/`)) {
    event.respondWith(
      caches.open(STATIC_CACHE).then(async (cache) => {
        const cachedResponse = await cache.match(event.request);
        if (cachedResponse) {
          return cachedResponse;
        }
        return fetch(event.request).then((networkResponse) => {
          if (networkResponse.ok) {
            cache.put(event.request, networkResponse.clone());
          }
          return networkResponse;
        });
      })
    );
    return;
  }

  // F. Estrategia Stale-While-Revalidate para resto de archivos estáticos (íconos, imágenes)
  event.respondWith(
    caches.open(STATIC_CACHE).then(async (cache) => {
      const cachedResponse = await cache.match(event.request);
      const fetchPromise = fetch(event.request).then((networkResponse) => {
        if (networkResponse.ok) {
          cache.put(event.request, networkResponse.clone());
        }
        return networkResponse;
      }).catch(() => cachedResponse);

      return cachedResponse || fetchPromise;
    })
  );
});
