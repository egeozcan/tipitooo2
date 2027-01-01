import { type Control, type Game, type Pt } from '../../kit'
import { Counter } from './counter'
import { Act, gagLine, perform } from './gags'
import { pourGold } from './gold'
import { hopNear } from './scenery'
import { Guest } from './guest'
import { Hints } from './hints'
import { edges, type Layout, layoutOf } from './layout'
import { L } from './lines'
import { P } from './palette'
import { angleAt, PART_COLOR, PARTS, partAt, type Part, pointsTo, wrap } from './parts'
import type { Serving } from './plan'
import { Shelf } from './shelf'
import type { Stand } from './stand'
import { lasts, linesOf, Talk } from './talk'
import { type Place, Thing } from './thing'
import type { ThingId } from './things'

/** `rest`: at an end of the counter. `coast`: rolls on by himself. `air`: hangs from the finger. */
type Mode = 'away' | 'enter' | 'rest' | 'held' | 'coast' | 'air' | 'fall'
type Aim = { at: 'part'; part: Part } | { at: 'spot'; i: number } | { at: 'shelf' }
/** A place of the finger and when it was there. */
type Trace = Pt & { t: number }
type Touch =
  /** `lens`: what he wears on his face, right under the finger. `early`: the finger was there before he arrived, so lifting it is no tap. */
  | { kind: 'guest'; start: Pt; u: number; moved: number; trail: Trace[]; grab: Pt; onHim: boolean; lens?: { part: Part; thing: Thing }; early?: boolean }
  /** `onBody`: it lies over his body there. `deep`: well inside it, where a push along the counter means him. */
  | { kind: 'tug'; start: Pt; part: Part; thing: Thing; onBody: boolean; deep?: boolean; free?: boolean; moved: number }
  | { kind: 'thing'; start: Pt; thing: Thing; moved: number }
  | { kind: 'other' }
/** One roll from end to end; for gold it has to do everything at once. */
interface Run { from: number; stuck: number; clean: boolean; shelf: boolean }
export interface Outcome { guest: Guest; gold: boolean; granted: number }

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v))
const dist = (a: Pt, b: Pt) => Math.hypot(a.x - b.x, a.y - b.y)
/** Finger to the middle of a held thing, so that it can be seen. */
const FLOAT = 70
/** Spots per second when he rolls by himself: a whole turn in 1.6 to 0.8 s. */
const SLOW = 2.5, FAST = 5
/** Seconds: nobody takes longer to roll in from outside, however wide the screen is. */
const ENTRANCE = 1.5
/** Spots from an end: whoever rests closer than this has not really been rolled anywhere. */
const NUDGE = 0.3
/** A finger that has risen this far and is above the rolling takes him along, whatever the slope. The arc of a push stays below. */
const RISE = 140

/**
 * The pastry counter with one guest on it. The guest's place `u` (in spots, 0…4) is the only truth about the roll:
 * his turn, the part that touches the counter and what sticks to it all follow from it.
 */
export class Bench {
  readonly counter: Counter
  readonly shelf: Shelf
  readonly talk: Talk
  readonly hints: Hints
  guest!: Guest
  things: Thing[] = []
  mode: Mode = 'away'
  serving!: Serving
  /** He has rolled at least once since he came. */
  rolled = false
  shelfReady = false
  gold = false
  closed = false
  private surface: Control
  private u = 0
  private speed = SLOW
  private heading: 1 | -1 = 1
  private run: Run | null = null
  private touch: Touch | null = null
  private finger: Pt = { x: 0, y: 0 }
  private act: Act | null = null
  private fresh: Thing[] = []
  private rock = { a: 0, t: 0 }
  /** Where he and the things he wears were a moment ago: a child's finger is a little late for somebody who dances. */
  private lately: { t: number; of: Part | 'middle'; p: Pt }[] = []
  private swing = { v: 0 }
  private now = 0
  /** Already on his way to the wedding. */
  private left = false
  private wishIn = 5
  private wishTurn = 0
  /** Wishes he has said aloud. */
  private asked = new Set<Thing>()
  private nextGag = 0
  private missedSaid = false
  private explain = false
  private aimKey = ''
  private done: ((o: Outcome) => void) | null = null

  constructor(readonly g: Game, readonly stand: Stand) {
    this.counter = new Counter(g); this.shelf = new Shelf(g); this.talk = new Talk(g); this.hints = new Hints(this)
    this.surface = g.surface({ down: p => this.down(p), move: (p, q) => this.move(p, q), up: (p, cancelled) => this.up(p, cancelled) })
    g.onLayout(() => {
      this.dropAll()
      for (const t of this.things) if (t.place.at !== 'worn') t.rest(this.home(t.place))
    })
    g.tick(dt => this.tick(dt))
  }
  private get l(): Layout { return layoutOf(this.g) }
  get end(): number { return this.u < 2 ? 0 : 4 }
  get acting(): boolean { return !!this.act }
  /** The child does nothing: no finger, or only a thumb that lies on the glass. */
  get idle(): boolean { return this.mode === 'rest' && (!this.touch || (this.resting && !this.holding)) }
  /** The finger has not moved for a while. */
  private get resting(): boolean { return !this.g.input.busy }
  private get holding(): boolean { return this.touch?.kind === 'thing' && this.touch.thing.place.at === 'hand' }
  get lying(): Thing[] { return this.things.filter(t => t.place.at === 'spot') }
  get onShelf(): Thing[] { return this.things.filter(t => t.place.at === 'shelf') }

  // ------------------------------------------------------------------ one guest

