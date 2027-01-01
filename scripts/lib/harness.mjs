// Opens one game in a real browser and plays it. Used by check-game.mjs and by hand-written scripts:
//
//   import { open } from '/abs/path/scripts/lib/harness.mjs'
//   const t = await open('my-game', { view: 'tablet', seed: 3 })
//   await t.advance(1500)            // 1.5 s of game time pass, then the game stands still
//   await t.do(await t.move())       // perform what nextMove() suggests
//   await t.tap(500, 300)            // stage units
//   await t.drag([{x: 200, y: 300}, {x: 640, y: 420}])
//   await t.shot('after-drag')       // .shots/my-game/after-drag.png
//   console.log(await t.state(), t.errors); await t.close()
import { mkdirSync, readdirSync, rmSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join, resolve } from 'node:path'

const require = createRequire(import.meta.url)
export const ROOT = resolve(import.meta.dirname, '../..')
export const VIEWS = {
  tablet: { width: 1024, height: 768 },
  'tablet-portrait': { width: 768, height: 1024 },
  phone: { width: 780, height: 360 },
  'phone-portrait': { width: 390, height: 744 },
  desktop: { width: 1440, height: 860 },
}
let server, browser, url
/** Games opened by this script. While there are any, all others get a stand-in tile, so that a neighbour who is being written can't break the app. */
const wanted = new Set()
const standIns = {
  name: 'stand-ins', enforce: 'pre',
  load(file) {
    const id = /\/src\/games\/([^/]+)\/meta\.ts$/.exec(file)?.[1]
    if (id && wanted.size && !wanted.has(id)) return `export default ${JSON.stringify({ id, title: id, say: id, skill: '', color: '#ccc', icon: '', sticker: '' })}`
  },
}
async function boot() {
  if (server) return
  const { createServer } = await import('vite')
  const cacheDir = join(ROOT, `.vite-${process.pid}`)
  // Remove what scripts left behind that were killed.
  for (const f of readdirSync(ROOT)) {
    const pid = /^\.vite-(\d+)$/.exec(f)?.[1]
    if (!pid) continue
    try { process.kill(+pid, 0) } catch (e) { if (e.code === 'ESRCH') rmSync(join(ROOT, f), { recursive: true, force: true }) }
  }
  server = await createServer({
    root: ROOT, configFile: join(ROOT, 'vite.config.ts'), logLevel: 'error', cacheDir, plugins: [standIns],
    optimizeDeps: { noDiscovery: true, include: [] },
    server: { port: 20000 + (process.pid % 20000), strictPort: false, hmr: false, watch: null, host: '127.0.0.1' },
  })
  await server.listen()
  url = server.resolvedUrls.local[0]
  const { chromium } = require('playwright')
  browser = await chromium.launch({ args: ['--disable-gpu-vsync', '--mute-audio'] })
  process.once('exit', () => rmSync(cacheDir, { recursive: true, force: true }))
}
export async function shutdown() {
  await browser?.close(); await server?.close()
  browser = server = undefined
}
const sleep = ms => new Promise(r => setTimeout(r, ms))

export async function openMenu({ view = 'tablet', dev = true, touch = true, dpr = 1 } = {}) {
  if (wanted.size) { wanted.clear(); server?.moduleGraph.invalidateAll() }
  await boot()
  const ctx = await browser.newContext({ viewport: VIEWS[view] ?? view, hasTouch: touch, deviceScaleFactor: dpr, locale: 'tr-TR' })
  const page = await ctx.newPage(), errors = []
  page.on('pageerror', e => errors.push('pageerror: ' + (e.stack ?? e.message).split('\n').slice(0, 4).join(' | ')))
  page.on('console', m => { if (m.type() === 'error') errors.push('console: ' + m.text()) })
  await page.goto(`${url}${dev ? '?dev' : ''}`)
  return { page, ctx, errors, url, close: () => ctx.close() }
}

