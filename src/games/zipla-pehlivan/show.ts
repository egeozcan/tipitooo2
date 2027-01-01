import { C, el, setMarkup, type Game, type Pt } from '../../kit'
import { Barrel } from './barrel'
import { bodyDefs, bucketDefs, type Who } from './body'
import type { Goal, Tray } from './goals'
import { COUNTER, layoutFor, seatAngle, tall, turnTo, type Layout } from './layout'
import { L } from './lines'
import { Hook, Organ, Paddle, Pin } from './machines'
import { evening, K } from './palette'
import { pinDefs } from './props'
import { ride, squeal } from './rides'
import { Rider } from './rider'
import { backdrop, stageFront } from './scenery'
import { Saziye } from './saziye'
import { HEIGHT, nextShape, settle, type Shape } from './shapes'
import { Talk } from './talk'
import { Wheel, type Lump } from './wheel'

/** Everybody waits this long, always: long enough for a drum roll, short enough for a four-year-old. */
const WAIT = 1.6
/** Degrees per second: smooth dough, and the slowest and fastest the wheel will go to keep the wait. */
const CRUISE = 20, SLOWEST = 7, FASTEST = 90
/** Speed of a well filled wheel in the open play. */
const EVEN = 23
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))

/** The whole fair: the turning wheel, who rides on it, and who stands around. Rounds and open play give it its orders. */
export class Show {
  l: Layout
  readonly behind: SVGGElement; readonly seats: SVGGElement; readonly above: SVGGElement
  readonly wheel: Wheel
  readonly barrel: Barrel
  readonly talk: Talk
  readonly saziye: Saziye
  readonly organ: Organ; readonly hook: Hook; readonly pin: Pin; readonly paddle: Paddle
  riders: Rider[] = []
  goals: Goal[] = []
  /** Shapes the child has met so far; dough settles into no others. */
  met: readonly Shape[] = ['bump']
  dir: 1 | -1 = 1
  /** Lumps take people for a ride. Off while the scene changes. */
  live = false
  /** Open play: no goals, no rolling pin. */
  open = false
  /** Fixed speed in degrees per second; 0 = the wheel picks the speed that keeps the wait. */
  steady = 0
  /** Round 3 of the first visit: whoever is rocked stays asleep. */
  lullaby = false
  /** Who cleared his throat at the last handshake. */
  ahem: Who | null = null
  /** Bells gone, tea spilled, lollies licked in this round. */
  messes = 0
  /** What somebody has ridden on last. */
  lastShape: Shape = 'bump'
  /** Lumps in a row that have made no wish come true. */
  misses = 0
  lastLit: { goal: Goal; lump: Lump | null } | null = null
  /** Counts touches on the dough. */
  touches = 0
  /** A lump has passed everybody without doing any good. */
  onWasted: () => void = () => {}
  /** A lump that is held still in front of somebody until the child touches it. */
  waiting: { lump: Lump; rider: Rider } | null = null
  /** What a tap makes of the waiting lump, instead of the next shape in turn. */
  tapHint: { lump: Lump; shape: Shape } | null = null

  private readonly frontArt: SVGGElement
  private readonly sheet: SVGGElement
  private speed = 0
  private key = ''
  private due = 0
  private released: { lump: Lump; kind: 'tap' | 'shape' | 'turn' } | null = null
  private gauge: Shape | null = null
  private crept = 0
  private watching: { at: () => Pt; until: number } | null = null
  private rolled = 0
  private gulped = ''
  private hour = 0
  private rode = new Map<Rider, Lump>()

