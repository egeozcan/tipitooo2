import type { Move, Pt } from '../../kit'
import { costumeOf, exits, linkKey, LINKS, ROOMS, wayTo, type Costume, type Deal, type Place, type RoomId } from './deck'
import { ARROW, dirOf, floorOf, inside, type Dir } from './layout'
import { L } from './lines'
import { foamHand } from './paper'
import { print, sing, type Theme } from './prints'
import { type Lent } from './roll'
import { type Hands, type World } from './world'

/** How the paper reached the loo. */
export interface Arrival { left: number; costume: Costume; prints: Theme[]; prop: Lent | null }

/** From how far a push takes hold, how long it has to be, and how far off an exit it may point. */
const GRIP = 80, PUSH = 45, NUDGE = 20, SPREAD = Math.cos((61 * Math.PI) / 180)
/** A tap in the last moment of a move still counts. */
const EARLY = 0.28
const TIME: Record<Dir, number> = { left: 0.7, right: 0.7, up: 0.9, down: 0.8 }

type Motion = { t: number; d: number; place: (t: number) => Pt; after?: (t: number) => void }
interface Finger { now: Pt; ref: Pt; since: number; last: number; moved: number; gripped: boolean; pushed: boolean }
const minus = (a: Pt, b: Pt): Pt => ({ x: a.x - b.x, y: a.y - b.y })
const size = (a: Pt) => Math.hypot(a.x, a.y)

/**
 * One round: a roll that is shoved from room to room until the loo has its paper.
 * The only truth is `deal` and `route`; paper, costume, turbans and positions all follow from them.
 */
export class Voyage implements Hands {
  private deal!: Deal
  private route: RoomId[] = []
  private round = 0
  /** still: waits for a shove. moving: anything that takes time. away: the round is over. */
  private state: 'still' | 'moving' | 'away' = 'away'
  private motion: Motion | null = null
  private finger: Finger | null = null
  private early: Pt | null = null
  private readonly lean = { x: 0, y: 0 }
  private readonly rock = { v: 0 }
  private arrived: (a: Arrival) => void = () => {}
  /** How often somebody has knocked at the occupied cabin. */
  private gag = 0
  private tooted = false
  private draped = new Set<RoomId>()
  private worn: Costume | null = null
  private explained = false
  // Asking for help
  private still = 0
  private patience = 8
  private touches = 0
  private changes = 0
  // The feast
  private served = new Set<Place>()
  private entered = new Set<RoomId>()
  private streak = 0
  unbroken = true

  constructor(private w: World) {
    w.trail.aside = r => this.aside(r)
    w.g.tick(dt => { this.pose(); this.wait(dt) })
  }

  // ---------------------------------------------------------------- the round

  /** Deals the round and drops the roll in. The child can shove at once; resolves when the paper has arrived. */
  sail(round: number, deal: Deal): Promise<Arrival> {
    const { w, w: { ship, roll, g } } = this
    this.round = round; this.deal = deal; this.route = [deal.start]
    this.gag = 0; this.tooted = false; this.draped.clear(); this.served.clear(); this.entered = new Set([deal.start]); this.streak = 0; this.unbroken = true
    this.still = 0; this.patience = 8; this.touches = 0; this.changes = 0
    w.trail.clear(); w.greeted = false
    if (!deal.feast) ship.setDeal(deal)
    // The arm is not called here: it comes out again once the captain is back behind his shut door.
    ship.urgent = false
    roll.lend(null); roll.jumpTo(deal.size); roll.body.moveTo(ship.layer.play); roll.body.visible = true; roll.body.scale = 1; roll.body.rot = 0
    this.finger = null; this.early = null; this.lean.x = this.lean.y = this.rock.v = 0
    this.showCostume(false)
    w.hands = this; w.move = () => this.suggest(); w.help = () => this.help()
    this.state = 'still'
    // It falls out of the ceiling; a shove may catch it on the way.
    this.run(0.42, t => { const r = this.rest(this.at); return { x: r.x, y: r.y - (1 - t * t) * (ship.l.room.h - roll.r * 1.7) } }, true, () => {
      g.sfx('drop', { pitch: 0.8 }); g.sfx('thud', { vol: 0.5, pitch: 1.3 }); void roll.body.squash(0.3)
      const c = roll.body.center(); g.burst(c.x, c.y + roll.r, { n: 8, shape: 'dot', colors: ['#fff', '#DCE6EF'], power: 190, gravity: 60, angle: -90, spread: 170, size: 13, life: 0.5 })
      if (deal.feast) this.serve(deal.start)
    })
    return new Promise(done => { this.arrived = done })
  }
  private get at(): RoomId { return this.route[this.route.length - 1] }
  private get left(): number { return this.deal.feast ? this.deal.size : Math.max(0, this.deal.size - (this.route.length - 1)) }
  /** Rooms whose print is on the paper: those it was still pulled out of. */
  prints(): Theme[] { return (this.deal.feast ? this.route : this.route.slice(0, this.deal.size)).map(r => this.w.themes[r]) }
  private open(): Place[] { return exits(this.deal, this.at) }
  /** Rooms next door behind a shut door or hatch. */
  private shut(): RoomId[] { return LINKS.filter(l => l.includes(this.at) && this.deal.shut.includes(linkKey(...l))).map(([a, b]) => (a === this.at ? b : a)) }
  private back(): RoomId | null { return !this.deal.feast && this.route.length > 1 ? this.route[this.route.length - 2] : null }