  /** One guest comes, is dressed by the child, and resolves when he has been lifted onto the cake stand. */
  async serve(s: Serving): Promise<Outcome> {
    const { g } = this
    this.serving = s
    this.rolled = this.shelfReady = this.gold = this.missedSaid = this.left = false
    this.fresh = []; this.run = null; this.wishIn = 5; this.wishTurn = 0; this.asked.clear(); this.nextGag = 0
    this.hints.tugShown = false; this.explain = s.explain
    this.counter.wipe()
    this.shelf.setSlots(s.things.length)
    const guest = (this.guest = new Guest(g, s.who))
    guest.pose = s.pose; guest.onSnap = (x, y) => this.snapped(x, y)
    guest.setFace('smile')
    const first = s.first && new Thing(g, s.first.id, { at: 'spot', i: s.first.spot })
    this.things = first ? [first] : []
    if (first) { first.rest(this.home(first.place)); this.talk.say('tipi', L.tipi.start) }
    const out = new Promise<Outcome>(res => { this.done = res })
    const arrived = this.enter(s)
    if (first) {
      await arrived
      this.hints.start(1.7)
      // The shelf comes down while he is still showing it off.
      while (!this.left && (first.place.at !== 'worn' || this.mode !== 'rest' || (this.act && this.hints.busy < 2.3))) await g.wait(0.1)
    } else if (s.enter === 'roll') await g.until(() => this.u > 0.5 || this.mode !== 'enter')
    else await arrived
    if (!this.left) await this.fillShelf(s, arrived)
    return out
  }
  private async enter(s: Serving): Promise<void> {
    const { g, guest } = this
    if (s.enter === 'roll') {
      // All the way across from outside, so that every part leaves its print.
      this.u = (g.view.x - 130 - this.l.spots[0]) / this.l.gap
      this.mode = 'enter'; this.speed = Math.max(3.6, (4 - this.u) / ENTRANCE); this.heading = 1
      guest.setFace('joy')
      if (s.hello) this.talk.say('gag', s.hello)
      while (this.mode === 'enter') await g.wait(0.05)
      return
    }
    const end = s.end, from = s.enter === 'drop' ? 0 : end ? 1 : -1
    this.u = end; this.mode = 'fall'
    guest.standAt(end); guest.up = 420
    const p = { t: 0 }, { view } = g, x = from ? (from < 0 ? view.x - 130 : view.x + view.w + 130) : this.l.spots[end]
    if (from) { guest.up = 0; if (s.hello) this.talk.say('gag', s.hello) }
    await g.tween(p, { t: 1 }, {
      d: from ? 0.62 : 0.42, ease: from ? 'linear' : 'in',
      onUpdate: () => {
        const to = this.l.spots[end]
        guest.x = x + (to - x) * p.t
        guest.up = from ? Math.sin(p.t * Math.PI) * 190 : 420 * (1 - p.t)
        guest.angle = angleAt(s.pose, end) + from * 180 * (1 - p.t)
      },
    })
    this.land(end)
    this.rolled = false
  }
  /** The shelf comes down with the things, while he rolls over the last spots; they are the children's as soon as he is there. */
  private async fillShelf(s: Serving, arrived: Promise<void>): Promise<void> {
    for (const t of s.things) {
      if (this.things.some(o => o.id === t.id)) continue
      const thing = new Thing(this.g, t.id, { at: 'shelf', slot: t.slot }, t.wish)
      thing.rest(this.home(thing.place))
      this.things.push(thing)
    }
    this.front()
    await Promise.all([this.shelf.lower(), arrived])
    if (this.left) return
    for (const [i, t] of this.onShelf.entries()) this.g.after(i * 0.07, () => t.hop())
    this.shelfReady = true
    this.updateSieve()
    this.wishIn = this.acting ? 1.2 : 0.35
    this.hints.start()
  }

  // ------------------------------------------------------------------ where things are

  /** Standing place for everything that is not in the hand or on him. */
  home(p: Place): { x: number; y: number; scale: number } {
    const l = this.l
    if (p.at === 'shelf') return this.shelf.spot(p.slot)
    if (p.at === 'spot') return { x: l.spots[p.i], y: l.ground + 3, scale: l.k }
    return { x: 0, y: 0, scale: l.k }
  }
  private thingAt(i: number): Thing | undefined { return this.things.find(t => t.place.at === 'spot' && t.place.i === i) }
  /** The nearest empty spot. A lucky guess must never grant a wish, so the wished spot only counts when nothing else is left. */
  private freeSpot(x: number, t: Thing, not = -1): number | null {
    const here = this.mode === 'rest' || this.mode === 'fall' ? this.end : -1
    const free = [0, 1, 2, 3, 4].filter(i => i !== here && i !== not && !this.thingAt(i)).sort((a, b) => Math.abs(this.l.spots[a] - x) - Math.abs(this.l.spots[b] - x))
    const wrong = free.filter(i => !t.wished || partAt(this.serving.pose, i) !== t.wish)
    return wrong.find(i => !this.guest.wears(partAt(this.serving.pose, i))) ?? wrong[0] ?? free[0] ?? null
  }
  private freeSlot(x: number): number {
    const taken = new Set(this.onShelf.map(t => (t.place as { slot: number }).slot)), xs = this.l.shelf.slots(this.shelf.slots)
    return xs.map((_, i) => i).filter(i => !taken.has(i)).sort((a, b) => Math.abs(xs[a] - x) - Math.abs(xs[b] - x))[0] ?? 0
  }
  private async send(t: Thing, to: Place, o: { d?: number; height?: number; spin?: number; quiet?: boolean } = {}): Promise<void> {
    t.showHalo(true)
    await t.fly(to, () => this.home(to), o)
    this.front()
    if (!o.quiet) this.g.sfx('tap', { pitch: 0.8 })
    if (to.at === 'spot') this.stand.shakeSieve()
  }
  /** On a spot; whatever lies there hops aside. */
  private putOnSpot(t: Thing, i: number, o: { d?: number; height?: number; spin?: number } = {}): Promise<void> {
    const old = this.thingAt(i)
    if (old && old !== t) this.shoo(old, i)
    return this.send(t, { at: 'spot', i }, o)
  }
  private shoo(t: Thing, not: number): void {
    const x = t.place.at === 'spot' ? this.l.spots[t.place.i] : this.guest.x, free = this.freeSpot(x, t, not)
    void this.send(t, free == null ? { at: 'shelf', slot: this.freeSlot(x) } : { at: 'spot', i: free }, { height: 90 })
  }
  /** He is drawn in front of what lies on the counter, behind what is in the hand. */
  private front(): void {
    this.guest.sprite.toFront()
    for (const t of this.things) if (t.place.at === 'hand' || t.flying) t.sprite.toFront()
  }

  // ------------------------------------------------------------------ rolling

