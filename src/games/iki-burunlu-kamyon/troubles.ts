import { C, type Control, type Game, type Pt, type Sprite } from '../../kit'
import type { Garage } from './garage'
import { midDoor } from './layout'
import { L as SAY } from './lines'
import type { Trouble } from './logic'
import { cat, type CatMood, rustemAsleep } from './people'
import { P, put } from './palette'
import { hammockBack, hammockFront, hoist, lamppost, smallCar, zzz } from './props'
import type { Real } from './real'
import { horn } from './rig'
import { shutterArt } from './scenery'
import { type Double, doubleArt, LEN, sizeOf } from './vehicles'

/** One thing that is wrong with a customer's trip, as the child sees it. */
export interface TroubleView {
  readonly t: Trouble
  readonly line: string
  enter: () => Promise<void>
  /** "Look at me": a hint without the answer. */
  wobble: () => void
  /** After a miss, every trouble shows live whether it would be all right now. */
  answer: (ok: boolean) => void
  /** What goes wrong when it is not. The vehicle is given back wherever it ended up. */
  gag: (real: Real) => Promise<void>
  /** Gülbahar takes it away. */
  lifted: () => Promise<void>
  leave: () => void
  where: () => Pt
}
const stars = (g: Game, x: number, y: number, n = 6) => g.burst(x, y, { n, shape: 'star', colors: [C.lemon, C.snow, P.grip], power: 260, size: 22, life: 0.7 })

// ---------------------------------------------------------------- the shutter

export class Door implements TroubleView {
  readonly line = SAY.tipi.door
  readonly s: Sprite
  private off: () => void
  /** 1 = stuck half down, 0 = rolled up. */
  private v = { down: 0 }
  constructor(private h: Garage, readonly t: Trouble) {
    this.s = h.g.add('', { parent: h.shutters })
    h.g.tap(this.s, () => { h.touched(); this.rattle(); h.usta.look('left') })
    this.off = h.g.onLayout(() => {
      const d = h.L.door
      this.s.draw(shutterArt(d.x1 - d.x0, h.L.stuck - d.y0))
      this.place()
    })
  }
  private place = () => { const L = this.h.L; this.s.at(L.door.x0, L.door.y0 - (1 - this.v.down) * (L.stuck - L.door.y0 + 30)) }
  where = () => ({ x: midDoor(this.h.L), y: this.h.L.stuck - 60 })
  async enter() {
    this.h.g.sfx('kepenk')
    await this.h.g.tween(this.v, { down: 1 }, { d: 0.45, ease: 'bounce', onUpdate: this.place })
    this.h.g.sfx('thud', { pitch: 1.3 })
    this.s.rot = 1.1
    void this.s.to({ rot: 0.7 }, { d: 0.5, ease: 'elastic' })
  }
  rattle() { this.h.g.sfx('kepenk', { pitch: 1.2, vol: 0.7 }); void this.s.shake(9); void this.s.wobble(0.8) }
  wobble() { this.rattle() }
  answer(ok: boolean) { void this.s.to({ rot: ok ? 0 : 0.7 }, { d: 0.3 }); if (ok) { void this.s.hop(10, 0.25); this.h.g.sfx('ding', { pitch: 1.2, vol: 0.6 }) } else void this.s.shake(6) }
  /** DANK! The ladder runs into the shutter, bends like a fishing rod and throws the lot back. */
  async gag(real: Real) {
    const { g } = this.h, L = this.h.L
    real.edgeOn()
    await real.crab({ x: midDoor(L), y: L.door.y1 + 30 * L.S, scale: 0.8 * L.S }, { sec: 0.55 })
    g.sfx('can', { pitch: 0.6 })
    void this.s.shake(20); g.sfx('kepenk')
    for (const b of real.ladders) stars(g, real.root.x + b.x * real.root.scale, L.stuck)
    void real.bend()
    real.face({ mood: 'wow', look: [0, -1] })
    void real.root.squash(0.22)
    await g.wait(0.95)
  }
  /** Shoots up into its box. */
  async open() {
    this.h.g.sfx('kepenk', { pitch: 1.4 }); this.h.g.sfx('slideUp', { vol: 0.5 })
    await this.h.g.tween(this.v, { down: 0 }, { d: 0.28, ease: 'in', onUpdate: this.place })
  }
  async lifted() { await this.open() }
  leave() { void this.open().then(() => { this.off(); this.s.remove() }) }
}