  constructor(readonly g: Game, readonly visit: number, hour = 0) {
    this.l = layoutFor(g.portrait)
    g.defs(bodyDefs() + bucketDefs() + pinDefs())
    const layer = () => el('g', {}, g.layers.main)
    this.behind = layer()
    this.wheel = new Wheel(g, this.l)
    this.pin = new Pin(g)
    this.seats = layer()
    this.frontArt = el('g', { 'pointer-events': 'none' }, g.layers.main)
    this.saziye = new Saziye(g)
    this.hook = new Hook(g); this.organ = new Organ(g)
    this.above = layer()
    this.paddle = new Paddle(g, {
      open: () => this.mayBake(), bake: () => this.onBake(),
      grabbed: () => { if (this.mayBake()) this.talk.chat(L.saziye.bake) },
      // Too early, it goes back to its nail, and the hand shows what there is to do instead.
      early: () => g.after(0.5, () => { if (this.open && this.live && !this.steady) void g.showHint() }),
    })
    this.barrel = new Barrel(g); this.talk = new Talk(g)
    this.hour = hour
    this.sheet = g.background(backdrop)
    g.onLayout(() => this.place())
    this.paint()
    g.tap(this.saziye.sprite, () => { this.saziye.ticket(); this.talk.chat(L.saziye.never) })
    g.tap(this.hook.sprite, () => this.onHook())
    g.tap(this.organ.sprite, () => this.onOrgan())
    g.surface({ down: p => this.down(p), move: p => this.wheel.drag(p), up: () => this.letGo() })
    g.tick(dt => this.tick(dt))
  }
  /** May the peel take the wheel to the oven, which ends the visit? Only between big rides, and never before the first one is over. */
  mayBake: () => boolean = () => false
  onBake: () => void = () => {}
  onOrgan: () => void = () => this.organ.cough()
  onHook: () => void = () => this.hook.toot(s => this.barrel.read(s))

  // ------------------------------------------------------------------------------------------- stage

  private place(): void {
    const { g } = this
    this.l = this.wheel.l = tall(layoutFor(g.portrait), g.view)
    for (const r of this.riders) r.l = this.l
    setMarkup(this.frontArt, stageFront(g))
    this.saziye.place(); this.organ.place(); this.hook.place(); this.paddle.place()
  }
  /** Let the evening go on, up to 4 = night. */
  sky(hour: number, sec = 1.2): void { const t = { h: this.hour }; void this.g.tween(t, { h: hour }, { d: sec, ease: 'linear', onUpdate: () => { this.hour = t.h; this.paint() } }) }
  private paint(): void { for (const [k, v] of Object.entries(evening(this.hour))) this.sheet.style.setProperty(k, v) }

  /** Where a lump of this shape takes this seat for a ride. */
  seatAngle(seat: number, shape: Shape | null = null): number { return seatAngle(this.l, seat, shape ? HEIGHT[shape] : 0) }
  /** Seats in the order in which a lump gets to them, as degrees of travel: negative before the top. */
  forward(deg: number): number { return turnTo(0, deg) * this.dir }
  /** Travel angle at which a lump has been below everybody. */
  end(shape: Shape | null): number { return Math.max(...this.riders.map(r => this.forward(this.seatAngle(r.seat, shape))), 0) }
  /** Seated riders in the order in which the dough gets to them. */
  get row(): Rider[] { return [...this.riders].sort((a, b) => (a.seat - b.seat) * this.dir) }
  rider(who: Who): Rider | undefined { return this.riders.find(r => r.who === who) }
  goalOf(r: Rider): Goal | null { return this.goals.find(x => x.rider === r) ?? null }
  get allLit(): boolean { return this.goals.every(x => x.lit) }
  get quick(): boolean { return this.steady > 30 }
  /** Lines that come with a ride only now and then. */
  cheeky(): boolean { return this.rode.size < 2 || this.g.rnd.chance(0.4) }

  /** Everybody looks there for a moment. */
  watch(at: () => Pt, sec: number): void { this.watching = { at, until: this.g.clock.now + sec } }
  /** The organ holds its breath. */
  hush(sec: number): void { this.barrel.level = 0; this.g.after(sec, () => { this.barrel.level = 1 }) }

  /** The pin lies behind the last seat; when the wheel turns the other way, it changes sides. */
  pinTo(dir: 1 | -1): void {
    const { g, pin } = this
    if (pin.side.n === dir && pin.away.n === 0) return
    void g.tween(pin.away, { n: 1 }, { d: 0.35, ease: 'in' }).then(() => { pin.side.n = dir; g.sfx('whoosh', { vol: 0.4 }); return g.tween(pin.away, { n: 0 }, { d: 0.5, ease: 'back' }) }).then(() => g.sfx('knock', { pitch: 0.8, vol: 0.5 }))
  }
  addRider(who: Who, seat: number): Rider {
    const r = new Rider(this.g, who, seat, this.l, this.seats)
    this.riders.push(r)
    this.touchRider(r)
    return r
  }
  dropRider(r: Rider): void { this.riders = this.riders.filter(x => x !== r); r.remove() }