  private tick(dt: number): void {
    if (!this.guest) return
    this.now += dt
    const { guest, l } = this
    if (this.mode !== 'away') { guest.ground = l.ground; guest.k = l.k }
    if (this.mode === 'coast' || this.mode === 'enter') {
      const goal = this.mode === 'enter' ? 4 : this.heading > 0 ? 4 : 0, way = goal - this.u, step = this.speed * dt
      this.rollTo(Math.abs(way) <= step ? goal : this.u + Math.sign(way) * step)
      if (this.u === goal) this.arrive()
    } else if (this.mode === 'held' && this.touch?.kind === 'guest') { this.follow(this.touch); this.slipAway(this.touch) }
    else if (this.mode === 'air') this.dangle(dt)
    if (this.mode === 'rest' || this.mode === 'held' || this.mode === 'coast' || this.mode === 'enter') {
      this.rock.t += dt
      const off = this.rock.a * Math.sin(this.rock.t * 11) * Math.exp(-this.rock.t * 4.5)
      guest.x = l.spots[0] + this.u * l.gap + off * l.gap
      guest.angle = this.turnAt(this.u) + off * 90
      guest.up = 0
      const { left, right } = edges(this.g)
      guest.keepIn(this.mode === 'enter' ? -Infinity : left, right, dt, this.acting)
    }
    if (this.mode === 'rest' && !this.act) { const under = this.thingAt(this.end); if (under && !under.flying) { this.stick(under, guest.pose.rest); this.showOff() } }
    this.moveThings(dt)
    this.lately = this.lately.filter(o => o.t > this.now - 0.3)
    if (this.act) this.lately.push({ t: this.now, of: 'middle', p: guest.centre() }, ...guest.worn.map(w => ({ t: this.now, of: w.part, p: guest.thingPoint(w.part) })))
    if (this.mode !== 'away') guest.render(dt)
    this.wishes(dt)
    this.hints.tick(dt)
  }
  /** Long and square guests linger on each side and tumble over to the next one. */
  private turnAt(u: number): number {
    const flop = { lokma: 0, profiterol: 0, ekler: 0.6, kurabiye: 0.78 }[this.guest.who], n = Math.floor(u), t = u - n
    return angleAt(this.guest.pose, n + t - (flop * Math.sin(2 * Math.PI * t)) / (2 * Math.PI))
  }
  /** Every way he moves along the counter goes through here: notes, prints and things on the way are never skipped. */
  private rollTo(next: number): void {
    const prev = this.u, inside = (v: number) => (this.mode === 'enter' ? v : clamp(v, 0, 4)), a = inside(prev), b = inside(next)
    this.u = next
    if (a === b) return
    if (!this.run && this.mode !== 'enter') this.run = this.newRun(this.end)
    this.counter.rolledOver(a, b, this.guest.who)
    const passed = [0, 1, 2, 3, 4].filter(i => (a < i && b >= i) || (a > i && b <= i))
    for (const i of b > a ? passed : passed.reverse()) this.comeDown(i)
  }
  private newRun(from: number): Run { return { from, stuck: 0, clean: this.shelfReady && this.guest.worn.length <= 1, shelf: this.shelfReady } }
  /** The part that belongs to spot `i` touches the counter. */
  private comeDown(i: number): void {
    const { guest, g } = this, part = partAt(guest.pose, i), lies = this.thingAt(i)
    this.rolled = true
    this.counter.stamp(i, part)
    const hard = guest.who === 'kurabiye'
    if (hard) g.note('wood', 50 + i, { vol: 0.9 }); else g.sfx('lap', { pitch: 1.15 - PARTS.indexOf(part) * 0.08 + (guest.who === 'profiterol' ? 0.15 : 0), vol: 0.55 })
    if (!this.act) { guest.anim.sy = guest.who === 'ekler' && (part === 'face' || part === 'popo') ? 0.84 : 0.93; guest.anim.sx = 2 - guest.anim.sy - 0.02; void g.tween(guest.anim, { sy: 1, sx: 1 }, { d: 0.3, ease: 'elastic' }) }
    if (part === 'face') guest.flash('yum', 0.28)
    if (lies && !lies.flying) this.stick(lies, part)
  }
  private stick(t: Thing, part: Part): void {
    const { g, guest } = this, old = guest.wears(part) as Thing | null
    if (old) { const p = guest.thingPoint(part); guest.strip(part); this.release(old, p); this.shoo(old, -1) }
    t.flying = 0
    t.place = { at: 'worn', part }
    guest.wear(part, t); t.showHalo(false)
    this.fresh.push(t)
    if (this.run) this.run.stuck++
    g.sfx('sap'); guest.flash('wow', 0.35)
    g.burst(guest.x, guest.ground - 12, { n: 9, shape: 'drop', colors: [P.syrup, P.caramel2], power: 300, size: 15, angle: -90, spread: 150, life: 0.6 })
    if (!t.wish || t.granted) return
    if (t.wish === part) {
      t.grant()
      g.sfx('ding', { pitch: 1.3 }); g.fx.ring(guest.x, guest.ground - 30, 130, PART_COLOR[part], 0.5)
      g.burst(guest.x, guest.ground - 40, { n: 14, shape: ['dot', 'star'], colors: [PART_COLOR[part], '#fff'], power: 430, size: 17, life: 0.8 })
    }
  }
  /** From the puppet back onto the stage, at the same place. */
  private release(t: Thing, p: Pt): void {
    const l = this.l
    t.sprite.moveTo(this.g.layers.main).at(p.x, p.y - t.size.mid * l.k)
    t.sprite.rot = 0; t.sprite.scale = l.k
  }

  private arrive(): void {
    const { g, guest, counter } = this, end = this.end, run = this.run, entering = this.mode === 'enter'
    this.mode = 'rest'; this.run = null
    this.rock = { a: (end ? 1 : -1) * 0.022 * this.speed, t: 0 }
    guest.setFace(guest.pose.rest === 'head' ? 'cheeky' : 'smile')
    guest.syrup = { x: this.l.spots[end] + guest.lean, part: guest.pose.rest, holds: false }
    // Whoever has laid hands on him on the way can go on right away.
    const t = this.touch, c = guest.centre(), f = this.finger
    if (t?.kind === 'guest') Object.assign(t, { start: f, u: end, moved: 0, trail: [this.trace(f)], grab: { x: c.x - f.x, y: c.y - f.y }, onHim: guest.inside(f, 16), early: true })
    counter.strew(end ? -1 : 1)
    if (!this.serving.prints) counter.fade(end)
    g.burst(guest.x + (end ? 1 : -1) * 60 * this.l.k, guest.ground, { n: 6, shape: 'dot', colors: ['#fff', P.cream], power: 200, gravity: 200, life: 0.5, size: 15, angle: end ? -40 : -140, spread: 60 })
    if (entering) return
    const all = this.shelfReady && !this.onShelf.length && !this.lying.length && this.things.every(t => !t.wished)
    if (run?.clean && all && run.stuck && !this.gold) { this.gold = true; this.stand.showSieve(false) }
    else if (run?.clean && run.stuck && this.stand.hasSieve && guest.worn.length > 1) this.stand.sigh()
    this.updateSieve()
    if (run && run.from !== end && !run.stuck && !this.lying.length && run.shelf && this.onShelf.length) this.bumpDown()
    if (this.fresh.length) this.showOff()
    this.hints.start()
  }
  /** Rolled all the way over nothing: the bump shakes something off the shelf. */
  private bumpDown(): void {
    const { g } = this, t = g.rnd.pick(this.onShelf), i = this.freeSpot(t.sprite.x, t)
    if (i == null) return
    g.sfx('gum'); this.shelf.bump(); this.stand.tinkle()
    for (const o of this.onShelf) if (o !== t) o.hop()
    g.after(0.12, () => { if (t.place.at === 'shelf') void this.putOnSpot(t, i, { height: 30, d: 0.42, spin: 40 }) })
  }
  /** One roll could still do everything: the couple hold up the golden sieve. */
  private updateSieve(): void {
    this.stand.showSieve(this.shelfReady && !this.gold && this.mode !== 'away' && this.things.length > 1 && this.guest.worn.length <= 1)
  }
  private snapped(x: number, y: number): void {
    this.g.sfx('tinn')
    this.g.burst(x, y, { n: 7, shape: 'drop', colors: [P.syrup, '#f3b25c'], power: 230, size: 13, life: 0.5 })
  }