  // ---------------------------------------------------------------- where the roll is

  private rest(r: RoomId): Pt { const { ship, roll } = this.w; return { x: ship.l.at[r].x + this.aside(r), y: floorOf(ship.l, r) - roll.r } }
  /** At the feast it stops in front of the toilet door, so that whoever bursts out of it has the other half of the room. */
  private aside(r: RoomId): number { return !this.deal?.feast || r === 'A1' ? 0 : r === 'B3' ? 28 : 38 }
  private pose(): void {
    if (this.state === 'away') return
    const { roll } = this.w, m = this.motion, p = m ? m.place(m.t) : this.rest(this.at)
    roll.place({ x: p.x + this.lean.x, y: p.y + this.lean.y * 0.6 })
    roll.body.rot = this.rock.v * 10 + this.lean.x * 0.35
    roll.look(this.lean.x / 14, this.lean.y / 14)
  }
  /** Everything that moves the roll goes through here, computed from the layout in every frame: turning the screen cannot lose it. */
  private run(d: number, place: Motion['place'], live: boolean, then: () => void): void {
    const m: Motion = { t: 0, d, place }
    this.motion = m
    if (!live) this.state = 'moving'
    void this.w.g.tween(m, { t: 1 }, { d, ease: 'linear', onUpdate: () => { if (this.motion === m) m.after?.(m.t) } }).then(() => {
      if (this.motion !== m) return
      this.motion = null
      then()
    })
  }

  // ---------------------------------------------------------------- the finger

  down(p: Pt): void {
    const { g, ship, roll } = this.w, q = ship.local(p), near = size(minus(q, roll.body)) < Math.max(GRIP, roll.r + 22)
    this.finger = { now: q, ref: q, since: g.clock.now, last: g.clock.now, moved: 0, gripped: near, pushed: false }
    if (this.state !== 'moving') this.touches++
    if (near && this.state === 'moving') { void roll.body.wobble(16); roll.feel('joy', 0.5); g.sfx('kikir', { pitch: g.rnd.float(0.95, 1.2) }); return }
    if (near) { void roll.body.squash(0.12); g.sfx('squeak', { vol: 0.35, pitch: 0.8 }) } else { g.fx.ring(p.x, p.y, 46, '#fff', 0.35); g.sfx('toy', { vol: 0.4 }) }
  }
  move(p: Pt): void {
    const f = this.finger, { ship, roll } = this.w
    if (!f) return
    const q = ship.local(p)
    f.moved += size(minus(q, f.now)); f.now = q; f.last = this.w.g.clock.now
    if (this.state !== 'still') return
    if (!f.gripped) {
      // Sliding into the roll pushes it, too.
      if (f.moved < 12 || size(minus(q, roll.body)) > roll.r + 30) return
      f.gripped = true; f.ref = q
    }
    const v = minus(q, f.ref), far = size(v)
    if (far >= PUSH) { f.pushed = true; f.ref = q; this.shove(v); return }
    void this.w.g.tween(this.lean, { x: v.x * 0.55, y: v.y * 0.55 }, { d: 0.05 })
  }
  up(p: Pt): void {
    const f = this.finger, { g, ship } = this.w
    this.finger = null
    if (!f) return
    const v = minus(ship.local(p), f.ref)
    if (this.state === 'still' && f.gripped && !f.pushed && size(v) > NUDGE) { this.shove(v); return }
    void g.tween(this.lean, { x: 0, y: 0 }, { d: 0.45, ease: 'elastic' })
    if (f.pushed || f.moved >= NUDGE || g.clock.now - f.since > 1) return
    if (this.state === 'still') this.tap(p)
    else if (this.motion && (1 - this.motion.t) * this.motion.d < EARLY) this.early = p
  }