  /** Tapped, a squeal slips out; pulled, he says what ought to be pulled instead. */
  private touchRider(r: Rider): void {
    const { g } = this, from = { x: 0, y: 0 }
    let warned = false, dough = false
    g.drag(r.unit, {
      home: false, lift: 1, front: false, quiet: true,
      limit: () => ({ x: r.unit.x, y: r.unit.y }),
      onGrab: p => {
        // His bucket is a big target, but what is below its bottom is dough.
        dough = this.wheel.inside(p)
        if (dough) { this.down(p); return }
        from.x = p.x; from.y = p.y; warned = false
        const tray = this.goalOf(r)
        if (tray?.wish === 'tray' && p.y < r.crown.y + 12) { (tray as Tray).tinkle(); return }
        squeal(this, r, 0.6, 1.15); r.kick(160)
        r.puppet.stretch.y = 0.88; void g.tween(r.puppet.stretch, { y: 1 }, { d: 0.5, ease: 'elastic' })
        if (r.busy) return
        r.asleep = false
        r.puppet.take('cover', 'shy', 0.1); r.keep(1.3)
        // To the front with him, or his neighbour's moustache would hide the finger.
        g.after(0.55, () => { if (!r.busy && r.puppet.poseName === 'cover') { r.unit.toFront(); r.puppet.take('point', 'shy'); r.puppet.look = { x: 0.35, y: 1 } } })
      },
      onMove: p => {
        if (dough) { this.wheel.drag(p); return }
        const dx = p.x - from.x, dy = p.y - from.y, far = Math.hypot(dx, dy)
        r.tug(...([dx, dy].map(v => (v / (far || 1)) * Math.min(26, far * 0.25)) as [number, number]))
        if (far > 34 && !warned) { warned = true; g.sfx('creak', { pitch: 0.8 }); this.talk.chat(L[r.who].pulled); if (!r.busy) { r.puppet.take('shrug', 'sorry'); r.keep(1.1) } }
      },
      onEnd: () => { if (dough) { this.letGo(); return } if (warned) g.sfx('boing', { vol: 0.6 }); r.tug(0, 0); r.kick(warned ? 300 : 0) },
    })
  }

  // ------------------------------------------------------------------------------------------- the finger

  private down(p: Pt): void {
    const { g, wheel } = this, onDough = wheel.owns(p) && !(this.l.portrait && p.y > COUNTER - 12)
    if (!onDough) { g.fx.ring(p.x, p.y, 46, C.snow, 0.35); g.sfx('toy', { pitch: 0.9, vol: 0.5 }); return }
    this.touches++
    this.onTouch()
    this.waiting = null
    if (wheel.hold) wheel.release()
    const lump = wheel.grab(p)
    this.crept = lump.d
    g.sfx('squish', { pitch: 1.1 + lump.d / 300, vol: 0.6 })
    g.fx.ring(p.x, p.y, 60, K.cream, 0.35)
  }
  /** The child has taken the dough. */
  onTouch: () => void = () => {}
  /** The finger is gone, or has rested so long that it counts as gone. */
  letGo(): void {
    const { g, wheel } = this, r = wheel.release()
    if (!r) return
    const { lump, kind } = r
    if (kind === 'turn') { this.released = { lump, kind }; g.sfx('swish', { vol: 0.5 }); return }
    const before = lump.shape
    let shape: Shape
    if (kind === 'tap') shape = this.tapHint?.lump === lump ? this.tapHint.shape : nextShape(before, this.met)
    else shape = settle(before || Math.abs(lump.d) > 6 ? (before ? HEIGHT[before] : 0) + r.pull * this.l.pull : r.pull, this.met)
    wheel.shape(lump, shape)
    const at = wheel.knob(lump)
    if (kind === 'tap') { wheel.poke(lump, 1.4); g.sfx('pop', { pitch: 0.75 + HEIGHT[shape] / 260 }); g.burst(at.x, at.y, { n: 7, shape: 'dot', colors: ['#FFF7E6', K.dough], power: 190, size: 15, life: 0.5, angle: -90, spread: 160 }) }
    else g.sfx('drop', { pitch: 1.25 - HEIGHT[shape] / 400 })
    g.note('marimba', { dip: 50, hill: 57, bump: 62, spike: 69 }[shape], { vol: 0.35 })
    if (shape === 'hill' && before !== 'hill' && g.rnd.chance(0.4)) this.talk.chat(L.saziye.hill, 20)
    this.released = { lump, kind }
  }