export async function open(id, { view = 'tablet', seed = 1, clock = 'manual', speed = 1, touch = clock === 'real', dpr = 1, paper, prepare } = {}) {
  if (!wanted.has(id)) { wanted.add(id); server?.moduleGraph.invalidateAll() }
  await boot()
  const ctx = await browser.newContext({ viewport: VIEWS[view] ?? view, hasTouch: true, deviceScaleFactor: dpr, locale: 'tr-TR' })
  const page = await ctx.newPage(), errors = []
  page.on('pageerror', e => errors.push('pageerror: ' + (e.stack ?? e.message).split('\n').slice(0, 4).join(' | ')))
  page.on('console', m => { if (m.type() === 'error') errors.push('console: ' + m.text()) })
  await prepare?.(page)
  await page.goto(`${url}?dev&clock=${clock}&seed=${seed}&speed=${speed}${paper ? `&paper=${paper}` : ''}#${id}`)
  await page.waitForFunction(() => window.__tipi, null, { timeout: 15000 }).catch(() => { throw new Error(`game "${id}" did not start: ${errors.join('\n') || 'unknown id?'}`) })
  const cdp = touch ? await ctx.newCDPSession(page) : null
  const manual = clock === 'manual'
  const t = {
    page, errors, id, view, manual,
    advance: ms => (manual ? page.evaluate(ms => window.__tipi?.advance(ms), ms) : sleep(ms / speed)),
    state: () => page.evaluate(() => { const s = window.__tipi?.state; return s ? JSON.parse(JSON.stringify(s)) : null }),
    move: () => page.evaluate(() => window.__tipi?.move() ?? null),
    client: p => page.evaluate(p => window.__tipi.g.toClient(p.x, p.y), p),
    async shot(name, o = {}) {
      const dir = o.dir ?? join(ROOT, '.shots', id); mkdirSync(dir, { recursive: true })
      const path = join(dir, `${name}.png`); await page.screenshot({ path }); return path
    },
    /** One finger along points in client pixels. `pace` = game ms between two samples, `stay` = ms the finger lies still at the end before it lifts. */
    async finger(points, { pace = 33, holdMs = 0, stay = 0, cancel = false } = {}) {
      if (cdp) {
        const send = (type, p) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: p ? [{ x: p.x, y: p.y, id: 1 }] : [] })
        await send('touchStart', points[0]); await t.advance(pace)
        if (holdMs) await t.advance(holdMs)
        for (const p of points.slice(1)) { await send('touchMove', p); await t.advance(pace) }
        if (stay) await t.advance(stay)
        await send(cancel ? 'touchCancel' : 'touchEnd'); await t.advance(pace)
        return
      }
      await page.evaluate(async ({ points, pace, holdMs, stay, cancel, manual }) => {
        const T = window.__tipi, root = document.querySelector('.stage')
        if (!T || !root) return
        const pid = 7000 + Math.floor(performance.now() % 1000)
        const wait = ms => (manual ? T.advance(ms) : new Promise(r => setTimeout(r, ms)))
        const ev = (type, p, target) => target.dispatchEvent(new PointerEvent(type, { pointerId: pid, pointerType: 'touch', isPrimary: true, bubbles: true, cancelable: true, clientX: p.x, clientY: p.y, button: type === 'pointermove' ? -1 : 0, buttons: type === 'pointerup' ? 0 : 1 }))
        const hit = document.elementFromPoint(points[0].x, points[0].y)
        if (!hit) return
        // Buttons of the shell need a click, everything else hears pointer events.
        const b = hit.closest('button')
        if (b) { b.click(); await wait(pace); return }
        ev('pointerdown', points[0], hit); await wait(pace)
        if (holdMs) await wait(holdMs)
        for (const p of points.slice(1)) { ev('pointermove', p, root); await wait(pace) }
        if (stay) await wait(stay)
        ev(cancel ? 'pointercancel' : 'pointerup', points[points.length - 1], root); await wait(pace)
      }, { points, pace, holdMs, stay, cancel, manual })
    },
    /** A thumb lies down at the edge of the glass, where nothing can be taken, and stays there (or lifts again). */
    thumb: (down, which = 0) => page.evaluate(({ down, which }) => {
      const T = window.__tipi, root = document.querySelector('.stage')
      if (!T || !root) return false
      const ev = (type, p, el) => el.dispatchEvent(new PointerEvent(type, { pointerId: 6999, pointerType: 'touch', isPrimary: true, bubbles: true, cancelable: true, clientX: p.x, clientY: p.y, button: 0 }))
      if (!down) { if (window.__thumb) ev('pointerup', window.__thumb, root); window.__thumb = null; return true }
      const v = T.g.view
      const spots = [[0, 0.9], [1, 0.9], [0, 0.6], [1, 0.6], [0, 0.35], [1, 0.35]], first = Math.floor(which * spots.length)
      for (const [a, b] of [...spots.slice(first), ...spots.slice(0, first)]) {
        const p = T.g.toClient(v.x + 45 + a * (v.w - 90), v.y + b * v.h), el = document.elementFromPoint(p.x, p.y)
        if (!el || !root.contains(el) || T.g.input.hit({ target: el })) continue
        window.__thumb = p; ev('pointerdown', p, el); return true
      }
      return false
    }, { down, which }),
    async tap(x, y, o) { await t.finger([await t.client({ x, y })], o) },
    async hold(x, y, ms) { await t.finger([await t.client({ x, y })], { holdMs: ms }) },
    /** Drag along points in stage units. */
    async drag(points, o = {}) {
      const c = []
      for (const p of points) c.push(await t.client(p))
      await t.finger(densify(c, o.step), o)
    },
    /** Perform a move as returned by move(). */
    async do(m, o = {}) {
      if (!m) return
      if (m.kind === 'tap') return t.finger([m.points[0]], o)
      if (m.kind === 'hold') return t.finger([m.points[0]], { ...o, holdMs: m.sec * 1000 })
      return t.finger(densify(m.points, m.kind === 'path' ? 16 : 40), { pace: m.kind === 'path' ? 20 : 33, ...o })
    },
    close: () => ctx.close(),
  }
  return t
}
export function densify(pts, step = 40) {
  const out = [pts[0]]
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i], n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / step))
    for (let k = 1; k <= n; k++) out.push({ x: a.x + ((b.x - a.x) * k) / n, y: a.y + ((b.y - a.y) * k) / n })
  }
  if (out.length > 1) out.push(out[out.length - 1])
  return out
}