// ---------------------------------------------------------------- the cats

export class Cats implements TroubleView {
  readonly line: string
  readonly cats: Sprite[] = []
  private posts: Sprite[] = []
  private off: () => void
  private stops: (() => void)[] = []
  readonly n: 1 | 2
  private taps: Control[] = []
  /** They have left their lampposts, and are too busy to be stroked. */
  private boarded = false
  private aboard() { this.boarded = true; this.taps.forEach(t => { t.enabled = false }) }
  constructor(private h: Garage, readonly t: Trouble) {
    const { g } = h
    this.n = t.n ?? 1
    this.line = this.n === 2 ? SAY.tipi.twoCats : SAY.tipi.oneCat
    for (let i = 0; i < this.n; i++) {
      this.posts.push(g.add('', { parent: h.yard, inert: true }))
      const s = g.add(cat(i as 0 | 1), { parent: h.yard, hit: 62 }).idle('sway', 0.8, 2.6)
      this.taps.push(g.tap(s, () => { h.touched(); g.sfx('miyav', { pitch: i ? 0.8 : 1.1 }); void s.squash(-0.18); void s.wobble(8) }))
      this.cats.push(s)
    }
    // Paws that feel for a rung which is not there.
    this.stops.push(g.tick((_, now) => this.cats.forEach((s, i) => {
      s.$('.pawL')?.setAttribute('transform', `translate(0 ${(Math.sin(now * 5 + i) * 6).toFixed(1)})`)
      s.$('.pawR')?.setAttribute('transform', `translate(0 ${(Math.sin(now * 5 + i + 2.4) * 6).toFixed(1)})`)
    })))
    this.off = g.onLayout(() => {
      this.posts.forEach((s, i) => { const p = this.spot(i); s.draw(lamppost(h.L.yard - p.y - 55)); s.at(p.x, p.y + 55) })
      if (!this.boarded) this.cats.forEach((s, i) => s.stop().at(this.spot(i).x, this.spot(i).y))
    })
  }
  spot = (i: number): Pt => { const L = this.h.L; return { x: this.n === 1 ? L.cat : L.cats[i], y: L.catY } }
  where = () => this.spot(0)
  mood(m: CatMood, only?: number) { this.cats.forEach((s, i) => { if (only == null || only === i) s.draw(cat(i as 0 | 1, m)) }) }
  async enter() {
    const { g } = this.h
    for (let i = 0; i < this.n; i++) {
      const p = this.spot(i)
      this.posts[i].y = p.y + 360; this.cats[i].y = p.y + 310
      void this.posts[i].to({ y: p.y + 55 }, { d: 0.45, delay: i * 0.12, ease: 'back' })
      void this.cats[i].to({ y: p.y }, { d: 0.5, delay: i * 0.12 + 0.03, ease: 'back' })
      g.after(0.35 + i * 0.25, () => g.sfx('miyav', { pitch: i ? 0.8 : 1.1 }))
    }
    await g.wait(0.6)
  }
  wobble() { this.h.g.sfx('miyav'); this.cats.forEach((s, i) => { void s.hop(22 + i * 8); void s.wobble(10) }) }
  answer(ok: boolean) { this.mood(ok ? 'glad' : 'plead'); if (ok) { this.cats.forEach(s => void s.hop(18, 0.3)); this.h.g.sfx('ding', { pitch: 1.35, vol: 0.6 }) } else this.cats.forEach(s => void s.shake(6)) }
  async gag(real: Real) {
    const { g } = this.h, L = this.h.L, mid = midDoor(L), s = 0.68 * L.S
    await this.h.goOut(real, 0.5)
    const n = real.ladders.length
    if (n > this.n) {
      // Two ladders for one cat: both want it, and they meet in the middle.
      for (const b of real.ladders) void b.s.to({ sy: 1.5, rot: b.x < 0 ? 24 : -24 }, { d: 0.28, ease: 'in' })
      await g.wait(0.28)
      g.sfx('knock', { pitch: 1.3 }); g.sfx('thud', { pitch: 1.6 })
      const p = this.spot(0)
      stars(g, p.x, p.y + 40, 9); this.mood('dizzy'); this.cats.forEach(c => { void c.hop(22); void c.wobble(20) })
      for (const b of real.ladders) void b.s.to({ rot: 0, sy: 1 }, { d: 0.7, ease: 'elastic', delay: 0.2 })
      real.face({ mood: 'wow', look: [0, -1] })
      await g.wait(0.9)
    } else if (n === 1) {
      real.grow(1.5, 0.2)
      const x = real.ladders[0].x * s
      for (const i of [0, 1, 0]) { g.sfx('fren', { pitch: 1 + i * 0.2 }); await real.root.to({ x: this.spot(i).x - x, rot: i ? 5 : -5 }, { d: 0.24, ease: 'inOut' }) }
      void real.root.to({ x: mid, rot: 0 }, { d: 0.3, ease: 'back' }); void real.root.wobble(14)
      real.grow(1); real.face({ mood: 'grumpy' }); stars(g, mid, L.yard - 150 * s)
      this.howl()
      await g.wait(0.9)
    } else { void real.root.squash(0.15); real.face({ mood: 'sad', look: [0, -1] }); this.howl(); await g.wait(1) }
    this.mood('plead')
  }
  private howl() { this.mood('howl'); this.h.g.sfx('ulu'); this.cats.forEach((s, i) => void s.to({ rot: i ? 10 : -10 }, { d: 0.3, ease: 'back' }).then(() => s.to({ rot: 0 }, { d: 0.4, delay: 0.5 }))) }
  /** Each cat leaps to the top of a ladder of its own, slides down it and stays aboard. `there`: the vehicle is still moving until then. */
  async board(real: Real, grow: number, there?: Promise<unknown>) {
    const { g } = this.h
    this.aboard()
    real.grow(grow, 0.25)
    g.sfx('slideUp', { pitch: 1.2, vol: 0.6 })
    await Promise.all([g.wait(0.22), there])
    const s = real.root.scale
    await Promise.all(real.ladders.slice(0, this.n).map(async (b, i) => {
      const c = this.cats[i], x = real.root.x + b.x * s, top = real.root.y + (b.part.y - (b.part.y < -140 ? 98 : 124) * grow) * s, size = 0.8 * s
      await g.wait(i * 0.12)
      this.mood('ride', i); c.calm()
      void c.to({ scale: size }, { d: 0.3 })
      await c.leap(x, top - 30 * size, { d: 0.32, height: 50 })
      g.sfx('slideDown', { pitch: 1.5 + i * 0.25, vol: 0.7 })
      await c.to({ y: real.root.y + (b.part.y - 46) * s }, { d: 0.3, ease: 'in' })
      if (real.gone || c.removed) return
      c.moveTo(real.root); c.at(b.x, b.part.y - 46); c.scale = 0.8
      void c.squash(0.3); g.sfx('miyav', { pitch: 1.3 + i * 0.2 })
    }))
    real.grow(1)
  }
  async lifted() {
    const { g } = this.h, u = this.h.usta
    this.aboard()
    await Promise.all(this.cats.map(async (c, i) => { await g.wait(i * 0.15); this.mood('ride', i); g.sfx('miyav', { pitch: 1.3 }); void c.to({ scale: 0.6 }, { d: 0.4 }); await c.leap(u.s.x + (i ? 34 : -34), u.s.y - 320 * u.s.scale, { d: 0.45, height: 60 }) }))
    await g.wait(0.25)
    await Promise.all(this.cats.map(c => c.to({ scale: 0, y: c.y - 30 }, { d: 0.25, ease: 'inBack' })))
  }
  leave() {
    this.posts.forEach(s => void s.to({ y: s.y + 360 }, { d: 0.35, ease: 'inBack' }).then(() => s.remove()))
    if (!this.boarded) this.cats.forEach(s => void s.to({ alpha: 0 }, { d: 0.2 }).then(() => s.remove()))
    else this.cats.forEach(s => { if (s.el.parentNode === this.h.yard.art) s.remove() })
    this.stops.forEach(f => f()); this.off()
  }
}

