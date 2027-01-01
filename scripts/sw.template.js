// Tipitooo 2 offline cache. Generated from scripts/sw.template.js at build time.
// The app itself is stored at once. Sounds are big: each is stored when it is first played, and the rest follow one by one
// while the menu is open. They are kept by content, so an update only fetches those that have changed.
const APP = 'tipitooo2-app-__VERSION__', SOUNDS = 'tipitooo2-sounds'
const FILES = __FILES__
const AUDIO = __AUDIO__

const keyOf = path => `${new URL(path, self.registration.scope).href}?${AUDIO[path]}`
const pathOf = url => './' + url.href.split('?')[0].slice(self.registration.scope.length)

self.addEventListener('install', e => {
  e.waitUntil(caches.open(APP).then(c => c.addAll(FILES)).then(() => self.skipWaiting()))
})
self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith('tipitooo2-') && k !== APP && k !== SOUNDS) await caches.delete(k)
    const wanted = new Set(Object.keys(AUDIO).map(keyOf)), c = await caches.open(SOUNDS)
    for (const r of await c.keys()) if (!wanted.has(r.url)) await c.delete(r)
    await self.clients.claim()
  })())
})

async function sound(path) {
  const c = await caches.open(SOUNDS), key = keyOf(path), hit = await c.match(key)
  if (hit) return hit
  const answer = await fetch(key)
  if (answer.status === 200) await c.put(key, answer.clone()).catch(() => {}) // no room: then it is not kept
  return answer
}
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url)
  if (e.request.method !== 'GET' || url.origin !== location.origin) return
  const path = pathOf(url)
  if (path in AUDIO) e.respondWith(sound(path))
  else e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(hit => hit ?? fetch(e.request)))
})
let filling = false
self.addEventListener('message', e => {
  if (e.data !== 'sounds' || filling) return
  filling = true
  e.waitUntil((async () => {
    for (const path of Object.keys(AUDIO)) { try { if (!(await sound(path)).ok) break } catch { break } }
    filling = false
  })())
})