/** Things that can be checked on any frame: covered corners, tiny targets, heavy scenes. */
export const inspect = (page, move) => page.evaluate(move => {
  const T = window.__tipi, stage = document.querySelector('.stage')
  if (!T || !stage) return null
  const u = T.g.toClient(1, 0).x - T.g.toClient(0, 0).x, small = []
  // Whatever is popping in or out just now has no size of its own yet.
  const growing = T.g.clock.tweens.filter(w => w.target.el && ['scale', 'sx', 'sy'].some(k => k in w.goal)).map(w => w.target.el)
  for (const [e, r] of T.g.input.regs) {
    if (!(r.tap?.ctl.enabled || r.drag?.ctl.enabled || r.hold?.ctl.enabled) || !e.isConnected || e.closest('[pointer-events=none]')) continue
    if (growing.some(el => el.contains(e))) continue
    const b = e.getBoundingClientRect()
    if (b.width < 1 || b.height < 1) continue // hidden or scaled away: nobody can touch it
    if (b.width / u < 100 || b.height / u < 100) { const c = r.sprite.center(); small.push(`${Math.round(b.width / u)}×${Math.round(b.height / u)} near (${Math.round(c.x / 20) * 20}, ${Math.round(c.y / 20) * 20})`) }
  }
  // A stroke is for a surface or a ribbon. If it begins on something that is only tapped or held, the finger never gets to it.
  let taken = null
  if (move?.kind === 'path') {
    const at = move.points[0], el = document.elementFromPoint(at.x, at.y), r = el && stage.contains(el) ? T.g.input.hit({ target: el }) : null
    if (r && !r.drag?.ctl.enabled) taken = `(${Math.round(move.raw[0].x)}, ${Math.round(move.raw[0].y)})`
  }
  return { nodes: stage.querySelectorAll('*').length, small, taken }
}, move)

/**
 * Lets the robot play to the end. Returns a report; never throws for a stuck game.
 * `meddle(recentMoves)` is called whenever the game suggests nothing because a scene is running: a child does not keep still then. `slow()` gives options for the next gesture.
 * `thumb` (a random source): in every other scene a thumb comes to rest on the glass and lies there until after the next move. It must not hold anything up.
 */