  // ------------------------------------------------------------------ showing off

  private interrupt(): void {
    if (this.act) { this.act.stop(); this.act = null; this.guest.calmFace() }
    this.guest.settle()
    if (this.guest.syrup) this.guest.syrup.holds = false
  }
  private start(): Act { this.interrupt(); return (this.act = new Act(this.g, this.guest)) }
  /** New things first show what they can do, granted wishes before the rest, two at most; or just `only` this one. */
  private showOff(only?: Thing): void {
    const list = (only ? [only] : [...new Set(this.fresh)]).filter(t => t.place.at === 'worn').sort((a, b) => +!!b.granted - +!!a.granted).slice(0, 2)
    if (!only) this.fresh = []
    const golden = this.gold && !this.guest.golden
    const act = this.start(), missed = !only && !golden && !this.missedSaid && list.some(t => t.wished)
    void (async () => {
      if (golden) await pourGold(this.g, this.guest, this.stand, act)
      for (const t of list) {
        const part = (t.place as { part: Part }).part, text = gagLine(this.guest.who, t.id, part)
        if (text) this.talk.say('gag', text)
        this.remember(t.id, part)
        await perform(act, { part, id: t.id, sec: text ? lasts(text) : 1.2, slide: this.slide(), towards: this.end ? -1 : 1 })
        await act.wait(0.08)
      }
      if (this.act !== act) return
      this.act = null
      if (this.guest.syrup) this.guest.syrup.holds = false
      if (missed) { this.missedSaid = true; this.talk.say('wish', linesOf(this.guest.who).missed) }
      this.hints.start()
    })()
  }
  /** Room to move along his nose at this end; negative when there is only room behind him. */
  private slide(): number {
    const { x, pose: { dir } } = this.guest, k = this.l.k, room = (dir > 0 ? this.g.W - x : x) - 112 * k
    return room > 34 * k ? Math.min(82 * k, room) : -64 * k
  }
  /** Gags this child has already seen; wishes prefer the others. */
  private remember(id: ThingId, part: Part): void {
    const seen = new Set(this.g.load<string[]>('seen', [])), key = `${id}-${part}`
    if (!seen.has(key)) this.g.save('seen', [...seen.add(key)])
  }
  /** It lies on the spot where it will stick to the part it is wished for. */
  private inPlace(t: Thing): boolean { return t.place.at === 'spot' && partAt(this.guest.pose, t.place.i) === t.wish }
  /** Every few seconds he pats the part that still waits for something, and the thing jumps. */
  private wishes(dt: number): void {
    const open = this.things.filter(t => t.wished && (t.place.at === 'shelf' || t.place.at === 'spot'))
    if (!this.shelfReady || !open.length || !this.idle || this.act) return
    if (this.explain && this.wishTurn && this.stand.hasSieve && !this.talk.busy) {
      this.explain = false; this.stand.shakeSieve(); this.g.sfx('sparkle', { vol: 0.6 })
      this.talk.say('tipi', L.tipi.gold)
    }
    this.wishIn -= dt
    if (this.wishIn > 0) return
    // What already lies where it has to lie only needs the roll: he shows the part that is waiting, but asks for nothing any more.
    const todo = open.filter(t => !this.inPlace(t)), list = todo.length ? todo : open
    const t = list[this.wishTurn % list.length], act = this.start(), { g, guest } = this
    this.wishTurn++; this.wishIn = 5
    guest.focus = t.wish!
    if (todo.length && (!this.asked.has(t) || (!this.talk.busy && this.wishTurn % 3 === 0))) { this.asked.add(t); this.talk.say('wish', linesOf(guest.who).wish[t.wish!]) }
    t.hop(); g.sfx('squeak', { pitch: 1.1, vol: 0.5 })
    void (async () => {
      await act.to({ pat: 1, push: 0.35 }, 0.22); g.after(0.3, () => { if (t.place.at !== 'worn' && t.place.at !== 'hand') t.hop() })
      await act.wait(0.75)
      await act.to({ pat: 0, push: 0 }, 0.2)
      if (this.act === act) this.act = null
    })()
  }

  // ------------------------------------------------------------------ touch

