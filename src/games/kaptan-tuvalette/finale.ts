import type { Pt, Rect, Sprite } from '../../kit'
import { ROOMS } from './deck'
import { inside } from './layout'
import { L } from './lines'
import { capArt, wigTop } from './captain'
import { at, line } from './palette'
import { shipWig } from './paper'
import { sing, type Theme } from './prints'
import { flag, gullArt, gullWing, quayArt } from './scenery'
import type { Arrival } from './voyage'
import { MARCH, type World } from './world'

/** The captain bursts out last, the way of the whole feast becomes bunting, and the funnel is ready to be touched. */
export async function relief(w: World, a: Arrival, unbroken: boolean): Promise<void> {
  const { g, ship, captain, roll, trail, say } = w
  g.music(null)
  void roll.body.to({ scale: 0 }, { d: 0.3, ease: 'inBack' }).then(() => { roll.body.visible = false })
  await w.beat(0.35)
  g.sfx('fos'); ship.shakeLoo(24); ship.beg(false)
  void ship.door(1, 0.1)
  captain.dress({ costume: 'wig', left: a.left, prints: a.prints, prop: null })
  captain.mood('joy'); captain.rest(0); captain.root.visible = true; ship.captainIn(false)
  // After a good feast his cap would be out of the picture, and the whole ship's wig even more so.
  void ship.stepBack(() => (unbroken ? shipWigSize(ship.l.portrait).top : wigTop(a.left) * ship.l.size), 0.6)
  captain.stand(w.doorstep)
  const size = ship.l.size
  captain.root.scale = size * 0.5; void captain.root.to({ scale: size }, { d: 0.45, ease: 'back' })
  captain.hat.sy = 0.3; void captain.hat.to({ sy: 1 }, { d: 1, ease: 'elastic', delay: 0.2 })
  await captain.go(w.stage, 0.5, 3)
  captain.proud()
  g.sfx('oh'); say.answer(L.herkes.relief)
  ROOMS.forEach((r, i) => g.after(i * 0.07, () => { const p = ship.cabins[r].person; p.mood('joy'); void p.root.hop(24, 0.45) }))
  await w.beat(0.7)
  trail.whipAway(ship.l.funnel)
  void ship.door(0, 0.3)
  if (unbroken) growShipWig(w)
  await bunting(w, a.prints.slice(-20))
  w.paintRing()
}