  private tap(p: Pt): void {
    const { g, ship, roll, say } = this.w, q = ship.local(p), open = this.open()
    if (size(minus(q, roll.body)) < Math.max(roll.r + 10, 48)) {
      const on = open.filter(e => e !== this.back())
      if (on.length === 1) { this.go(on[0]); return }
      g.sfx('boing', { vol: 0.6 }); void roll.body.hop(26, 0.36); roll.feel('joy'); ship.wiggle(this.at, open)
      return
    }
    const thing = ship.whatAt(q)
    // What lies beyond an exit counts as the exit: for the pipe all of it, seen from B3; from next door its mouth stands for the room.
    const beyond: Place | null = thing.kind === 'loo' ? 'loo' : thing.kind === 'room' ? thing.room : thing.kind !== 'pipe' ? null : this.at === 'B3' ? 'loo' : thing.mouth ? 'B3' : null
    const exit = open.find(e => inside(q, ship.exit(this.at, e))) ?? open.find(e => e === beyond)
    if (exit) { this.go(exit); return }
    const shut = this.shut().find(r => inside(q, ship.exit(this.at, r)))
    if (shut) { this.rap(shut); return }
    switch (thing.kind) {
      case 'room': ship.perform(thing.room); break
      // Whoever is curious about the pipe is on to something: that must not call for help, which leads away from it.
      case 'pipe': this.touches = Math.max(0, this.touches - 1); ship.knockPipe(q); break
      case 'light': ship.tickleLight(); if (!this.w.greeted) { this.w.greeted = true; say.answer(L.fener.again) } break
      case 'loo':
        // He has had his at the feast: thumb up once more, and a sigh of relief.
        if (this.served.has('loo')) { ship.thumbUp(0); ship.shakeLoo(12); g.sfx('oh'); g.sfx('pop'); break }
        ship.pointAt(roll.body); ship.shakeLoo(5); say.answer(L.kaptan.loo); break
      case 'wheelhouse': ship.hopFrames(() => true); g.sfx('toy'); if (this.w.shown.length < 4) say.answer(L.tipi.four); break
      case 'funnel': void ship.funnel.squash(0.14); g.sfx('bosduduk', { pitch: 0.7 }); break
      case 'sea': g.sfx('splash', { vol: 0.5 }); g.burst(p.x, p.y, { n: 9, shape: 'drop', colors: ['#fff', '#8FC4E6'], power: 300, angle: -90, spread: 70, size: 18 }); break
      case 'sky': g.burst(p.x, p.y, { n: 5, shape: 'paper', colors: ['#fff'], power: 160, gravity: 90, size: 14 })
    }
  }
  /** A tap on a shut door: it answers itself, and the roll looks that way. */
  private rap(r: RoomId): void {
    const { g, ship, roll } = this.w, { l } = ship
    ship.rattle(this.at, r)
    g.sfx('thud', { pitch: 1.6, vol: 0.5 }); g.sfx('creak', { pitch: 1.4, vol: 0.35 })
    roll.feel('squint', 0.5)
    const a = ARROW[dirOf(l, this.at, r)]
    void g.tween(this.lean, { x: a.x * 12, y: a.y * 8 }, { d: 0.1 }).then(() => g.tween(this.lean, { x: 0, y: 0 }, { d: 0.25 }))
  }
  /** Takes the open exit nearest to the push, or bumps into whatever is there. */
  private shove(v: Pt): void {
    const best = this.towards(v)
    if (best) this.go(best); else this.bump(v)
  }
  private towards(v: Pt): Place | null {
    const { l } = this.w.ship, d = size(v) || 1
    let best: Place | null = null, most = SPREAD
    for (const e of this.open()) {
      const a = ARROW[dirOf(l, this.at, e)], cos = (v.x * a.x + v.y * a.y) / d
      if (cos > most) { most = cos; best = e }
    }
    return best
  }
  /** Against a wall or a shut door: it squashes flat and bounces off. */
  private bump(v: Pt): void {
    const { g, ship, roll } = this.w, { l } = ship, d = size(v) || 1, u = { x: v.x / d, y: v.y / d }, x0 = this.lean.x, y0 = this.lean.y
    const sideways = Math.abs(u.x) > Math.abs(u.y), dx = sideways ? Math.sign(u.x) : 0, dy = sideways ? 0 : Math.sign(u.y)
    void g.tween(this.lean, { x: 0, y: 0 }, { d: 0.02 })
    let hit = false
    const room = this.at, reach = sideways ? 46 : 20
    this.run(0.4, t => {
      const c = this.rest(room), out = t < 0.32 ? (t / 0.32) ** 2 : 1 - ((t - 0.32) / 0.68) ** 0.6
      return { x: c.x + dx * reach * out + x0 * (1 - t), y: c.y + dy * reach * out + y0 * (1 - t) }
    }, false, () => this.settle())
    this.motion!.after = t => {
      if (hit || t < 0.32) return
      hit = true
      void roll.body.squash(sideways ? -0.34 : 0.34); roll.feel('squint', 0.45)
      g.sfx('thud', { pitch: 1.8, vol: 0.6 }); g.sfx('squeak', { pitch: 0.7, vol: 0.5 })
      for (const r of this.shut()) { const a = ARROW[dirOf(l, room, r)]; if (a.x === dx && a.y === dy) ship.rattle(room, r) }
    }
  }

