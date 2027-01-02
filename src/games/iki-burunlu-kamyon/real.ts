import { type Game, type Pt, type Sprite } from '../../kit'
import type { Place } from './layout'
import { type RustemLook } from './people'
import { ID, P } from './palette'
import { covers, FIRST, horn, loadSound } from './rig'
import { type Double, doubleArt, doubleBody, FLAG, LEN, type Part, placed, skyClip, skyOf, vehicle } from './vehicles'
import { garland } from './props'

let decks = 0
interface Bit { part: Part; x: number; flip: 1 | -1; s: Sprite }
/** A finished double vehicle: no mirror any more, so every wheel, ladder and Rüstem moves for himself. */
export class Real {
  readonly root: Sprite
  readonly bits: Bit[]
  private flag: Sprite | null = null
  private wreath: Sprite | null = null
  /** What the parts sit in: the root itself, or the lower deck of a vehicle that the ceiling mirror has doubled as well. */
  private deck: Sprite
  /** Turns about the middle of both decks. */
  private hub: Sprite | null = null
  private upper: Sprite | null = null
  gone = false
  /** Where its two decks meet, if it has two. */
  private sky: number

  /** Stands with its middle on x, y. */
  constructor(private g: Game, readonly d: Double, o: { x: number; y: number; scale: number; parent?: Sprite }) {
    this.sky = skyOf(d.id)
    this.root = this.deck = g.add('', { x: o.x, y: o.y, scale: o.scale, parent: o.parent })
    g.add(`<rect x="${4 - this.w}" y="-8" width="${2 * this.w - 8}" height="17" rx="8" fill="#2b2657" opacity=".16"/>`, { parent: this.root, inert: true })
    if (d.sky) {
      const id = `${ID}-deck${++decks}`
      this.hub = g.add('', { parent: this.root, y: this.sky })
      this.upper = g.add('', { parent: this.hub, inert: true, sy: -1 })
      this.deck = g.add(skyClip(id, this.sky), { parent: this.hub, y: -this.sky })
      this.deck.el.setAttribute('clip-path', `url(#${id})`)
      this.topDeck()
    }
    const body = () => g.add(doubleBody(d), { parent: this.deck, inert: true })
    const all = placed(d).map(b => ({ ...b, s: null as unknown as Sprite }))
    const add = (...kinds: Part['kind'][]) => all.filter(b => kinds.includes(b.part.kind)).forEach(b => {
      b.s = g.add(b.part.art(b.part.kind === 'driver' ? {} : undefined), { parent: this.deck, inert: true, x: b.x, y: b.part.y, sx: b.flip, sy: 1 })
    })
    add('ladder', 'load', 'pipe'); body(); add('driver'); add('wheel')
    this.bits = all.sort((a, b) => a.x - b.x)
    if (d.flag) this.wave()
  }
  /** The mirrored upper half, upside down. */
  private topDeck(looks?: RustemLook[]): void {
    const id = `${ID}-deck${++decks}`
    this.upper?.draw(`${skyClip(id, this.sky)}<g transform="translate(0 ${-this.sky})"><g clip-path="url(#${id})">${doubleArt({ ...this.d, sky: false }, looks)}</g></g>`)
  }
  /** Turns of the screen so far. A drive that is under way goes on along the turned path. */
  private turns: ((p: Place) => Place)[] = []
  turn(map: (p: Place) => Place): void {
    this.turns.push(map)
    const c = this.root, p = map({ x: c.x, y: c.y, scale: c.scale })
    c.stop().at(p.x, p.y); c.scale = p.scale
  }
  /** A path from here to there, as a function of 0…1. */
  private path(to: Place): (t: number) => Place {
    const c = this.root, x0 = c.x, y0 = c.y, s0 = c.scale, n = this.turns.length
    return t => this.turns.slice(n).reduce((p, map) => map(p), { x: x0 + (to.x - x0) * t, y: y0 + (to.y - y0) * t, scale: s0 + (to.scale - s0) * t })
  }
  private of = (k: Part['kind']) => this.bits.filter(b => b.part.kind === k)
  get drivers(): Bit[] { return this.of('driver') }
  get ladders(): Bit[] { return this.of('ladder') }
  get wheels(): Bit[] { return this.of('wheel') }
  /** Half its length in its own units. */
  get w(): number { return this.d.k * LEN }
  get roof(): number { return vehicle(this.d.id).id === 'tractor' ? -126 : -170 }