  private down(p: Pt): void {
    const { g } = this
    this.finger = p
    this.hints.touched()
    this.touch = this.pick(p)
    const t = this.touch
    if (t.kind === 'guest') {
      if (t.onHim) { g.sfx('squish', { pitch: 1.3, vol: 0.45 }); g.fx.ring(p.x, p.y, 54, P.cream, 0.3) } else { g.fx.ring(p.x, p.y, 60, '#fff', 0.4); g.sfx('tap', { pitch: 0.7, vol: 0.5 }) }
      if (!t.onHim) return
      if (t.early) { g.sfx('kikir', { pitch: 1 + g.rnd.next() * 0.3 }); this.guest.flash('joy', 0.8) }
      if (this.mode === 'coast') this.mode = 'held'
      const a = this.guest.anim
      if (!this.act) { a.sy = 0.92; a.sx = 1.07; void g.tween(a, { sy: 1, sx: 1 }, { d: 0.45, ease: 'elastic' }) }
    } else if (t.kind === 'tug') { this.interrupt(); g.sfx('squeak', { vol: 0.5 }); void t.thing.sprite.squash(0.16) }
    else if (t.kind === 'thing') { g.sfx('grab'); void t.thing.sprite.squash(-0.16) }
  }
  /** What is under the finger: of everything in reach, the thing whose middle is nearest. */
  private pick(p: Pt): Touch {
    const { g, guest, l } = this, k = l.k, at = this.mode
    const alive = at === 'rest' || at === 'coast'
    const loose = this.things.filter(t => (t.place.at === 'shelf' && this.shelfReady) || t.place.at === 'spot').map(t => ({ t, m: { x: t.sprite.x, y: t.sprite.y + t.size.mid * t.sprite.sx } }))
      .filter(({ t, m }) => Math.abs(p.x - m.x) < (t.place.at === 'spot' ? l.gap / 2 : 62) && p.y > m.y - 74 && p.y < m.y + (t.place.at === 'spot' ? 110 : 70)).sort((a, b) => dist(p, a.m) - dist(p, b.m))[0]
    if (alive) {
      const c = guest.centre(), reach = (of: Part | 'middle', now: Pt) => Math.min(dist(p, now), ...this.lately.filter(o => o.of === of).map(o => dist(p, o.p)))
      const near = guest.worn.map(w => ({ ...w, d: reach(w.part, guest.thingPoint(w.part)) })).filter(w => w.d < 66 * k).sort((a, b) => a.d - b.d)[0]
      // What is squeezed under him can be pulled out sideways.
      const onBody = guest.inside(p, 0) && !(near?.part === guest.pose.rest && p.y > l.ground - 40 * k)
      // His middle always rolls him, whatever he wears in front of it.
      const lens = at === 'rest' ? this.lensAt(p) : undefined
      if (near && at === 'rest' && !(reach('middle', c) < 64 * k) && !(onBody && near.part === lens?.part) && (near.d < dist(p, c) || !onBody)) return { kind: 'tug', start: p, part: near.part, thing: near.thing as Thing, onBody, deep: onBody && guest.inside(p, -12 * k), moved: 0 }
      // Right beside him the thing that lies there comes first.
      if (guest.inside(p, at === 'coast' ? 45 : loose ? 0 : 16)) return { kind: 'guest', start: p, u: this.u, moved: 0, trail: [this.trace(p)], grab: { x: c.x - p.x, y: c.y - p.y }, onHim: true, lens }
    }
    if ((at === 'enter' || at === 'fall') && guest.inside(p, 45)) return { kind: 'guest', start: p, u: this.u, moved: 0, trail: [this.trace(p)], grab: { x: 0, y: 0 }, onHim: true, early: true }
    if (loose) return { kind: 'thing', start: p, thing: loose.t, moved: 0 }
    if (this.onStand(p)) { this.tapStand(); return { kind: 'other' } }
    if (alive && p.y > l.counter.back - 150 * k) return { kind: 'guest', start: p, u: this.u, moved: 0, trail: [this.trace(p)], grab: { x: 0, y: 0 }, onHim: false }
    this.touchScenery(p)
    return { kind: 'other' }
  }
  private touchScenery(p: Pt): void {
    const { g } = this
    g.fx.ring(p.x, p.y, 46, '#fff', 0.35)
    if (!hopNear(g, p)) g.sfx('toy', { pitch: 0.8 + g.rnd.next() * 0.5, vol: 0.5 })
  }
  private onStand(p: Pt): boolean {
    const { group } = this.stand, x = (p.x - group.x) / group.scale, y = (p.y - group.y) / group.scale
    return Math.abs(x) < 400 && y > -380 && y < 150
  }
  private trace(p: Pt): Trace { return { ...p, t: this.now } }
  /** Glasses and moustaches lie in the middle of him, where a push belongs to him; down or outwards takes them off (see `move`). */
  private lensAt(p: Pt): { part: Part; thing: Thing } | undefined {
    const thing = this.guest.wears('face') as Thing | null
    return thing && (thing.id === 'glasses' || thing.id === 'moustache') && dist(p, this.guest.thingPoint('face')) < 70 * this.l.k ? { part: 'face', thing } : undefined
  }
  private tapStand(): void {
    this.stand.tinkle()
    if (this.mode !== 'rest' || !this.shelfReady) return
    if (this.guest.worn.length) this.g.after(0.3, () => { if (!this.touch) this.hints.showLift() })
    else this.talk.say('tipi', L.tipi.gold)
  }

