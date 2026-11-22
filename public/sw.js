/**
 * CalTracker Service Worker (public/sw.js)
 *
 * Implements Task 4.4:
 * - Caches app shell and static immutable assets only.
 * - STRICTLY NEVER caches /api/* routes, personal user logs, or signed image URLs.
 * - Serves friendly /offline fallback page when user navigates without connection.
 */

const CACHE_NAME = "caltracker-shell-v1";
const OFFLINE_URL = "/offline";

const STATIC_ASSETS = [
  "/",
  "/offline",
  "/manifest.json",
  "/icon-192.png",
  "/icon-512.png",
  "/icon-maskable.png",
];

// Install: pre-cache the shell & offline page
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(STATIC_ASSETS);
    })
  );
  self.skipWaiting();
});

// Activate: clean older cache versions
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))
      );
    })
  );
  self.clients.claim();
});

// Fetch interception
self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // 1. Never cache non-GET requests
  if (request.method !== "GET") {
    return;
  }

  // 2. Never cache API routes, auth endpoints, or signed image URLs (Personal Data Privacy)
  if (
    url.pathname.startsWith("/api/") ||
    url.pathname.includes("/storage/v1/object/sign/") ||
    url.pathname.includes("/auth/")
  ) {
    return;
  }

  // 3. Navigation requests: Network-first with fallback to /offline
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request).catch(async () => {
        const cache = await caches.open(CACHE_NAME);
        const cachedOffline = await cache.match(OFFLINE_URL);
        return cachedOffline || new Response("Offline - Check your internet connection", { status: 503 });
      })
    );
    return;
  }

  // 4. Static assets (/_next/static/*, fonts, images in shell): Cache-first
  if (url.pathname.startsWith("/_next/static/") || STATIC_ASSETS.includes(url.pathname)) {
    event.respondWith(
      caches.match(request).then((cachedResponse) => {
        if (cachedResponse) {
          return cachedResponse;
        }
        return fetch(request).then((networkResponse) => {
          if (networkResponse && networkResponse.status === 200) {
            const responseToCache = networkResponse.clone();
            caches.open(CACHE_NAME).then((cache) => {
              cache.put(request, responseToCache);
            });
          }
          return networkResponse;
        });
      })
    );
  }
});