  // ---------------------------------------------------------------- going somewhere

  private go(to: Place): void {
    if (this.state !== 'still') return
    this.state = 'moving'
    this.still = 0; this.touches = 0; this.early = null
    const { g, roll, waiter } = this.w
    waiter.leave(0.1)
    void g.tween(this.lean, { x: 0, y: 0 }, { d: 0.25 })
    roll.feel('joy', 1, true)
    if (to === 'loo') this.leaveForLoo()
    else if (to === this.deal.occupied) this.knock(to)
    else this.travel(to)
  }
  private travel(to: RoomId): void {
    const { g, ship, roll, trail } = this.w, from = this.at, dir = dirOf(ship.l, from, to), winding = to === this.back()
    // Beyond the end of the paper there is nothing to lay or to wind up.
    const piece = winding ? (this.route.length - 1 <= this.deal.size ? trail.last : undefined) : this.left > 0 ? trail.add(from, to) : undefined
    if (!winding && piece) this.drape(from)
    if (winding) { g.sfx('firr'); if (piece) roll.resize(this.left + 1, TIME[dir]) } else { g.sfx(dir === 'up' ? 'boing' : 'swish', { vol: 0.6, pitch: 1.1 }); roll.resize(Math.max(0, this.left - (this.deal.feast ? 0 : 1)), TIME[dir]) }
    this.run(TIME[dir], this.path(from, to, dir), false, () => this.enter(to, winding))
    this.motion!.after = t => { if (piece) trail.unroll(piece, winding ? 1 - glide(t) : glide(t)) }
  }
  /** Rolls along the floor and over the sill, hops up a ladder, or drops through a hatch. */
  private path(from: RoomId, to: RoomId | 'deck', dir: Dir): (t: number) => Pt {
    const { g, ship, roll } = this.w
    let last = 0, hops = 0
    return t => {
      const a = this.rest(from), b = to === 'deck' ? { x: ship.l.door.x + ship.l.door.w / 2, y: ship.l.deck - roll.r + 4 } : this.rest(to)
      // Up and down it goes through the middle, where ladder and hatch are.
      const via = (out: number, back: number) => { const c = ship.l.at[from].x; return t < out ? a.x + (c - a.x) * (t / out) : t > back ? c + (b.x - c) * ((t - back) / (1 - back)) : c }
      if (dir === 'left' || dir === 'right') {
        const k = glide(t), x = a.x + (b.x - a.x) * k
        roll.spin((k - last) * (b.x - a.x)); last = k
        return { x, y: a.y + (b.y - a.y) * k - 13 * Math.exp(-(((k - 0.5) / 0.1) ** 2)) }
      }
      if (dir === 'up') {
        const n = Math.min(2, Math.floor(t * 3)), f = t * 3 - n, rise = (n + Math.min(1, f * 1.35)) / 3
        if (n > hops || (t > 0 && !hops)) { hops = n || 0.5; g.sfx('pop', { pitch: 0.8 + n * 0.22, vol: 0.7 }); void roll.body.squash(-0.2) }
        roll.spin((t - last) * 190 * (n % 2 ? -1 : 1)); last = t
        return { x: via(0.3, 0.7) + Math.sin(t * Math.PI * 3) * 9, y: a.y + (b.y - a.y) * rise - Math.sin(Math.min(1, f) * Math.PI) * 16 }
      }
      // Down: a little jump first, then a free fall with one bounce.
      roll.spin((t - last) * 150); last = t
      const k = t < 0.16 ? 0 : Math.min(1, ((t - 0.16) / 0.52) ** 2), up = t < 0.16 ? Math.sin((t / 0.16) * Math.PI) * 14 : t > 0.68 ? Math.sin(((t - 0.68) / 0.32) * Math.PI) * 20 : 0
      if (t > 0.68 && !hops) { hops = 1; g.sfx('drop', { pitch: 0.9 }); void roll.body.squash(0.26) }
      return { x: via(0.16, 0.66), y: a.y + (b.y - a.y) * k - up }
    }
  }
  private enter(room: RoomId, winding: boolean): void {
    const { g, ship, roll, trail } = this.w, theme = this.w.themes[room]
    if (winding) { if (this.route.length - 1 <= this.deal.size) trail.pop(); this.route.pop() } else this.route.push(room)
    this.undrape()
    this.changes++
    // In a new room help comes as soon as in the first one.
    this.patience = 8
    ship.perform(room)
    void roll.body.squash(0.2)
    this.rock.v = 1; void g.tween(this.rock, { v: 0 }, { d: 0.9, ease: 'elastic' })
    if (this.left > 0) this.stamp(theme)
    if (this.deal.feast) {
      if (this.entered.has(room)) { this.streak = 0; this.unbroken = false }
      this.entered.add(room)
      this.serve(room)
      if (this.finishIfAll()) return
    } else {
      this.showCostume(true)
      if (!this.left && !this.tooted) this.toot()
      if (this.changes % 11 === 0) { ship.urgent = true; this.patience = 0 }
    }
    this.settle()
  }
  /** The roll has come to rest. A tap made just before, or a finger that is already further on, moves it again. */
  private settle(): void {
    this.state = 'still'
    this.w.roll.feel('smile', 0, true)
    const f = this.finger, { roll } = this.w
    if (this.early) { const p = this.early; this.early = null; this.tap(p); return }
    if (!f?.pushed) { if (f) f.ref = f.now; return }
    // The finger stays the boss: if it is ahead already, the roll follows. If it lags behind, that is no push back: it has to catch up first.
    const ahead = minus(f.now, roll.body), moved = minus(f.now, f.ref), before = this.route[this.route.length - 2]
    let to = size(ahead) > roll.r + 34 ? this.towards(ahead) : null
    if (to && to === before && (size(moved) < PUSH || this.towards(moved) !== to)) to = null
    f.ref = f.now; f.gripped = size(ahead) < Math.max(GRIP, roll.r + 22)
    if (to) this.go(to)
  }