/** How finely the cord is drawn, and where flags may hang on it. */
const STEP = 6
/** Flags from bow to funnel to stern. Every flag plays the note of its room. None hangs before the captain's face, nor before the funnel, which has rings to show. */
async function bunting(w: World, prints: readonly Theme[]): Promise<void> {
  const { g, ship, captain } = w, n = prints.length, cord = g.add('', { parent: ship.layer.top, inert: true }), flags = prints.map(() => g.add('', { parent: ship.layer.top, scale: 0, inert: true }))
  const hang = (): void => {
    const { funnel: f, loo, wheelhouse: h, hull, deck, stand, portrait } = ship.l
    const ropes: Pt[][] = [[{ x: hull.x + 6, y: deck - 14 }, { x: loo.x + 6, y: loo.y + 6 }, { x: h.x - 10, y: h.y + 4 }]]
    // On a tall ship it goes along the roof and is tied to the rim of the low funnel; behind the funnel only a wide ship has room for more.
    if (portrait) ropes[0].push({ x: h.x + h.w - 4, y: h.y + 6 }, { x: f.x + 22, y: f.y + 4 })
    else {
      ropes[0].push({ x: f.x + 6, y: f.y + 6 })
      ropes.push([{ x: f.x + f.w - 9, y: f.y + 12 }, { x: hull.x + hull.w + 16, y: deck - 22 }])
    }
    const free: Pt[] = []
    let cords = ''
    for (const posts of ropes) posts.slice(1).forEach((b, i) => {
      const a = posts[i], long = Math.hypot(b.x - a.x, b.y - a.y), m = Math.ceil(long / STEP)
      const way = Array.from({ length: m + 1 }, (_, k): Pt => { const t = k / m; return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t + Math.sin(t * Math.PI) * long * 0.09 } })
      cords += line('M' + way.map(p => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join('L'), '#8A93A6', 4)
      free.push(...way.filter(p => Math.abs(p.x - stand.x) > 50 && (p.x < f.x - 18 || p.x > f.x + f.w + 22)))
    })
    cord.draw(cords)
    const size = Math.min(1, Math.max(0.68, (free.length * STEP) / n / 38))
    flags.forEach((fl, i) => { const p = free[Math.floor(((i + 0.5) / n) * free.length)]; fl.draw(at(0, 0, flag(prints[i]), `scale(${size.toFixed(2)})`)).at(p.x, p.y) })
  }
  hang(); ship.onPlace.add(hang)
  // He stands in front of his bunting, however high his hair is.
  captain.root.toFront()
  g.sfx('firr', { pitch: 1.2 })
  const step = Math.min(0.2, 1.9 / n)
  flags.forEach((f, i) => g.after(i * step, () => { void f.to({ scale: 1 }, { d: 0.3, ease: 'back' }); sing(g, prints[i], { up: i >= n - 4 ? 12 : 0 }); f.idle('sway', 7, 1.3 + (i % 3) * 0.2) }))
  // The funnel can be touched while the last flags are still popping up.
  await w.beat(Math.max(0.4, n * step - 0.5))
}
/** How high the ship's own wig is, how big the cap on it, and where the top of that cap is above the roof deck. */
const shipWigSize = (portrait: boolean) => { const high = portrait ? 320 : 280, cap = portrait ? 2.5 : 3; return { high, cap, top: high + 8 + 32 * cap } }
/** The crown of an unbroken feast: the captain's wig grows until the ferry herself wears it, cap and all. */
function growShipWig(w: World): void {
  const { g, ship } = w, s = g.add('', { parent: ship.layer.top, inert: true, back: true, scale: 0 })
  const put = (): void => {
    const { hull, deck, portrait } = ship.l, { high, cap } = shipWigSize(portrait)
    s.draw(shipWig(hull.w + 20, high) + at(0, -high + 26, capArt(), `rotate(-7) scale(${cap})`)).at(hull.x + hull.w / 2, deck - 34)
    // The funnel pokes out.
    ship.funnel.moveTo(ship.layer.top); s.toBack()
  }
  put(); ship.onPlace.add(put)
  g.sfx('slideUp', { pitch: 0.7 }); g.sfx('magic')
  void s.to({ scale: 1 }, { d: 1.3, ease: 'elastic' })
  s.idle('breathe', 1, 2.6)
}

/** va-PUUU-rrr! Every red ring on the funnel adds a voice; from the sixth on the chord moves up into gold. */
function horn(w: World): void {
  const { g, ship, mem } = w, chord = [53, 57, 60, 65, 69].slice(0, Math.min(5, mem.rings)), lift = mem.rings > 5 ? 2 : 0
  g.note('brass', 41, { dur: 0.12, vol: 0.5 }); g.note('brass', 48, { dur: 0.12, vol: 0.3 })
  g.sfx('vapur', { vol: 0.8 })
  for (const n of [34, 41, 46]) g.note('brass', n + lift, { dur: 0.75, vol: 0.55, delay: 0.15 })
  chord.forEach((n, i) => g.note('brass', n + lift, { dur: 0.7, vol: 0.3, delay: 0.17 + i * 0.02 }))
  g.tone({ wave: 'sawtooth', from: 116, to: 88, dur: 0.4, vol: 0.14, delay: 0.86, vib: [24, 14], lp: 700 })
  const { funnel: f } = ship.l, top = ship.stage({ x: f.x + f.w / 2, y: f.y })
  void ship.funnel.squash(0.24)
  g.after(0.14, () => {
    void ship.funnel.squash(-0.26)
    g.burst(top.x, top.y, { n: 20, shape: 'bubble', colors: ['#fff', '#F1F6FA', '#DCE6EF'], power: 460, angle: -90, spread: 46, gravity: -60, size: 34, life: 0.9 })
  })
}