  private move(p: Pt, prev: Pt): void {
    const t = this.touch
    this.finger = p
    if (!t || t.kind === 'other') return
    t.moved += dist(p, prev)
    if (t.kind === 'guest') {
      const dx = p.x - t.start.x, dy = p.y - t.start.y
      // Sideways he rolls, upwards he is lifted: what is left takes the glasses off. If they are wanted elsewhere, so does upwards.
      if (t.lens && this.mode === 'rest' && Math.hypot(dx, dy) > 18 && (dy > Math.abs(dx) || (t.lens.thing.wished && -dy > Math.abs(dx)) || (this.end ? dx : -dx) > Math.abs(dy))) {
        this.touch = { kind: 'tug', start: t.start, ...t.lens, onBody: true, free: true, moved: t.moved }
        return
      }
      if (this.mode === 'rest' && t.moved > 12 && Math.abs(dx) + Math.abs(dy) > (t.lens ? 18 : 10)) {
        // A finger that moves takes him out of whatever he is doing.
        this.interrupt(); this.talk.drop()
        this.mode = 'held'; t.u = this.u
      }
      if (this.mode !== 'held') return
      t.trail.push(this.trace(p))
      // Only the last stretch counts: steep enough upwards means "up with him", however far he has been rolled before.
      let way = 0, i = t.trail.length - 1
      while (i > 0 && way < 190) { way += dist(t.trail[i], t.trail[i - 1]); i-- }
      t.trail.splice(0, i)
      const rise = t.trail[0].y - p.y, side = Math.abs(p.x - t.trail[0].x), all = t.start.y - p.y
      const steep = all > 70 && rise > 96 && rise > side * 0.8, high = all > RISE && p.y < this.l.catchY
      if (t.onHim && (steep || high || (all > 70 && this.onStand(p)))) this.lift(t)
    } else if (t.kind === 'tug') this.tug(t, p)
    else if (t.moved > 12 && t.thing.place.at !== 'hand') this.pickUp(t.thing)
  }
  private follow(t: Touch & { kind: 'guest' }): void {
    const { l, guest } = this, want = t.u + (this.finger.x - t.start.x) / l.gap
    const u = want < 0 ? want * 0.18 : want > 4 ? 4 + (want - 4) * 0.18 : want, du = u - this.u
    if (Math.abs(du) > 0.02) this.heading = du > 0 ? 1 : -1
    this.rollTo(u)
    // Pulled upwards, he stretches before he lets go of the counter.
    const up = t.onHim ? clamp(t.start.y - this.finger.y - Math.abs(this.finger.x - t.start.x) * 0.8, 0, 96) : 0
    if (up > 8) { guest.anim.sy = 1 + up * 0.0024; guest.anim.sx = 1 - up * 0.0014 }
    guest.setFace(up > 30 ? 'wow' : 'joy')
  }
  /** A thumb that has slipped a little and now only lies there holds nobody: he rolls back, or on, and the touch begins anew. Who has him in hand in the middle of a roll may look at him as long as he likes. */
  private slipAway(t: Touch & { kind: 'guest' }): void {
    const nudged = Math.abs(this.u - this.end) < NUDGE
    if (!this.resting || (t.onHim && !nudged)) return
    if (nudged) this.heading = this.end ? 1 : -1
    this.speed = SLOW; this.mode = 'coast'
    void this.g.tween(this.guest.anim, { sx: 1, sy: 1 }, { d: 0.3, ease: 'elastic' })
  }
  private tug(t: Touch & { kind: 'tug' }, p: Pt): void {
    const { guest, g } = this, n = pointsTo(guest.pose, t.part, this.end), m = { x: p.x - t.start.x, y: p.y - t.start.y }, d = Math.hypot(m.x, m.y), out = m.x * n.x + m.y * n.y
    // Across or into the body is a push; only away from it peels something off. From well inside the body the way along the counter is a push, too, whatever he wears there.
    const along = (this.end ? -m.x : m.x) > 0.7 * d
    if (d > 18 && !t.free && (out < -0.75 * d || (t.onBody && (out < 0.7 * d || (t.deep && along))))) {
      const gc = guest.centre()
      this.interrupt(); this.talk.drop()
      this.touch = { kind: 'guest', start: p, u: this.u, moved: 20, trail: [this.trace(t.start), this.trace(p)], grab: { x: gc.x - p.x, y: gc.y - p.y }, onHim: true }
      this.mode = 'held'
      return
    }
    if (d < 60) {
      guest.focus = t.part
      guest.anim.lift = Math.max(0, out) * 0.5; guest.anim.tip = clamp((m.x * -n.y + m.y * n.x) * 0.25 * guest.pose.dir, -18, 18)
      return
    }
    g.sfx('firt'); guest.flash('wow', 0.4)
    const at = guest.thingPoint(t.part)
    this.interrupt(); guest.anim.lift = 0; guest.anim.tip = 0
    guest.strip(t.part); this.release(t.thing, at)
    this.fresh = this.fresh.filter(f => f !== t.thing)
    g.burst(at.x, at.y, { n: 6, shape: 'drop', colors: [P.syrup, P.caramel2], power: 240, size: 13, life: 0.5 })
    this.touch = { kind: 'thing', start: t.start, thing: t.thing, moved: 99 }
    this.pickUp(t.thing)
    this.updateSieve()
  }
  private pickUp(t: Thing): void {
    this.talk.drop()
    t.flying = 0; t.place = { at: 'hand' }; t.showHalo(true)
    t.sprite.stop(); t.sprite.sy = t.sprite.sx
    void t.sprite.to({ scale: this.l.k * 1.08, rot: 0 }, { d: 0.14 })
    this.front(); t.sprite.toFront()
  }

  private up(p: Pt, cancelled: boolean): void {
    const t = this.touch
    // Taken away by the system, or a thumb that gives way to another finger: neither a tap nor a decision. Only what hung from the finger drops right there.
    if (cancelled && !this.holding) return this.dropAll()
    this.touch = null
    if (!t) return
    // Also after a touch that led to nothing: help has to come back.
    this.hints.start()
    if (t.kind === 'other') return
    if (t.kind === 'thing') {
      if (t.thing.place.at === 'hand') return this.dropThing(t.thing, p)
      return this.tapThing(t.thing)
    }
    if (t.kind === 'tug') { this.guest.settle(0.2); return this.showOff(t.thing) }
    if (this.mode === 'air') return this.letGo(p)
    if (this.mode === 'rest') { if (t.lens) this.showOff(t.lens.thing); else if (t.onHim) { if (!t.early) this.tapGuest() } else this.touchScenery(p); return }
    if (this.mode !== 'held') return
    if (t.moved < 14) { this.mode = 'coast'; return }
    // He rolls on by himself to the end he was heading for.
    const a = t.trail[0]
    this.speed = clamp((dist(a, p) / this.l.gap / Math.max(0.05, this.now - a.t)) * 0.9, SLOW, FAST)
    this.mode = 'coast'
    void this.g.tween(this.guest.anim, { sx: 1, sy: 1 }, { d: 0.3, ease: 'elastic' })
  }
  private tapGuest(): void {
    const { worn } = this.guest
    // While something lies on the counter, a tapping child squashes it; only then a dressed guest shows off.
    if (!worn.length || this.lying.length) {
      this.interrupt(); this.talk.drop()
      this.heading = this.end ? -1 : 1; this.speed = 3.4; this.mode = 'coast'
      this.guest.setFace('joy')
      return
    }
    this.showOff(worn[this.nextGag++ % worn.length].thing as Thing)
  }
  private tapThing(t: Thing): void {
    if (t.place.at === 'shelf') {
      const i = this.freeSpot(t.sprite.x, t)
      if (i != null) { this.g.sfx('boing', { pitch: 1.3, vol: 0.6 }); void this.putOnSpot(t, i); this.updateSieve() }
      return
    }
    // Lying around, it sings a little.
    const base = { hat: 72, bow: 67, shoes: 64, moustache: 69, glasses: 76 }[t.id]
    ;[0, 4, 7].forEach((n, i) => this.g.note('marimba', base + n, { delay: i * 0.09, vol: 0.5 }))
    t.hop(); void t.sprite.wobble(14)
  }

  // ------------------------------------------------------------------ carrying a thing