  // ---------------------------------------------------------------- what the rooms do

  private stamp(theme: Theme): void {
    const { g, ship, roll } = this.w, s = g.add(print(theme, 54), { parent: ship.layer.play, x: roll.body.x + roll.r * 0.55, y: roll.body.y - roll.r * 0.8, scale: 1.9, alpha: 0.95, inert: true, rot: g.rnd.float(-16, 16) })
    void s.to({ scale: 1 }, { d: 0.16, ease: 'in' }).then(() => s.to({ alpha: 0, y: s.y - 40, scale: 1.2 }, { d: 0.4, delay: 0.2 })).then(() => s.remove())
  }
  private drape(r: RoomId): void { if (!this.deal.feast && !this.draped.has(r)) { this.draped.add(r); this.w.ship.wear(r, 0) } }
  /** Rooms the paper no longer leaves lose their turbans. */
  private undrape(): void {
    if (this.deal.feast) return
    const paper = new Set(this.route.slice(0, Math.min(this.route.length - 1, this.deal.size)))
    for (const r of [...this.draped]) if (!paper.has(r)) { this.draped.delete(r); this.w.ship.wear(r, null) }
  }
  /** The shadow in the window wears what this roll would make. */
  private showCostume(changed: boolean): void {
    const { w, w: { ship, mem, say, roll } } = this, costume = costumeOf(this.left)
    ship.setShadow({ costume, left: this.left, prints: [], prop: roll.lent })
    if (changed && costume !== this.worn) {
      ship.springShadow()
      if (w.g.session === 0 && mem.sessions < 2 && !this.explained && this.left < this.deal.size) { this.explained = true; say.soon(L.tipi.shorter, 5) }
    }
    this.worn = costume
    // Only where the costume is final does its empty frame call.
    const final = this.at === 'A1' || (this.at === 'B3' && this.deal.pipe)
    if (changed && final && !w.shown.includes(costume)) { ship.hopFrames(c => c === costume); w.g.sfx('ding', { pitch: 1.6, vol: 0.4 }) }
  }

