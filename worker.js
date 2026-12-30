// version and files are injected by build-worker.mjs. Keep running matches
// on their original version until all clients of that version have closed.
const scope = self.registration.scope
const prefix = 'ogats:' + scope + ':'
const cacheName = prefix + version
const shell = new URL('index.html', scope).href
const resources = new Set(files.map((file) => new URL(file, scope).href))
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(cacheName)
      .then((cache) =>
        cache.addAll(
          [...resources].map((url) => new Request(url, { cache: 'reload' })),
        ),
      ),
  )
})
self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys())
        if (key.startsWith(prefix) && key !== cacheName)
          await caches.delete(key)
      await self.clients.claim()
    })(),
  )
})
self.addEventListener('fetch', (event) => {
  const req = event.request
  if (
    req.method !== 'GET' ||
    !req.url.startsWith(scope) ||
    req.headers.has('range')
  )
    return
  const url = new URL(req.url)
  if (req.mode === 'navigate') url.search = ''
  const key = url.href === scope ? shell : url.href
  if (!resources.has(key)) return
  event.respondWith(
    caches
      .open(cacheName)
      .then(async (cache) => (await cache.match(key)) || fetch(req)),
  )
})