  /** What would happen if the child let go now. The finger or the thing above it, whichever is nearer. */
  private aim(p: Pt): Aim {
    const { l, guest } = this, k = l.k, top = { x: p.x, y: p.y - FLOAT }, near = (q: Pt) => Math.min(dist(p, q), dist(top, q))
    const spots = l.spots.map((x, i) => ({ i, d: Math.hypot(p.x - x, Math.max(0, l.ground - 60 * k - p.y) * 0.5) })).filter(s => this.mode !== 'rest' || s.i !== this.end)
    const spot = spots.sort((a, b) => a.d - b.d)[0]
    if (this.mode === 'rest') {
      const parts = PARTS.map(part => ({ part, d: near(part === guest.pose.rest ? { x: guest.x, y: l.ground - 16 } : guest.partPoint(part, 24)) })).sort((a, b) => a.d - b.d)[0]
      if (parts.d < 88 * k && parts.d < spot.d) return { at: 'part', part: parts.part }
      if (guest.inside(p, 10) || guest.inside(top, 0)) return { at: 'part', part: parts.part }
    }
    // Until the shelf has come down everything stays on the counter: up there it would be lost.
    if (this.shelfReady && top.y < l.shelf.y + 26) return { at: 'shelf' }
    return { at: 'spot', i: spot.i }
  }
  private moveThings(dt: number): void {
    const { l, guest, mode } = this, k = l.k, R = (guest.pastry.round + guest.pastry.box[0] * 0.6) * k
    let aimed: Aim | null = null
    for (const t of this.things) {
      const s = t.sprite
      if (t.place.at === 'hand') {
        const f = Math.min(1, dt * 24), x = this.finger.x, y = this.finger.y - FLOAT - t.size.mid * k
        s.rot += (clamp((x - s.x) * 0.5, -22, 22) - s.rot) * Math.min(1, dt * 12)
        s.at(s.x + (x - s.x) * f, s.y + (y - s.y) * f)
        aimed = this.aim(this.finger)
      } else if (t.place.at !== 'worn' && !t.flying) {
        const h = this.home(t.place), dx = Math.abs(h.x - guest.x)
        s.at(h.x, h.y)
        // Under his belly there is only so much room.
        const room = t.place.at === 'spot' && dx < R && mode !== 'away' && mode !== 'air' ? clamp((R - Math.sqrt(R * R - dx * dx) + guest.up) / (t.size.h * k), 0.14, 1) : 1
        s.sy = h.scale * room; s.sx = h.scale * (1 + (1 - room) * 0.25)
      }
    }
    const key = aimed ? JSON.stringify(aimed) : ''
    if (key !== this.aimKey) { this.aimKey = key; this.perk(aimed) }
    if (aimed && this.mode === 'rest') guest.watch({ x: this.finger.x, y: this.finger.y - FLOAT })
    else if (this.mode === 'rest') guest.watch(null)
  }
  /** The print under the held thing glows, and the part that belongs to it perks up. */
  private perk(aim: Aim | null): void {
    const { guest, counter, g } = this
    const part = aim?.at === 'part' ? aim.part : aim?.at === 'spot' ? partAt(guest.pose, aim.i) : null
    const spot = aim?.at === 'spot' ? aim.i : aim?.at === 'part' ? (aim.part === guest.pose.rest ? this.end : counter.spotWith(aim.part)) : -1
    counter.glow(spot)
    // Without a print it stays his secret which part that will be.
    const known = part && (aim?.at === 'part' || counter.partOn(spot))
    if (this.act || this.mode !== 'rest') return
    if (!known) { guest.settle(0.15); return }
    guest.settle(0.05); guest.focus = part
    g.sfx('bubble', { pitch: 1 + PARTS.indexOf(part) * 0.12, vol: 0.5 })
    void g.tween(guest.anim, { push: 1 }, { d: 0.35, ease: 'elastic', delay: 0.06 })
  }
  private dropThing(t: Thing, p: Pt): void {
    const { g, guest, counter } = this, aim = this.aim(p)
    this.aimKey = ''; counter.glow(-1); guest.settle(0.2)
    if (aim.at === 'shelf') return void this.send(t, { at: 'shelf', slot: this.freeSlot(p.x) }, { height: 20, d: 0.25 })
    if (aim.at === 'spot') return void this.putOnSpot(t, aim.i, { height: 24, d: 0.24 })
    const { part } = aim
    if (part === guest.pose.rest) return this.slipUnder(t)
    const print = counter.spotWith(part)
    g.sfx('whoosh')
    if (print >= 0 && print !== this.end) {
      // The part knows its print: off it flies.
      void this.putOnSpot(t, print, { height: 130, d: 0.5, spin: 360 }).then(() => { g.sfx('ding'); g.fx.ring(this.l.spots[print], this.l.printY, 90, PART_COLOR[part], 0.5) })
      guest.focus = part
      const act = this.start()
      void act.to({ push: 1 }, 0.3, 'elastic').then(() => act.to({ push: 0 }, 0.3)).then(() => { if (this.act === act) this.act = null })
      this.hints.start(2.5, 'push')
      return
    }
    // No print, no idea: a shrug, and the thing lands just anywhere.
    const i = this.freeSpot(this.l.spots[2], t)
    if (i == null) return void this.send(t, { at: 'shelf', slot: this.freeSlot(p.x) })
    const act = this.start()
    g.sfx('hmm'); guest.flash('wow', 0.8)
    void (async () => { await act.to({ arms: 0.55, sy: 1.05, sx: 0.96 }, 0.16, 'back'); await act.wait(0.4); await act.to({ arms: 0, sy: 1, sx: 1 }, 0.2); if (this.act === act) this.act = null })()
    void this.putOnSpot(t, i, { height: 130, d: 0.55, spin: -200 }).then(() => t.sprite.wobble(20))
  }
  /** On the part he rests on: he hops, it slides under him. The rest follows from the thing lying where he rests. */
  private slipUnder(t: Thing): void {
    const act = this.start(), { g, guest } = this
    guest.flash('joy', 0.5)
    g.sfx('boing', { pitch: 1.2, vol: 0.7 })
    if (guest.syrup) guest.syrup.holds = true
    void (async () => {
      await act.to({ up: 84 * this.l.k, sy: 1.06, sx: 0.95 }, 0.17)
      await act.wait(0.08)
      await act.to({ up: 0 }, 0.14, 'in')
      guest.anim.sy = 0.8; guest.anim.sx = 1.14; void act.to({ sy: 1, sx: 1 }, 0.3, 'back')
      if (this.act === act) this.act = null
    })()
    void this.send(t, { at: 'spot', i: this.end }, { height: 6, d: 0.2, quiet: true })
  }

  // ------------------------------------------------------------------ up and away