  private toot(): void {
    const { g, waiter, roll, say } = this.w
    this.tooted = true
    waiter.toot(this.at)
    g.after(0.42, () => {
      g.sfx('tup'); roll.feel('wow', 0.7); void roll.body.shake(12)
      const c = roll.body.center(); g.burst(c.x - 20, c.y - 20, { n: 5, shape: 'note', colors: ['#8A49C6', '#E0342B', '#2E8FE0'], power: 260, angle: -120, spread: 70, gravity: 40, size: 24 })
    })
    g.after(1.05, () => say.answer(L.bahri.empty))
  }

  /** The occupied cabin: in it goes, and out it comes on a long arm, wearing something. */
  private knock(cabin: RoomId): void {
    const { g, ship, roll, say } = this.w, from = this.at, dir = dirOf(ship.l, from, cabin), a = ARROW[dir], n = this.gag++ % 4
    const prop = this.w.themes[cabin] as Lent, sideways = a.x !== 0
    const arm = ship.arm(cabin, dir, ship.layer.play)
    arm.toBack(); arm.visible = false
    const reach = () => (sideways ? ship.l.room.w * 0.62 : ship.l.room.h * 0.72)
    let told = false, given = false
    const out = (t: number) => (t < 0.26 ? 1 - (1 - t / 0.26) ** 2 : t < 0.42 ? 1 : 1 - ease3((t - 0.42) / 0.36))
    this.run(1.2, t => {
      const c = this.rest(from), k = Math.max(0, Math.min(1, out(t)))
      const p = { x: c.x + a.x * reach() * k, y: c.y + a.y * reach() * k - (t > 0.78 ? Math.sin(((t - 0.78) / 0.22) * Math.PI) * 8 : 0) }
      arm.at(p.x + a.x * roll.r * 0.86, p.y + a.y * roll.r * 0.86 + (t > 0.78 ? Math.sin((t - 0.78) * 40) * 5 : 0))
      if (t > 0.86) arm.at(arm.x + a.x * (t - 0.86) * 1500, arm.y + a.y * (t - 0.86) * 1500)
      ship.tuck(arm, cabin, dir)
      return p
    }, false, () => { arm.remove(); if (n < 2) this.showCostume(false); this.settle() })
    this.motion!.after = t => {
      if (t > 0.26 && !told) {
        told = true
        g.sfx('knock'); void ship.cabins[cabin].front?.squash(0.05); ship.peep(cabin, true); roll.feel('wow', 0.5)
        say.answer(L.kamara.taken)
        g.after(1.1, () => ship.peep(cabin, false))
      }
      if (t > 0.42 && !given) {
        given = true; arm.visible = true
        const at = roll.body
        if (n === 0) { roll.lend(prop); g.sfx('pop'); g.sfx('ding', { pitch: 1.2 }) }
        else if (n === 1) { roll.lend(prop, true); g.sfx('boing') }
        // Pış pış: two pats on the head.
        else if (n === 2) [0.18, 0.36].forEach(d => g.after(d, () => { void roll.body.squash(0.2); g.sfx('squish', { pitch: 1.5, vol: 0.5 }); roll.feel('joy', 0.5) }))
        else g.after(0.2, () => {
          const s = g.add(foamHand(), { parent: at, x: 0, y: -roll.r * 0.1, scale: 1.7, inert: true })
          g.sfx('squish'); void at.shake(18)
          void s.to({ scale: 1 }, { d: 0.2, ease: 'back' }).then(() => s.to({ alpha: 0 }, { d: 1, delay: 1.4 })).then(() => s.remove())
        })
      }
    }
  }