// ---------------------------------------------------------------- the nap

export class Nap implements TroubleView {
  readonly line = SAY.tipi.nap
  constructor(private h: Garage, readonly t: Trouble) {}
  where = () => this.h.L.hang
  async enter() { this.h.hang.show('hammock'); this.h.dusk(true); this.h.rig.rest = { mood: 'sleepy', tired: true }; this.h.rig.mood(this.h.rig.rest); this.h.g.sfx('esneme') }
  wobble() { this.h.g.sfx('esneme'); this.h.hang.swing() }
  answer(ok: boolean) { this.h.hang.swing(ok ? 6 : 14); if (ok) this.h.g.sfx('ding', { pitch: 1.1, vol: 0.6 }) }
  /** He nods off onto the horn, and the horn wakes him up. */
  async gag(real: Real) {
    const { g } = this.h
    real.face({ mood: 'sleepy', tired: true })
    for (const b of real.drivers) void b.s.to({ rot: b.flip * 20, y: b.part.y + 8 }, { d: 0.45, ease: 'inOut' })
    g.sfx('horlama')
    await g.wait(0.45)
    horn(g, real.d.id, real.drivers.length, { dur: 0.7, vol: 0.4 })
    for (const b of real.drivers) void b.s.to({ y: b.part.y + 20, rot: b.flip * 26 }, { d: 0.1, ease: 'in' })
    void real.root.shake(8)
    await g.wait(0.5)
    real.face({ mood: 'wow', spiky: true })
    for (const b of real.drivers) { void b.s.to({ y: b.part.y, rot: 0 }, { d: 0.4, ease: 'back' }); void b.s.hop(34, 0.35) }
    void real.root.hop(40, 0.4); g.sfx('boing', { pitch: 1.2 })
    void g.say(SAY.rustem.awake)
    await g.wait(0.7)
  }
  /** Out of the picture and into the hammock: that is where a Rüstem belongs who is not at the wheel. */
  async bed(x: number, y: number) { await this.h.hang.tuckIn(x, y) }
  async lifted() { const r = this.h.rig; await this.bed(r.foldX, this.h.L.gy - 120 * this.h.L.S) }
  leave() { this.h.dusk(false); this.h.rig.rest = {}; this.h.hang.show('hoist') }
}
/** The corner by the door: the hoist, or the hammock whenever somebody is tired. */
export class Hang {
  readonly s: Sprite
  private kind: 'hoist' | 'hammock' = 'hoist'
  private full = false
  private stopSnore: (() => void) | null = null
  constructor(private h: Garage) {
    this.s = h.g.add('', { hitRect: [-60, -76, 120, 152] })
    h.g.tap(this.s, () => { h.touched(); if (this.kind === 'hoist') { h.g.sfx('creak', { pitch: 1.3 }); this.swing(8); h.onHoist() } else { this.swing(16); h.g.sfx(this.full ? 'horlama' : 'creak') } })
    h.g.onLayout(() => this.s.stop().at(h.L.hang.x, h.L.hang.y))
    this.redraw()
  }
  private redraw(): void {
    // Where he wants to be: a pale shape of a sleeping Rüstem, until the real one lies there.
    const him = this.full ? rustemAsleep() : `<g opacity=".26">${rustemAsleep()}</g>`
    this.s.draw(this.kind === 'hoist' ? hoist() : `${hammockBack()}${put(0, 0, him)}${hammockFront(this.full ? 9 : 2)}`)
  }
  show(kind: 'hoist' | 'hammock'): void {
    if (this.kind === kind && !this.full) return
    this.stopSnore?.(); this.stopSnore = null
    this.full = false; this.kind = kind
    const y = this.h.L.hang.y
    void this.s.to({ y: y - 420 }, { d: this.s.y < 0 ? 0.01 : 0.22, ease: 'in' }).then(() => { this.redraw(); this.s.idle('sway', kind === 'hammock' ? 0.9 : 0.35, 3.2); return this.s.to({ y: this.h.L.hang.y }, { d: 0.4, ease: 'back' }) })
  }
  swing(deg = 12): void { void this.s.wobble(deg) }
  async tuckIn(x: number, y: number): Promise<void> {
    const { g } = this.h, L = this.h.L, r = g.add(put(0, 0, rustemAsleep()), { x, y, scale: 0.4, inert: true })
    g.sfx('whoosh', { pitch: 1.3 })
    void r.to({ scale: 1, rot: -360 }, { d: 0.5 })
    await r.leap(L.hang.x, L.hang.y, { d: 0.5, height: 130 })
    r.remove()
    this.full = true; this.redraw(); this.swing(20); g.sfx('boing', { pitch: 0.8 })
    const snore = () => {
      g.sfx('horlama', { vol: 0.7 })
      const z = g.add(zzz(0.9), { x: this.s.x - 20, y: this.s.y - 50, scale: 0.5, inert: true })
      void z.to({ x: z.x + 26, y: z.y - 50, scale: 1.1 }, { d: 1.2, ease: 'linear' }); void z.to({ alpha: 0 }, { d: 0.4, delay: 0.8 }).then(() => z.remove())
    }
    snore()
    this.stopSnore = g.every(1.9, snore)
  }
}