export async function play(t, { maxSec = 600, maxIdle = 20, before, onStep, meddle, slow, thumb, rnd = Math.random } = {}) {
  const report = { finished: false, moves: 0, gameSec: 0, longestWait: 0, waits: [], problems: new Set(), stuck: null, kinds: {} }
  let same = 0, lastKey = '', waited = 0, recent = [], calm = false, resting = false, asked = false, s = await t.state()
  const begin = s.now
  while (true) {
    await t.advance(250)
    s = await t.state()
    if (!s) { report.stuck = 'the game closed itself'; break }
    if (s.finished) { report.finished = true; break }
    report.gameSec = s.now - begin
    if (report.gameSec > maxSec) { report.stuck = `not finished after ${maxSec} s of game time`; break }
    const m = await t.move()
    if (!m) {
      waited += 0.25
      if (thumb && !asked && waited > 0.5) { asked = true; if (thumb() < 0.5) resting = await t.thumb(true, thumb()) }
      if (meddle && !calm && waited > 0.25) {
        const from = s.now; await meddle(recent); waited += ((await t.state())?.now ?? from) - from
        // A scene may go on for as long as the child plays with it. It is only stuck if it does not go on without a finger either.
        if (waited > maxIdle) { calm = true; report.waits.push(`a scene went on for as long as the child played with it; fine if that is meant (at ${report.gameSec.toFixed(0)} s)`); waited = 0 }
        continue
      }
      if (waited > maxIdle) { report.stuck = `nextMove() returned nothing for ${maxIdle} s (at ${report.gameSec.toFixed(0)} s, last said: ${s.said.at(-1)})`; break }
      continue
    }
    if (waited > report.longestWait) report.longestWait = waited
    if (waited > 4 && !meddle) report.waits.push(`${waited.toFixed(1)} s without anything to do before ${m.kind} at ${report.gameSec.toFixed(0)} s`)
    waited = 0; calm = false
    const far = m.raw.filter(p => p.x < 0 || p.y < 0 || p.x > s.W || p.y > s.H)
    for (const p of m.raw) {
      if (!Number.isFinite(p.x) || !Number.isFinite(p.y)) report.problems.add(`nextMove gives a broken point: ${JSON.stringify(m.raw)}`)
    }
    if (far.length) report.problems.add(`${m.kind} leaves the ${s.W}×${s.H} safe area, e.g. (${far[0].x.toFixed(0)}, ${far[0].y.toFixed(0)})`)
    const a = m.raw[0]
    if (a && a.y < 125 && (a.x < 125 || a.x > s.W - 125)) report.problems.add(`${m.kind} at (${a.x.toFixed(0)}, ${a.y.toFixed(0)}) lies in a corner reserved for the home button or Tipi`)
    const look = await inspect(t.page, m)
    if (look?.taken) report.problems.add(`the suggested stroke starts on another control at ${look.taken}, which takes the touch: move its start or make that control's touch area smaller`)
    if (look?.small.length) report.problems.add(`touch targets under 100 units: ${[...new Set(look.small)].slice(0, 5).join(', ')}`)
    if (look && look.nodes > 3000) report.problems.add(`heavy scene: ${look.nodes} SVG nodes`)
    await onStep?.(m, s, report)
    if (before) await before(m, s)
    const now = before ? await t.move() : m
    if (now) await t.do(now, slow?.())
    if (resting) await t.thumb(false)
    resting = asked = false
    if (now) recent = [now, ...recent].slice(0, 6)
    report.moves++; report.kinds[m.kind] = (report.kinds[m.kind] ?? 0) + 1
    const key = JSON.stringify([m.kind, m.raw.map(p => [Math.round(p.x / 8), Math.round(p.y / 8)]), s.said.length, s.progress.length, s.cheers])
    same = key === lastKey ? same + 1 : 0
    lastKey = key
    if (same > 14) { report.stuck = `the same ${m.kind} was done ${same} times without effect: ${JSON.stringify(m.raw.slice(0, 3))}`; break }
  }
  report.problems = [...report.problems]
  const end = await t.state()
  report.said = end?.said ?? []; report.progress = end?.progress ?? []; report.sfx = [...new Set(end?.sfx ?? [])]
  return report
}
/** Small seeded random source for the clumsy tests. */
export function dice(seed) { let s = seed; return () => { s = (s * 16807) % 2147483647; return s / 2147483647 } }