  // ---------------------------------------------------------------- the loo

  private leaveForLoo(): void {
    const { g, ship, roll } = this.w, pipe = this.at === 'B3'
    this.changes = 0; ship.urgent = false
    if (pipe) {
      const { l } = ship
      if (this.w.trail.last) g.sfx('firr', { pitch: 1.3 })
      this.run(0.34, t => { const c = this.rest('B3'), k = t * t; return { x: c.x + (l.pipe[0].x - 30 - c.x) * k, y: c.y + (l.pipe[0].y - c.y) * k } }, false, () => {
        roll.body.visible = false; roll.body.scale = 1
        g.sfx('fos', { pitch: 1.5, vol: 0.7 }); g.sfx('slideUp', { pitch: 0.9 })
        // There it is, out of the wall: the arm is gone from the door at once.
        void ship.gulp(0.86).then(() => { g.sfx('pop', { pitch: 0.6 }); g.sfx('swish', { vol: 0.6 }); ship.shakeLoo(16); ship.beg(false); return g.wait(0.2) }).then(() => this.handOver())
      })
      this.motion!.after = t => { roll.body.sx = 1 + t * 0.5; roll.body.sy = 1 - t * 0.55 }
      return
    }
    g.sfx('boing', { pitch: 1.2, vol: 0.6 })
    this.run(0.9, this.path('A1', 'deck', 'up'), false, () => {
      // Snatch!
      const { l } = ship
      void ship.door(1, 0.1); ship.beg(false); g.sfx('swish')
      this.run(0.2, t => ({ x: l.door.x + l.door.w / 2, y: l.deck - roll.r + 4 - t * 12 }), false, () => { roll.body.visible = false; roll.body.scale = 1; ship.slam(); this.handOver() })
      this.motion!.after = t => { roll.body.scale = 1 - 0.55 * t }
    })
    // On the ladder it passes in front of the loo.
    g.after(0.4, () => { if (this.motion) roll.body.moveTo(ship.layer.top) })
  }
  private handOver(): void {
    const { ship, roll, waiter } = this.w
    waiter.leave()
    if (!this.deal.feast) {
      this.state = 'away'; this.motion = null; this.w.move = () => null; this.w.hands = null
      this.arrived({ left: this.left, costume: costumeOf(this.left), prints: this.prints(), prop: roll.lent })
      return
    }
    this.serve('loo')
    if (this.finishIfAll()) return
    // The captain is in no hurry: his hair grows in the window, a thumb goes up, and the roll comes back down the ladder.
    const { g } = this.w
    this.deal = { ...this.deal, pipe: false, looShut: true }
    this.run(0.7, () => ({ x: ship.l.at.A1.x, y: ship.l.deck - 60 }), false, () => {
      ship.changeDeal(this.deal)
      this.route.push('A1'); this.patience = 8
      roll.body.moveTo(ship.layer.play); roll.body.visible = true; roll.body.scale = 1
      g.sfx('slideDown', { pitch: 1.4, vol: 0.6 })
      this.run(0.42, t => { const c = this.rest('A1'); return { x: c.x, y: c.y - (1 - t * t) * (ship.l.room.h - roll.r * 1.6) } }, false, () => { g.sfx('drop'); void roll.body.squash(0.3); this.settle() })
    })
  }