/** The harbour that waits for its ship in the lower right corner. */
class Quay {
  private readonly root: Sprite
  private readonly gull: Sprite
  private readonly wing: Sprite
  private grab: { from: Pt; at: Pt; moved: boolean } | null = null
  private readonly pull = { x: 0, y: 0 }
  /** From out of the picture (0) to its place (1). */
  private readonly arrival = { v: 0 }
  constructor(private w: World, private onMoor: () => void) {
    const { g } = w
    this.root = g.add('', { layer: 'front' })
    this.gull = g.add(gullArt('smile'), { parent: this.root, x: 14, y: -4 })
    this.wing = g.add(gullWing(), { parent: this.gull, x: -30, y: -62 })
    g.add(quayArt(), { parent: this.root })
    this.gull.idle('bob', 2, 1.6)
    g.onLayout(() => this.place())
    g.sfx('chirp', { pitch: 0.7 })
    void g.tween(this.arrival, { v: 1 }, { d: 0.9, ease: 'back', onUpdate: () => this.place() }).then(() => this.wave())
  }
  private get home(): Pt { const { g } = this.w; return { x: g.W - 62, y: g.H - 78 } }
  private place(): void { const h = this.home; this.root.at(h.x + this.pull.x + (1 - this.arrival.v) * 330, h.y + this.pull.y) }
  get area(): Rect { return { x: this.root.x - 82, y: this.root.y - 142, w: 170, h: 230 } }
  get ready(): boolean { return this.arrival.v > 0.97 }
  /** Where a finger takes hold of it, and where the ship is. */
  get way(): [Pt, Pt] { return [{ x: this.root.x - 6, y: this.root.y - 30 }, { x: this.root.x - 210, y: this.root.y - 60 }] }
  wave(): void {
    this.gull.draw(gullArt('joy')); this.w.g.after(1.1, () => this.gull.draw(gullArt('smile')))
    this.w.g.sfx('chirp', { pitch: 0.8 }); void this.gull.hop(16, 0.36)
    void this.wing.to({ rot: 60 }, { d: 0.14 }).then(() => this.wing.to({ rot: 10 }, { d: 0.14 })).then(() => this.wing.to({ rot: 60 }, { d: 0.14 })).then(() => this.wing.to({ rot: 0 }, { d: 0.25 }))
  }
  down(p: Pt): void { this.grab = { from: p, at: { ...this.pull }, moved: false }; void this.root.squash(0.06); this.w.g.sfx('grab', { vol: 0.7 }) }
  move(p: Pt): void {
    const c = this.grab
    if (!c) return
    const dx = p.x - c.from.x, dy = p.y - c.from.y
    if (Math.hypot(dx, dy) > 14) c.moved = true
    this.pull.x = Math.min(30, c.at.x + dx); this.pull.y = Math.max(-150, Math.min(30, c.at.y + dy)); this.place()
    if (this.ready && this.pull.x < -120) { this.grab = null; this.onMoor() }
  }
  up(): void {
    const c = this.grab
    this.grab = null
    if (!c) return
    if (!c.moved) { this.wave(); void this.w.g.showHint(); return }
    void this.w.g.tween(this.pull, { x: 0, y: 0 }, { d: 0.5, ease: 'elastic', onUpdate: () => this.place() })
  }
  /** The ship is tied up: a bump, and everybody leans. */
  async moor(): Promise<void> {
    const { g, ship } = this.w
    this.wave()
    await g.tween(this.pull, { x: -150, y: -34 }, { d: 0.6, ease: 'inOut', onUpdate: () => this.place() })
    g.sfx('thud', { pitch: 0.8 }); g.sfx('squeak', { pitch: 0.6 }); void ship.hull.wobble(5); void this.root.squash(-0.1)
    ship.splash()
  }
}