  /** A red flag for having been right at the first bell. */
  wave(): void {
    if (this.flag) return
    this.flag = this.g.add(FLAG, { parent: this.root, inert: true, x: this.d.id === 'tractor' ? 0 : -6, y: this.roof + (this.d.id === 'lorry' ? 34 : 4), scale: 0 }).idle('sway', 1.4, 1.1).toBack()
    void this.flag.to({ scale: 1 }, { d: 0.5, ease: 'elastic' })
  }
  adorn(on = true): void {
    if (!on) { this.wreath?.remove(); this.wreath = null; return }
    if (this.wreath) return
    const w = Math.max(150, this.w * 1.5)
    this.wreath = this.g.add(garland(w), { parent: this.deck, inert: true, y: -96, scale: 0 })
    void this.wreath.to({ scale: 1 }, { d: 0.6, ease: 'elastic' })
  }
  /** Changes the face of one Rüstem (from the left), or of all. */
  face(look: RustemLook | RustemLook[]): void {
    const looks = this.drivers.map((_, i) => (Array.isArray(look) ? look[i] ?? look[0] : look))
    this.drivers.forEach((b, i) => b.s.draw(b.part.art(looks[i])))
    this.topDeck(looks)
  }
  honk(o: { dur?: number; up?: number } = {}): void {
    horn(this.g, this.d.id, Math.max(1, this.drivers.length), o)
    this.drivers.forEach(b => void b.s.squash(0.2))
  }
  /** A finger on it, wherever it is on its way: that part honks, spins or jumps, and its twin half a beat later. False if the finger is beside it. */
  touch(p: Pt): boolean {
    if (this.gone) return false
    const c = this.root, x = (p.x - c.x) / c.sx, far = (p.y - c.y) / c.sy, y = this.d.sky && far < this.sky ? 2 * this.sky - far : far
    if (Math.abs(x) > this.w + 12 || y > 20) return false
    const b = [...this.bits].sort((a, b) => FIRST.indexOf(a.part.kind) - FIRST.indexOf(b.part.kind)).find(b => covers(b.part, x - b.x, y - b.part.y))
    if (!b) {
      if (y < -175) return false
      void c.squash(0.1); this.g.sfx('knock', { pitch: 0.8 })
      return true
    }
    this.answer(b)
    const twin = this.bits.find(o => o.part === b.part && o !== b)
    if (twin) this.g.after(0.16, () => { if (!this.gone) this.answer(twin, 4) })
    return true
  }
  private answer({ part, s, flip }: Bit, up = 0): void {
    const { g } = this
    switch (part.kind) {
      case 'driver': void s.squash(0.24); void s.hop(16, 0.3); horn(g, this.d.id, 1, { up, dur: 0.24 }); break
      case 'wheel': s.rot = 0; void s.to({ rot: -540 * flip }, { d: 0.9 }).then(() => { s.rot = 0 }); g.sfx('zip', { pitch: 0.7 + up * 0.03, vol: 0.6 }); break
      case 'ladder': void s.wobble(14); [0, 1, 2, 3].forEach(i => g.note('marimba', 72 + up + i * 4, { vol: 0.25, delay: i * 0.05 })); break
      case 'pipe': void s.squash(0.3); g.sfx('pop', { pitch: 0.5 + up * 0.03 }); break
      case 'load': void s.hop(30, 0.35); if (!up) loadSound(g, this.d.load); break
    }
  }
  /** Its own little number: melons juggle or the bass plays, sirens flash and ladders grow, the chimney blows rings. */
  trick(): void {
    const { g } = this
    if (this.d.id === 'lorry') { this.of('load').forEach((b, i) => { void b.s.hop(46 + i * 12, 0.4); void b.s.wobble(i ? 10 : -10) }); loadSound(g, this.d.load) }
    if (this.d.id === 'fire') { [0, 0.18, 0.36].forEach((t, i) => { g.tone({ wave: 'triangle', from: i % 2 ? 620 : 830, to: i % 2 ? 830 : 620, dur: 0.18, vol: 0.12, delay: t }); g.tone({ wave: 'triangle', from: i % 2 ? 780 : 1046, to: i % 2 ? 1046 : 780, dur: 0.18, vol: 0.09, delay: t }) }); this.grow(1.35); g.after(0.5, () => this.grow(1)) }
    if (this.d.id === 'tractor') {
      for (const b of this.of('pipe')) { const s = this.root.scale, c = this.root; void b.s.squash(0.3); for (let i = 0; i < 3; i++) g.after(i * 0.13, () => { if (!c.removed) g.burst(c.x + b.x * s, c.y + (b.part.y - 78) * s, { n: 1, shape: 'bubble', colors: ['#fff'], gravity: -380, power: 20, size: 70 * s + 10, life: 1.2 }) }) }
      g.sfx('pop', { pitch: 0.5 })
    }
    this.wheels.forEach(b => void b.s.hop(10, 0.25))
  }
  grow(k: number, d = 0.3): void { this.ladders.forEach(b => void b.s.to({ sy: k }, { d, ease: 'back' })) }
  /** Ladders that have run into something: bent over, a moment of silence, and back with a twang. */
  async bend(by = 62): Promise<void> {
    await Promise.all(this.ladders.map(async b => {
      const o = { by: 0 }, draw = () => b.s.draw(b.part.bend!(o.by)), side = (b.x < 0 ? -1 : 1) * b.flip
      await this.g.tween(o, { by: by * side }, { d: 0.09, onUpdate: draw })
      await this.g.wait(0.3)
      this.g.sfx('boing', { pitch: 0.9 })
      await this.g.tween(o, { by: 0 }, { d: 0.9, ease: 'elastic', onUpdate: draw })
    }))
  }
  /** Wheels turned side-on, so that it can walk like a crab. */
  edgeOn(on = true): void {
    this.wheels.forEach((b, i) => void b.s.to({ sx: on ? 0.35 : 1 }, { d: 0.16, delay: i * 0.02, ease: 'back' }))
    this.g.sfx('fren', { pitch: 1.3, vol: 0.5 })
  }
  /** Sideways hops to a place. Short ones scurry, long ones lumber, and the last wheel always comes late. */
  async crab(to: Place, o: { sec?: number; alive?: () => boolean } = {}): Promise<boolean> {
    const short = this.d.k < 0.5, step = short ? 0.11 : 0.26, sec = o.sec ?? (short ? 1.1 : 1.3), n = Math.max(1, Math.round(sec / step)), c = this.root, path = this.path(to)
    for (let i = 1; i <= n; i++) {
      const p = path(i / n), last = this.wheels.at(-1)
      void c.to({ scale: p.scale, rot: (i % 2 ? 1 : -1) * (short ? 4 : 2.6) * (i === n ? 0 : 1) }, { d: step, ease: 'linear' })
      if (last) this.g.after(step * 0.5, () => { if (!last.s.removed) void last.s.hop(short ? 14 : 20, step) })
      await c.leap(p.x, p.y, { d: step, height: (short ? 20 : 42) * p.scale })
      this.g.note('wood', 62 + (i % 2) * 5 + (short ? 7 : 0), { vol: 0.5 })
      if (o.alive && !o.alive()) return false
    }
    return true
  }
  /** Head over wheels to a place: what stands on two decks of wheels cannot fall over. */
  async tumble(to: Place, n: number, alive: () => boolean = () => true): Promise<boolean> {
    const c = this.root, hub = this.hub!, r0 = hub.rot, path = this.path(to)
    for (let i = 1; i <= n; i++) {
      const p = path(i / n)
      void hub.to({ rot: r0 + 180 * i }, { d: 0.4, ease: 'inOut' }); void c.to({ scale: p.scale }, { d: 0.4 })
      this.g.sfx('boing', { pitch: 0.8 + i * 0.12, vol: 0.5 })
      await c.leap(p.x, p.y, { d: 0.4, height: 130 * c.scale })
      this.g.sfx('thud', { pitch: 1.3, vol: 0.5 })
      if (!alive()) return false
    }
    return true
  }
  dust(): void { const c = this.root; for (const s of [-1, 1]) this.g.burst(c.x + s * this.w * c.scale * 0.8, c.y, { n: 5, shape: 'dot', colors: ['#fff', '#EFE6D6', P.wallDark], power: 190, gravity: -60, angle: s > 0 ? -20 : -160, spread: 50, size: 24, life: 0.6 }) }
  remove(): void { this.gone = true; this.root.remove() }
}