  // ---------------------------------------------------------------- the feast

  /** Paper for whoever is waiting at `place`. Every wig in an unbroken row is taller than the one before. */
  private serve(place: Place): void {
    const { g, ship, themes } = this.w
    if (place === 'A1' || this.served.has(place)) return
    this.served.add(place)
    const h = 30 + 30 * ++this.streak, up = this.streak - 1
    g.sfx('fos', { pitch: 1 + up * 0.06 })
    if (place === 'loo') {
      ship.setShadow({ costume: 'wig', left: 1 + this.streak, prints: [], prop: null }); ship.springShadow(); ship.shakeLoo(14)
      // If he was the last one he comes out himself in a moment.
      if (this.served.size < ROOMS.length) ship.thumbUp()
      g.after(0.25, () => sing(g, 'cay', { up: 12 }))
      return
    }
    const c = ship.stage({ x: ship.l.at[place].x + 50, y: ship.l.at[place].y })
    g.burst(c.x, c.y, { n: 12, shape: 'drop', colors: ['#fff', '#8FC4E6', '#5FA3C8'], power: 380, angle: -90, spread: 130, size: 19 })
    ship.burstOut(place, h)
    g.after(0.12, () => sing(g, themes[place], { up: up * 2 }))
    g.sfx('giggle', { pitch: 0.9 + up * 0.08, vol: 0.7 })
  }
  private finishIfAll(): boolean {
    if (this.served.size < ROOMS.length) return false
    const { w } = this
    this.state = 'away'; this.motion = null; w.hands = null; w.move = () => null
    this.arrived({ left: 1 + this.streak, costume: 'wig', prints: this.prints(), prop: null })
    return true
  }

  // ---------------------------------------------------------------- help

  /** The next step of the shortest way, never through the pipe: help must not give the shortcut away. */
  private hinted(): Place | null {
    const { deal, at, served } = this
    if (!deal.feast) return at === 'A1' ? 'loo' : wayTo(deal, at, r => r === 'A1')?.step ?? null
    const looWaits = !served.has('loo')
    return at === 'A1' && looWaits ? 'loo' : wayTo(deal, at, r => (r === 'A1' ? looWaits : !served.has(r)))?.step ?? null
  }
  private suggest(): Move | null {
    if (this.state !== 'still' || this.motion) return null
    const to = this.hinted()
    if (!to) return null
    const { ship, roll } = this.w, a = ARROW[dirOf(ship.l, this.at, to)], c = { x: roll.body.x, y: roll.body.y }
    return { drag: [ship.stage(c), ship.stage({ x: c.x + a.x * 125, y: c.y + a.y * 125 })] }
  }
  private wait(dt: number): void {
    // A palm that just lies there must not keep help away.
    if (this.state !== 'still' || (this.finger && this.w.g.clock.now - this.finger.last < 1.5)) return
    this.still += dt
    const first = this.round === 0 && this.w.mem.sessions === 0 && this.w.g.session === 0 && !this.changes && !this.touches && this.patience === 8
    if (first && this.still > 2.6) { this.patience = 9; void this.w.g.showHint(); return }
    if (this.still > this.patience || (this.touches >= 3 && this.still > 1.2)) this.guide()
  }
  private guide(): void {
    const to = this.hinted()
    this.still = 0; this.touches = 0; this.patience = 15
    if (!to) return
    this.w.waiter.lean(this.at, to)
    this.w.say.aside(L.bahri.thisWay)
    void this.w.g.showHint()
  }
  /** Tipi was tapped. */
  private help(): void {
    if (this.state !== 'still') return
    this.w.say.drop()
    this.w.say.answer(this.hinted() === this.back() && this.back() ? L.tipi.back : L.tipi.round[this.round])
    void this.w.g.showHint()
  }
}
/** Leans back a touch, shoots off, and arrives a little too far. */
const glide = (t: number): number => { const k = t < 0.12 ? -0.02 * Math.sin((t / 0.12) * Math.PI) : ((t - 0.12) / 0.88) ** 1.35; return t < 0.12 ? k : 1 - (1 - Math.min(1, k)) ** 2.1 }
const ease3 = (t: number): number => 1 - (1 - Math.max(0, Math.min(1, t))) ** 3