  private lift(t: Touch & { kind: 'guest' }): void {
    const { guest, g } = this, c = guest.centre()
    this.mode = 'air'; this.run = null; guest.lean = 0
    t.grab = { x: c.x - this.finger.x, y: c.y - this.finger.y }
    guest.anim.sx = 0.9; guest.anim.sy = 1.14; void g.tween(guest.anim, { sx: 1, sy: 1 }, { d: 0.5, ease: 'elastic' })
    if (guest.syrup) { this.snapped(guest.syrup.x, guest.ground - 20); guest.syrup = null }
    this.swing.v = 0
    guest.setFace('wow'); g.sfx('slideUp', { vol: 0.7 })
    void g.tween(guest.anim, { arms: 0.75 }, { d: 0.3 })
  }
  private dangle(dt: number): void {
    const t = this.touch, { guest, l } = this
    if (t?.kind !== 'guest') return
    // He slips down until he hangs below the finger.
    const slip = Math.min(1, dt * 5), near = Math.min(1, dt * 20)
    t.grab.x -= t.grab.x * slip; t.grab.y += (30 * l.k - t.grab.y) * slip
    const c = guest.centre(), want = { x: this.finger.x + t.grab.x, y: this.finger.y + t.grab.y }, nx = c.x + (want.x - c.x) * near
    const vx = (nx - c.x) / Math.max(dt, 0.001), r = wrap(guest.angle)
    this.swing.v += ((clamp(vx * 0.03, -35, 35) - r) * 60 - this.swing.v * 6) * dt
    guest.angle += this.swing.v * dt
    guest.x = nx - guest.anim.dx
    guest.up = Math.max(0, guest.up + (c.y - want.y) * near)
    guest.kicking = 1
    for (const f of this.stand.couple) f.mood(want.y < l.catchY ? 'joy' : 'happy')
  }
  /** `p`: where the finger let go; null when it was no decision of the child, then he just falls back to his end. */
  private letGo(p: Pt | null): void {
    const { guest, l, g } = this, high = !!p && Math.min(p.y, guest.centre().y) < l.catchY
    guest.kicking = 0
    void g.tween(guest.anim, { arms: 0 }, { d: 0.25 })
    for (const f of this.stand.couple) f.mood(this.stand.hasSieve ? 'happy' : 'smile')
    if (!p) return this.fall(this.end)
    if (high && guest.worn.length) return this.leave()
    if (high) { this.talk.say('gag', linesOf(guest.who).bare); guest.flash('wow', 2.2, { blush: true }); g.sfx('boing'); void this.stand.group.wobble(2) }
    // Down he comes, onto the nearest spot, rather on top of something.
    const want = (guest.x - l.spots[0]) / l.gap, far = (i: number) => Math.abs(i - want) - (this.thingAt(i) ? 0.45 : 0)
    this.fall(high ? this.end : [0, 1, 2, 3, 4].sort((a, b) => far(a) - far(b))[0])
  }
  private fall(spot: number): void {
    const { guest, g } = this, from = { x: guest.x, up: guest.up, a: guest.angle }, turn = wrap(angleAt(guest.pose, spot) - from.a), q = { t: 0 }
    this.mode = 'fall'
    void g.tween(q, { t: 1 }, {
      d: clamp(Math.sqrt(from.up) * 0.022, 0.16, 0.5), ease: 'linear',
      onUpdate: () => { guest.x = from.x + (this.l.spots[spot] - from.x) * q.t; guest.up = from.up * (1 - q.t * q.t); guest.angle = from.a + turn * q.t },
    }).then(() => this.land(spot))
  }
  /** The screen has turned, or the touch was taken away: whatever the finger was holding is let go where it belongs. */
  private dropAll(): void {
    const t = this.touch
    this.touch = null
    if (!t) return
    if (t.kind === 'thing' && t.thing.place.at === 'hand') t.thing.place = this.shelfReady ? { at: 'shelf', slot: this.freeSlot(this.g.W / 2) } : { at: 'spot', i: this.freeSpot(this.g.W / 2, t.thing) ?? 2 }
    if (!this.act) this.guest.settle()
    if (this.mode === 'held') this.mode = 'coast'
    if (this.mode === 'air') this.letGo(null)
    this.hints.start()
  }
  /** He has come down on a spot from above: it squashes what lies there, and from the middle he rolls on. */
  private land(spot: number): void {
    const { guest, g } = this
    this.u = spot; guest.up = 0; guest.standAt(spot)
    this.run = spot === 0 || spot === 4 ? null : this.newRun(-1)
    this.comeDown(spot)
    guest.anim.sy = 0.72; guest.anim.sx = 1.22; void g.tween(guest.anim, { sy: 1, sx: 1 }, { d: 0.6, ease: 'elastic' })
    g.sfx('gum', { vol: 0.7 })
    if (spot === 0 || spot === 4) { this.speed = SLOW; this.mode = 'rest'; this.arrive(); return }
    this.speed = 3; this.mode = 'coast'
  }
  /** Off to the wedding: the threads snap, sugar puffs up, the couple clap. */
  private leave(): void {
    const { guest, g, stand } = this, seat = stand.guests.length, k0 = guest.k, c = guest.centre(), q = { t: 0 }, a0 = wrap(guest.angle)
    this.mode = 'away'; this.left = true; this.shelfReady = false
    stand.showSieve(false); this.counter.hideSprinkles()
    guest.setFace('joy'); guest.anim.arms = 1
    // At the wedding he is right as he is: the signs of missed wishes stay behind.
    for (const { part, thing } of guest.worn) if ((thing as Thing).forgetWish()) { const at = guest.thingPoint(part); g.burst(at.x, at.y, { n: 7, shape: ['dot', 'star'], colors: [PART_COLOR[(thing as Thing).wish!], '#fff'], power: 220, size: 13, life: 0.5 }) }
    g.sfx('tinn'); g.sfx('whoosh')
    const turn = -120 * seat, from = stand.turn
    void g.tween(q, { t: 1 }, {
      d: 0.6, ease: 'inOut',
      onUpdate: () => {
        stand.turn = from + (turn - from) * q.t
        const s = stand.seat(seat), to = stand.toStage(s), t = q.t
        guest.k = k0 + (s.k * stand.group.scale - k0) * t; guest.angle = a0 * (1 - t); guest.up = 0
        // `ground` is where his soles are; he flies in an arc.
        guest.x = c.x + (to.x - c.x) * t; guest.ground = c.y + 110 * k0 + (to.y - c.y - 110 * k0) * t - Math.sin(t * Math.PI) * 70
        guest.render(1 / 60)
      },
    }).then(() => {
      stand.welcome(guest)
      const p = stand.toStage({ x: stand.seat(seat).x, y: 0 })
      g.burst(p.x, p.y + 10, { n: 26, shape: 'dot', colors: ['#fff', '#fff7ea', P.cream], power: 330, gravity: -40, life: 1, size: 24 })
      g.sfx('lap'); g.sfx('alkis'); g.note('bell', 91, { vol: 0.4 })
      stand.clap()
      const granted = this.things.filter(t => t.granted).length
      this.done?.({ guest, gold: this.gold, granted })
    })
    for (const t of this.things) if (t.place.at !== 'worn') void t.sprite.to({ scale: 0, alpha: 0 }, { d: 0.25 }).then(() => t.remove())
    this.things = this.things.filter(t => t.place.at === 'worn')
    void this.shelf.raise()
  }
  /** The shop closes: everything on and around the counter goes, only the stand stays. */
  close(): void { this.surface.enabled = false; this.counter.wipe(); this.counter.hideSprinkles(); this.things = []; this.closed = true }
}
