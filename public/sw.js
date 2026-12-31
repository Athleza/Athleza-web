// Minimal, privacy-safe Athleza Service Worker.
// Enables native PWA installation without ever caching private API or auth data.

self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("fetch", () => {
  // Always delegate to the network so authenticated routes, messages, and
  // Supabase API responses are never served from a stale or shared cache.
});
