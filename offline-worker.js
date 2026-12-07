const scope = new URL(self.registration.scope);
const prefix = 'haipai-offline-' + scope.pathname + ':';
const version = prefix + 'v1';
const entry = scope.href;
const assetURLs = ['app.webmanifest', 'icon-192.png', 'icon-512.png']
  .map(path => new URL(path, scope).href);

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const response = await fetch(entry, {cache:'reload'});
    if (!response.ok || !(await response.clone().text()).includes('name="haipai-offline-game"')) {
      throw new Error('The playable game could not be downloaded.');
    }
    const cache = await caches.open(version);
    await cache.addAll(assetURLs);
    await cache.put(entry, response);
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith(prefix) && key !== version) await caches.delete(key);
    }
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;
  if (request.mode === 'navigate' && (url.pathname === scope.pathname || url.pathname === scope.pathname + 'index.html')) {
    event.respondWith((async () => {
      try {
        return await fetch(request);
      } catch {
        const cache = await caches.open(version);
        return (await cache.match(entry)) || Response.error();
      }
    })());
  } else if (assetURLs.includes(url.origin + url.pathname)) {
    event.respondWith((async () => {
      const cache = await caches.open(version);
      return (await cache.match(url.origin + url.pathname)) || fetch(request);
    })());
  }
});
