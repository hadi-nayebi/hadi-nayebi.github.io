const scope = new URL(self.registration.scope);
const indexURL = new URL('../media-f2aa3e82c6132ac65a4b.json', scope);
const packed = fetch(indexURL).then(response => {
  if (!response.ok) throw new Error('Media index unavailable');
  return response.json();
});
const pending = new Map();
const recent = new Map();
self.addEventListener('install', event => event.waitUntil(self.skipWaiting()));
self.addEventListener('activate', event => event.waitUntil(self.clients.claim()));

function media(name) {
  if (recent.has(name)) {
    const bytes = recent.get(name);
    recent.delete(name);
    recent.set(name, bytes);
    return bytes;
  }
  if (!pending.has(name)) {
    const promise = fetch(new URL('../media/' + name, scope), { cache: 'force-cache' })
      .then(response => {
        if (!response.ok) throw new Error('Media unavailable: ' + name);
        return response.arrayBuffer();
      }).then(buffer => {
        const bytes = new Uint8Array(buffer);
        if (recent.size >= 10) recent.delete(recent.keys().next().value);
        recent.set(name, bytes);
        return bytes;
      }).finally(() => pending.delete(name));
    pending.set(name, promise);
  }
  return pending.get(name);
}
async function assetResponse(request, path) {
  const entry = (await packed)[path];
  if (!entry) return fetch(request);
  const [name, start, end, mime, compressed] = entry;
  const body = Array.isArray(name)
    ? new Blob(await Promise.all(name.map(media)))
    : new Blob([(await media(name)).slice(start, end)]);
  const stream = compressed ? body.stream().pipeThrough(new DecompressionStream('deflate')) : body.stream();
  return new Response(stream, { headers: { 'Content-Type': mime } });
}
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  const prefix = scope.pathname + 'assets/';
  if (url.origin !== scope.origin || !url.pathname.startsWith(prefix) || event.request.method !== 'GET') return;
  const path = decodeURIComponent(url.pathname.slice(scope.pathname.length));
  event.respondWith(assetResponse(event.request, path));
});