  // ------------------------------------------------------------------------------------------- the wheel turns

  /** Degrees until this lump is below this rider. */
  private ahead(lump: Lump, r: Rider): number { return (((this.seatAngle(r.seat, lump.shape) - this.wheel.angle(lump)) * this.dir) % 360 + 360) % 360 }
  /** Who gets which lump next. */
  upcoming(): { lump: Lump; rider: Rider; deg: number } | null {
    let best: { lump: Lump; rider: Rider; deg: number } | null = null
    for (const lump of this.wheel.lumps) {
      if (!lump.shape || lump === this.wheel.hold?.lump) continue
      for (const rider of this.riders) {
        if (lump.served.has(rider.seat) || (rider.airborne && rider.backIn > 1.2)) continue
        const deg = this.ahead(lump, rider)
        if (!best || deg < best.deg) best = { lump, rider, deg }
      }
    }
    return best
  }
  /** Seconds until the next ride. */
  get eta(): number {
    const n = this.live ? this.upcoming() : null, even = this.even
    return !n || this.waiting ? Infinity : even ? n.deg / even : Math.max(0, this.due - this.g.clock.now)
  }
  /** With many lumps on it the free wheel runs evenly: a new speed for every rider would make it stutter. */
  private get even(): number { return this.steady || (this.open && this.wheel.lumps.filter(l => l.shape).length >= 3 ? EVEN : 0) }
  /** The lump that is about to get to this rider. */
  coming(r: Rider): { shape: Shape; near: number } | null {
    if (!this.live || this.wheel.hold) return null
    const n = this.upcoming()
    if (!n || n.rider !== r) return null
    return { shape: n.lump.shape!, near: this.waiting ? 0.35 : clamp(1 - this.eta / 1.35, 0, 1) }
  }
  private turn(dt: number): void {
    const { wheel, g } = this, now = g.clock.now
    if (wheel.hold) { if (now - wheel.hold.stillSince > 2) this.letGo(); return }
    if (wheel.swinging) return
    const n = this.live ? this.upcoming() : null, key = n ? `${n.lump.i}>${n.rider.seat}` : ''
    if (this.released) {
      const { lump, kind } = this.released
      this.released = null
      if (this.live && lump.shape) {
        const r = this.riders.find(r => !r.busy && !r.airborne && Math.abs(turnTo(wheel.angle(lump), this.seatAngle(r.seat, lump.shape))) <= 8)
        if (r) { this.fire(lump, r); return }
      }
      // A lump that is already on its way keeps its time, or a child who taps and taps would never see a ride.
      if (kind === 'shape' && n?.lump === lump) this.key = ''
      else if (kind !== 'tap') this.due = Math.max(this.due, now + 0.5)
    }
    if (key !== this.key) { this.key = key; this.due = now + WAIT }
    if (this.waiting) { this.speed = Math.max(0, this.speed - dt * 120); wheel.rot += this.speed * dt * this.dir; this.due = now + WAIT; return }
    const pressing = this.wheel.lumps.some(l => l.ridden && l.rest > 0), cruise = pressing && !this.open ? 34 : CRUISE
    // Somebody who is still busy in his bucket is waited for; only who is up in the air misses a lump.
    const busy = !this.even && n && n.rider.busy && !n.rider.airborne
    if (busy) this.due = Math.max(this.due, now + 0.3)
    const want = this.even || (n ? clamp((n.deg - (busy ? 2 : 0)) / Math.max(0.05, this.due - now), busy ? 0 : SLOWEST, FASTEST) : cruise)
    this.speed += clamp(want - this.speed, -500 * dt, 500 * dt)
    const step = this.speed * dt
    if (this.live) for (const lump of wheel.lumps) for (const r of this.riders) {
      if (!lump.shape || lump.served.has(r.seat) || this.ahead(lump, r) > step) continue
      if (r.airborne || r.busy) lump.served.add(r.seat)
      else this.fire(lump, r)
    }
    wheel.rot += step * this.dir
  }
  private fire(lump: Lump, r: Rider): void {
    lump.served.add(r.seat); lump.ridden = true
    this.lastShape = lump.shape!
    this.rode.set(r, lump); this.key = ''
    if (this.steady) this.barrel.read(lump.shape!)
    void ride(this, r, lump.shape!)
  }
  /** Lumps that are through: the pin rolls ridden ones flat, the others come round again. */
  private through(): void {
    const { wheel } = this, pin = this.l.pinAngle
    for (const lump of wheel.lumps) {
      const at = this.forward(wheel.angle(lump)), last = this.end(lump.shape)
      if (lump === wheel.hold?.lump || !lump.shape) continue
      if (lump.served.size && at > last + 3 && at < 120) {
        // The ride it has given is still going on, and may yet ring a bell.
        if (!this.passed.has(lump)) { const { luck } = lump; this.passed.add(lump); this.g.after(1, () => { if (!luck.lucky) this.onWasted() }) }
      } else if (at < last) this.passed.delete(lump)
      if (!this.open && lump.ridden && at > last + 4 && at < 150) {
        const rest = clamp((pin - at) / Math.max(6, pin - last - 4), 0, 1)
        if (rest < lump.rest) { lump.rest = rest; if (this.g.clock.now - this.rolled > 0.09) { this.rolled = this.g.clock.now; this.g.noise({ from: 260, to: 420, dur: 0.07, vol: 0.13 }); this.g.sfx('knock', { pitch: 0.7, vol: 0.18 }) } }
        if (rest === 0) wheel.shape(lump, null)
      } else if (Math.abs(at) > 120 && lump.served.size) { lump.served.clear(); lump.ridden = false }
    }
  }
  private passed = new Set<Lump>()

