/* Chess Arena: network-first navigation with an explicit offline message.
 * Deliberately never caches page/JS/models/textures in CacheStorage.
 * This keeps new builds visible and avoids stale chess game code. */
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", event => event.waitUntil(self.clients.claim()));
self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET" || request.mode !== "navigate" ||
      new URL(request.url).origin !== self.location.origin) return;
  event.respondWith(fetch(request, { cache: "no-store" }).catch(() => new Response(
    '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Chess Arena – Offline</title><body style="font:18px Arial,sans-serif;background:#101923;color:#f6e5c4;text-align:center;padding:2rem"><h1>Chess Arena</h1><p>No connection. Reconnect to load the latest game.</p><button onclick="location.reload()" style="padding:12px">Try again</button></body></html>',
    { status: 503, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } }
  )));
});
