/* Muse live player cache (generic). Files fetched from raw.githubusercontent.com at a full 40-hex commit SHA are
 * immutable, so they are kept cache-first forever: an unchanged asset is never downloaded twice, and a push only
 * downloads what changed. Branch-name URLs and the GitHub API always go to the network. */
const CACHE = 'muse-live-v1';
const PINNED = /^https:\/\/raw\.githubusercontent\.com\/[^/]+\/[^/]+\/[0-9a-f]{40}\//;
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const u = e.request.url;
  if (e.request.method !== 'GET' || !PINNED.test(u)) return;
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    const hit = await c.match(u);
    if (hit) return hit;
    const r = await fetch(u, { mode: 'cors', credentials: 'omit' });
    if (r.ok) c.put(u, r.clone()).catch(() => {});
    return r;
  })());
});