  // ------------------------------------------------------------------------------------------- every frame

  private tick(dt: number): void {
    const { g, wheel } = this
    this.turn(dt)
    wheel.tick(dt)
    this.barrel.turn(wheel.rot)
    this.through()
    this.pin.tick(dt, wheel); this.organ.tick(dt)
    this.feel()
    this.drum()
    for (const r of this.riders) {
      this.carry(r, dt)
      if (!r.busy) r.think({ gauge: this.gauge, coming: this.coming(r), wish: this.wishOf(r), proud: !!this.goalOf(r)?.lit, gaze: this.gaze(r) }, dt)
    }
    for (const x of this.goals) x.tick(dt)
    if (this.watching && g.clock.now > this.watching.until) this.watching = null
  }
  /** The dough lifts and tilts his bucket. Without `dt`: puts it where it belongs at once, after a change of seats. */
  carry(r: Rider, dt = 0): void {
    const { wheel } = this, x = this.l.seatX[r.seat]
    r.tick(dt, wheel.risen(x), clamp((wheel.risen(x - 13) - wheel.risen(x + 13)) / 45, -1, 1))
  }
  private wishOf(r: Rider) { const x = this.goalOf(r); return x && !x.lit ? x.wish : null }
  private gaze(r: Rider): Pt {
    if (this.watching) return this.watching.at()
    const { wheel } = this
    if (wheel.hold) return wheel.knob(wheel.hold.lump)
    const n = this.live ? this.upcoming() : null
    if (n && (this.waiting || this.eta < 1.5)) return wheel.knob(n.lump)
    // Nothing going on: they look where the next lump will come from, and now and then at you.
    const h = r.head, t = this.g.clock.now * 0.31 + r.seat * 0.4
    return t % 1 < 0.6 ? { x: h.x - 200 * this.dir, y: h.y + 90 } : { x: h.x, y: h.y }
  }
  /** Dough in the hand: it creaks and sighs, and faces change as it crosses into another shape. */
  private feel(): void {
    const { g, wheel } = this, h = wheel.hold
    const now = h && (Math.abs(h.pull) >= 15 || h.lump.shape) ? settle(Math.abs(h.pull) >= 15 && !h.lump.shape ? Math.sign(h.pull) * Math.max(1, Math.abs(h.lump.d)) : h.lump.d, this.met) : null
    if (now !== this.gauge) {
      if (now && h?.moved) { g.sfx('click'); g.note('wood', { dip: 55, hill: 62, bump: 67, spike: 74 }[now], { vol: 0.5 }) }
      this.gauge = now
    }
    if (h && Math.abs(h.lump.d - this.crept) > 15) {
      const out = h.lump.d > this.crept
      this.crept = h.lump.d
      if (out) g.sfx('gicir', { pitch: 1 + h.lump.d / 170, vol: 0.7 }); else g.noise({ from: 900, to: 500, dur: 0.12, vol: 0.12 })
    }
  }
  /** The drum roll of the last second, and somebody's gulp. */
  private drum(): void {
    const { g, wheel } = this
    if (!this.live || wheel.hold || this.quick) return
    const n = this.upcoming(), left = this.eta
    if (!n || left > 1 || n.rider.airborne) return
    const now = g.clock.now
    if (now - this.beat > 0.065) { this.beat = now; g.note('snare', 60, { vol: 0.05 + (1 - left) * 0.2 }) }
    if (left < 0.62 && this.gulped !== this.key && !n.rider.asleep && n.rider.depth < 4) { this.gulped = this.key; if (n.lump.shape === 'bump' || n.lump.shape === 'spike') g.sfx('gluk', { pitch: n.rider.who === 'minik' ? 0.7 : 1 }) }
  }
  private beat = 0

