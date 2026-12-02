const CACHE_NAME = "abrantyie-site-v1";
const CACHE_TTL_MS = 30 * 1000;

self.addEventListener("install", () => self.skipWaiting());

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith("abrantyie-site-") && key !== CACHE_NAME).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    try {
      const response = await fetch(new Request(request, { cache: "no-store" }));
      if (response && response.ok) {
        const headers = new Headers(response.headers);
        headers.set("X-Site-Cache-Time", String(Date.now()));
        await cache.put(request, new Response(await response.clone().arrayBuffer(), {
          status: response.status, statusText: response.statusText, headers
        }));
      }
      return response;
    } catch (error) {
      const cached = await cache.match(request);
      if (!cached) throw error;
      const cachedAt = Number(cached.headers.get("X-Site-Cache-Time") || 0);
      if (!cachedAt || Date.now() - cachedAt > CACHE_TTL_MS) {
        await cache.delete(request);
        throw error;
      }
      return cached;
    }
  })());
});