/** Horn after horn, for as long as it is fun; then the ship comes home. Resolves when she is moored. */
export async function horns(w: World): Promise<void> {
  const { g, ship, captain, mem, say } = w
  void g.instruct(L.tipi.horn, { silent: true }); say.answer(L.tipi.horn)
  await w.ask(() => {
    const f = ship.l.funnel, a = ship.stage({ x: f.x, y: f.y }), b = ship.stage({ x: f.x + f.w, y: f.y + f.h })
    return { x: a.x - 20, y: a.y - 20, w: b.x - a.x + 40, h: b.y - a.y + 40 }
  }, () => { void ship.funnel.wobble(9); g.sfx('bosduduk', { pitch: 0.8 }) }, L.tipi.horn)

  let turn = 0
  const crew = [...ROOMS, 'kaptan'] as const
  const blast = (): void => {
    horn(w)
    const who = crew[turn++ % crew.length]
    g.after(0.15, () => {
      ship.jump(turn === 1 ? 46 : 16)
      if (who === 'kaptan') { captain.mood('joy'); captain.proud(); void captain.root.hop(40, 0.5) } else { const p = ship.cabins[who].person; p.mood('joy'); void p.root.hop(46, 0.5); sing(g, ship.cabins[who].theme, { up: 12, delay: 0.1 }) }
      if (turn === 1) ROOMS.forEach(r => void ship.cabins[r].person.root.hop(40, 0.55))
    })
  }
  blast()
  g.earn(); mem.finished()
  ship.steady(true); ship.circling = false
  g.after(0.7, () => { captain.salute(); say.answer(L.kaptan.ahead) })
  g.after(1.5, () => g.music(MARCH))

  await new Promise<void>(home => {
    const since = g.clock.now
    let quay: Quay | null = null, still = 0, moored = false, lastBlast = since
    const moor = (): void => { if (moored || !quay) return; moored = true; off(); w.hands = null; w.move = () => null; w.help = () => {}; void quay.moor().then(home) }
    const off = g.tick((dt, now) => {
      still += dt
      // After twelve quiet seconds; or, for somebody who can't stop tooting, after half a minute, without disturbing them.
      if (!quay && (still > 12 || now - since > 26)) { quay = new Quay(w, moor); still = 0 }
      if (quay && still > 20) moor()
      if (quay && still > 6 && still - dt <= 6) void g.showHint()
    })
    // Blast after blast, and never twice on the same spot.
    w.move = () => (quay?.ready ? { drag: quay.way } : { tap: ship.stage({ x: ship.l.funnel.x + ship.l.funnel.w * (0.34 + (turn % 3) * 0.16), y: ship.l.funnel.y + ship.l.funnel.h / 2 }) })
    w.help = () => { still = 0; if (!quay) say.answer(L.tipi.horn); else quay.wave(); void g.showHint() }
    w.hands = {
      down: p => {
        still = 0
        if (quay && p.x > quay.area.x && p.y > quay.area.y && p.y < quay.area.y + quay.area.h) { quay.down(p); return }
        const q = ship.local(p), thing = ship.whatAt(q)
        g.fx.ring(p.x, p.y, 46, '#fff', 0.35)
        // Here the funnel is what everybody waits for: it also hears touches that are a little beside it.
        if (thing.kind === 'funnel' || inside(q, ship.l.funnel, 16)) { if (g.clock.now - lastBlast > 0.22) { lastBlast = g.clock.now; blast() } }
        else if (Math.hypot(q.x - captain.root.x, q.y - captain.root.y + 70) < 70) { captain.proud(); void captain.root.hop(26, 0.4); g.sfx('boing') }
        else if (thing.kind === 'pipe') ship.knockPipe(q)
        else if (thing.kind === 'light') ship.tickleLight()
        else if (thing.kind === 'room') ship.perform(thing.room)
        else if (thing.kind === 'loo') { ship.shakeLoo(12); g.sfx('knock') }
        else if (thing.kind === 'wheelhouse') { ship.hopFrames(() => true); g.sfx('toy') }
        else if (thing.kind === 'sea') { g.sfx('splash', { vol: 0.5 }); g.burst(p.x, p.y, { n: 9, shape: 'drop', colors: ['#fff', '#8FC4E6'], power: 300, angle: -90, spread: 70, size: 18 }) }
        else g.burst(p.x, p.y, { n: 5, shape: 'paper', colors: ['#fff'], power: 160, gravity: 90, size: 14 })
      },
      move: p => quay?.move(p),
      up: () => quay?.up(),
    }
  })
}