// ---------------------------------------------------------------- the gap

export class Gap implements TroubleView {
  readonly line = SAY.tipi.gap
  readonly cars: Sprite[] = []
  private chalk: Sprite
  private off: () => void
  private stopWipers: () => void
  private stopHops: () => void
  /** Lengths of the two parked ones, in car units. */
  private long: number[]
  /** It would fit right now, and the child has been told so. */
  private fits = false
  private v = { in: 0, k: 1, out: 0, /** How far the near car leans into the picture. */ peek: 0 }
  private favs: Double[]
  constructor(private h: Garage, readonly t: Trouble) {
    const { g } = h
    this.v.k = t.k!
    this.favs = h.saved.favs
    this.chalk = g.add('', { inert: true })
    h.underVehicle(this.chalk)
    this.long = [0, 1].map(i => this.carSize(i).w)
    for (const i of [0, 1]) {
      const s = g.add(this.carArt(i))
      h.beforeMirror(s)
      g.tap(s, () => { h.touched(); g.sfx('toot', { pitch: i ? 1.7 : 1.5, vol: 0.6 }); void s.squash(0.2); void s.hop(16, 0.3) })
      this.cars.push(s)
    }
    this.stopWipers = g.tick((_, now) => this.cars.forEach((s, i) => s.$('.wiper')?.setAttribute('transform', `rotate(${(Math.sin(now * 7 + i * 1.5) * 26).toFixed(1)} 30 -60)`)))
    // Favourites have no wipers to wave with: they take turns to hop, and the far one toots, until somebody fills the gap.
    let turn = 0
    this.stopHops = g.every(2, () => {
      const i = turn++ % 2
      if (this.favs[i] && this.v.in >= 1 && !this.v.out && !this.fits && h.canPlay) this.beckon(i)
    })
    this.off = g.onLayout(() => this.place())
  }
  private beckon(i: number) {
    const s = this.cars[i], { g } = this.h
    void s.hop(20, 0.34); void s.wobble(i ? -4 : 4)
    // The near one is mostly outside the picture: it puts its nose in.
    if (!i) void g.tween(this.v, { peek: 1 }, { d: 0.2, onUpdate: this.place }).then(() => g.tween(this.v, { peek: 0 }, { d: 0.45, ease: 'inOut', onUpdate: this.place }))
    if (i && !g.isTalking && !g.input.busy) g.sfx('toot', { pitch: 1.7, vol: 0.25 })
  }
  /** As high as a small car, and if it is a long one, most of it stands beyond the edge of the picture: its near end is what shows where the gap ends. */
  private carSize(i: number): { s: number; w: number } {
    const f = this.favs[i]
    if (!f) return { s: 1, w: 130 }
    const { w, h } = sizeOf(f), s = Math.min(290 / w, 92 / h)
    return { s, w: w * s }
  }
  /** The two latest favourites park here, as small as cars. Before there are any, two plain cars do. */
  private carArt(i: number, mood: 'calm' | 'wow' | 'glad' = 'calm'): string {
    const f = this.favs[i]
    if (!f) return put(0, 0, smallCar(['#FF8A70', '#7A4FBF'][i], mood), { sx: i ? -1 : 1, sy: 1 })
    return put(0, 0, doubleArt(f, [{ mood: mood === 'glad' ? 'joy' : mood === 'wow' ? 'wow' : 'happy' }, { mood: mood === 'wow' ? 'wow' : 'cheeky' }]), { s: this.carSize(i).s })
  }
  mood(m: 'calm' | 'wow' | 'glad') { this.cars.forEach((s, i) => s.draw(this.carArt(i, m))) }
  /** Left and right end of the chalk box, in stage units. */
  get ends(): [number, number] { const L = this.h.L; return [L.ox, L.ox + 2 * this.v.k * LEN * L.S] }
  private place = () => {
    const L = this.h.L, [a, b] = this.ends, w = b - a, [y0, y1] = L.chalk, away = (1 - this.v.in) * 340 + this.v.out * 1200, half = this.long.map(l => (l / 2 + 4) * L.car.s)
    this.cars[0].at(a - half[0] - away + 30 * this.v.peek * L.car.s, L.car.y); this.cars[1].at(b + half[1] + away, L.car.y)
    // Only the near end can be touched: the rest would lie on top of other things.
    this.cars.forEach((s, i) => { s.scale = L.car.s; s.setHit([i ? -this.long[i] / 2 - 3 : this.long[i] / 2 - 133, 12 - 104 / L.car.s, 136, 104 / L.car.s]) })
    const d = `M${a} ${y1}L${a + 12} ${y0}H${b - 12}L${b} ${y1}Z`, len = (w + 60) * 2
    this.chalk.draw(`<path d="${d}" fill="#fff" opacity="${0.16 * this.v.in}"/><path d="${d}" fill="none" stroke="#fff" stroke-width="8" stroke-linejoin="round" stroke-dasharray="${this.v.in >= 1 ? '26 15' : `${len * this.v.in} ${len}`}"/>`)
  }
  where = () => ({ x: (this.ends[0] + this.ends[1]) / 2, y: this.h.L.chalk[0] })
  async enter() {
    this.h.g.sfx('motor', { pitch: 1.8, vol: 0.5 })
    await this.h.g.tween(this.v, { in: 1 }, { d: 0.6, ease: 'out', onUpdate: this.place })
    this.cars.forEach(s => void s.squash(0.2)); this.h.g.sfx('toot', { pitch: 1.6, vol: 0.5 })
  }
  wobble() { this.h.g.sfx('toot', { pitch: 1.6, vol: 0.6 }); this.cars.forEach((s, i) => { void s.hop(18 + i * 6); void s.wobble(5) }); this.flash() }
  private flash() { const c = this.chalk; c.alpha = 0.25; void c.to({ alpha: 1 }, { d: 0.25 }).then(() => { c.alpha = 0.25; return c.to({ alpha: 1 }, { d: 0.35 }) }) }
  answer(ok: boolean) { this.fits = ok; this.mood(ok ? 'glad' : 'calm'); if (ok) { this.cars.forEach(s => void s.hop(16, 0.3)); this.h.g.sfx('ding', { pitch: 1.5, vol: 0.6 }); this.flash() } else this.cars.forEach(s => void s.shake(5)) }
  async gag(real: Real) {
    const { g } = this.h, L = this.h.L, [a, b] = this.ends, mid = (a + b) / 2, long = real.d.k > this.v.k
    real.edgeOn()
    await real.crab({ x: mid, y: L.chalk[1] - (long ? 34 * L.S : 4), scale: L.S }, { sec: 0.42 })
    if (long) {
      // Too long: it comes down on both bumpers, and both alarms go off.
      g.sfx('thud'); g.sfx('squish'); g.sfx('alarm')
      this.mood('wow'); real.face({ mood: 'wow' })
      for (const [i, s] of this.cars.entries()) { s.sy = L.car.s * 0.62; void s.to({ sy: L.car.s }, { d: 1.1, ease: 'elastic', delay: 0.25 }); void s.wobble(i ? -12 : 12) }
      for (let i = 0; i < 4; i++) g.after(i * 0.2, () => this.cars.forEach((s, j) => g.burst(j ? b + 55 * L.car.s : Math.max(a - 55 * L.car.s, g.view.x + 20), s.y - 90 * L.car.s, { n: 2, shape: 'note', colors: [P.lorry, P.grip], power: 200, angle: j ? -60 : -120, size: 24, life: 0.6 })))
      void real.root.wobble(5)
    } else {
      // Too short: it slips about in the box like a piece of soap.
      const room = Math.max(20, (b - a) / 2 - real.w * L.S)
      real.face({ mood: 'wow', look: [1, 0] })
      for (const [i, t] of [1, -1, 0.5, 0].entries()) {
        g.sfx('squeak', { pitch: 1.2 - i * 0.12 })
        await real.root.to({ x: mid + t * room, rot: t * 4 }, { d: 0.24, ease: 'inOut' })
        if (Math.abs(t) === 1) { const s = this.cars[t > 0 ? 1 : 0]; void s.shake(14); g.sfx('knock', { pitch: 1.5 }); real.face({ mood: 'wow', look: [-t, 0] }) }
      }
      this.flash()
    }
    await g.wait(0.5)
    this.mood('calm')
  }
  /** A little to the left, a little to the right for as long as Gülbahar directs, and in it goes, squeezed to the millimetre. Three horns, one chord. */
  async park(real: Real, directed: Promise<unknown> | null) {
    const { g } = this.h, L = this.h.L, [a, b] = this.ends, mid = (a + b) / 2, s = (b - a) / (2 * real.w)
    await real.crab({ x: mid, y: L.chalk[1] - 46 * L.S, scale: L.S }, { sec: 0.4 })
    if (directed) {
      let busy = true
      void directed.then(() => { busy = false })
      for (let i = 0; busy; i++) {
        const t = (i % 2 ? -1 : 1) * Math.max(6, 18 - i * 5)
        g.sfx('squeak', { pitch: 1 + i * 0.1, vol: 0.5 }); void this.cars[i % 2 ? 0 : 1].squash(0.1)
        await real.root.to({ x: mid + t, rot: t * 0.12 }, { d: 0.24, ease: 'inOut' })
      }
      await real.root.to({ x: mid, rot: 0 }, { d: 0.12 })
    }
    void real.root.to({ y: L.chalk[1] - 4, sx: s * 0.9, sy: L.S * 1.14 }, { d: 0.13, ease: 'in' })
    await g.wait(0.13)
    void real.root.to({ sx: s, sy: L.S }, { d: 0.5, ease: 'elastic' })
    g.sfx('pop', { pitch: 0.55 }); g.sfx('snap')
    for (const x of [a, b]) g.burst(x, L.chalk[0], { n: 8, shape: ['star', 'dot'], colors: ['#fff', P.grip], power: 260, size: 18 })
    this.mood('glad'); this.cars.forEach((c, i) => { void c.to({ x: c.x + (i ? 10 : -10) }, { d: 0.5, ease: 'elastic' }); void c.hop(20, 0.35) })
    ;[53, 57, 60].forEach(n => g.note('brass', n, { vol: 0.24, dur: 0.6, delay: 0.12 }))
    real.drivers.forEach(d => void d.s.hop(16, 0.3))
  }
  /** One finger from Gülbahar, and the far car stands where it is needed. */
  async lifted() { this.h.g.sfx('creak'); this.mood('wow'); await this.h.g.tween(this.v, { k: this.h.rig.k }, { d: 0.5, ease: 'back', onUpdate: this.place }); this.mood('glad') }
  leave() {
    this.stopWipers(); this.stopHops()
    void this.h.g.tween(this.v, { out: 1 }, { d: 0.6, ease: 'in', onUpdate: this.place }).then(() => { this.off(); this.cars.forEach(s => s.remove()); this.chalk.remove() })
    void this.chalk.to({ alpha: 0 }, { d: 0.3 })
  }
}

export function makeView(h: Garage, t: Trouble): TroubleView {
  return t.id === 'door' ? new Door(h, t) : t.id === 'cats' ? new Cats(h, t) : t.id === 'nap' ? new Nap(h, t) : new Gap(h, t)
}