  // ------------------------------------------------------------------------------------------- what comes of it

  lit(goal: Goal): void {
    const lump = this.rode.get(goal.rider) ?? null
    if (lump) lump.luck.lucky = true
    this.misses = 0; this.lastLit = { goal, lump }
    this.g.hit()
  }
  mess(): void { this.messes++; this.saziye.mess() }
  /** Called when sugar has hopped into a glass: in the first visit somebody is hiding below the tray. */
  sweetened: (r: Rider, tray: Tray) => Promise<void> = async () => {}

  /** The round is over. Dough that was still on its way sinks back, pof, before it can lift anybody for nothing. */
  sink(): void {
    const { g, wheel } = this
    let n = 0
    for (const lump of wheel.lumps) {
      const { shape } = lump, deg = this.forward(wheel.angle(lump))
      // What everybody has ridden on already belongs to the rolling pin.
      if (!shape || lump === wheel.hold?.lump || (lump.ridden && deg > this.end(shape))) continue
      const at = wheel.knob(lump)
      wheel.shape(lump, null)
      if (Math.abs(deg) > 62) continue
      g.after(n++ * 0.08, () => { g.sfx('pop', { pitch: 0.55, vol: 0.7 }); g.noise({ from: 900, to: 300, dur: 0.16, vol: 0.12 }); g.burst(at.x, at.y, { n: 8, shape: 'dot', colors: ['#FFF7E6', K.dough], power: 170, size: 17, life: 0.5, angle: -90, spread: 170 }) })
    }
  }
  /** Fresh dough: the wheel whirls round once below the pin. */
  async smooth(sec = 0.9): Promise<void> {
    const { g, wheel } = this
    if (wheel.hold) wheel.release()
    this.live = false; this.key = ''
    for (let i = 0; i < 6; i++) g.sfx('knock', { pitch: 0.6 + i * 0.05, vol: 0.2 })
    g.noise({ from: 200, to: 900, dur: sec, vol: 0.18, attack: 0.1 })
    this.steady = 330
    await g.wait(sec * 0.35)
    for (const l of wheel.lumps) { wheel.shape(l, null); l.v = 0 }
    await g.wait(sec * 0.65)
    this.steady = 0; this.speed = CRUISE
  }
}
