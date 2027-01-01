// Tipitooo 2 offline cache. Generated from scripts/sw.template.js at build time.
// The app itself is stored at once. Sounds are big: each is stored when it is first played, and the rest follow one by one
// when the page asks for it. Their addresses change with their content, so an update only fetches those that are new.
const APP = 'tipitooo2-app-__VERSION__', SOUNDS = 'tipitooo2-sounds'
const FILES = __FILES__

self.addEventListener('install', e => {
  // Past the browser's own cache, which may still hold the page of an older version.
  e.waitUntil(caches.open(APP).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()))
})
self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    // A page that is open right now still belongs to the version before this one, so that one stays as well.
    const older = (await caches.keys()).filter(k => k.startsWith('tipitooo2-') && k !== APP && k !== SOUNDS)
    for (const k of older.slice(0, -1)) await caches.delete(k)
    await self.clients.claim()
  })())
})

async function file(request) {
  const c = await caches.open(APP), o = { ignoreSearch: true }
  return (await c.match(request, o)) ?? (await caches.match(request, o)) ?? fetch(request)
}
async function sound(url) {
  const c = await caches.open(SOUNDS), hit = await c.match(url)
  if (hit) return hit
  const answer = await fetch(url)
  if (answer.status === 200) await c.put(url, answer.clone()).catch(() => {}) // no room: then it is not kept
  return answer
}
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url)
  if (e.request.method !== 'GET' || url.origin !== location.origin) return
  e.respondWith(url.pathname.endsWith('.mp3') ? sound(url.href) : file(e.request))
})

/** The page sends the addresses of all its sounds: fetch what is missing, then drop what it no longer uses. */
let filling = false
self.addEventListener('message', e => {
  if (!Array.isArray(e.data?.sounds) || filling) return
  filling = true
  e.waitUntil((async () => {
    try {
      for (const url of e.data.sounds) if (!(await sound(url)).ok) return
      const c = await caches.open(SOUNDS)
      for (const r of await c.keys()) if (!e.data.sounds.includes(r.url)) await c.delete(r)
    } catch { /* no network: next time */ } finally { filling = false }
  })())
})
