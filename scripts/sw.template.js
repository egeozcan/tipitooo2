// Tipitooo 2 offline cache. Generated from scripts/sw.template.js at build time.
const CACHE = 'tipitooo2-__VERSION__'
const FILES = __FILES__

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()))
})
self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(ks => Promise.all(ks.filter(k => k.startsWith('tipitooo2-') && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim()),
  )
})
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url)
  if (e.request.method !== 'GET' || url.origin !== location.origin) return
  e.respondWith(
    caches.match(e.request, { ignoreSearch: true }).then(hit => hit ?? fetch(e.request)),
  )
})
