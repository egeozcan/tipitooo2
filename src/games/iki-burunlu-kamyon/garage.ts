import { C, type Game, type Move, type Pt, type Sprite } from '../../kit'
import { Ceiling } from './ceiling'
import { shout, testDrive } from './drives'
import { Sleeper } from './hill'
import { foldX, type Layout, layout, midDoor, turned } from './layout'
import { L as SAY } from './lines'
import { can, KMAX, KMIN, type Memory, nextPuzzle, type Puzzle, solves, VEHICLES } from './logic'
import { Mirror } from './mirror'
import { ID } from './palette'
import { bell, cone, toolbox, tyres } from './props'
import { Real } from './real'
import { Rig } from './rig'
import { playRound } from './rounds'
import { outside, workshop } from './scenery'
import { Hang } from './troubles'
import { Usta } from './usta'
import { type Double, type Half, LEN, LOAD_NAMES, type VehicleId } from './vehicles'

/** What the shop remembers between visits. */
export interface Saved {
  level: number
  /** The highest level ever reached. */
  top: number
  /** Bells ever rung, customers ever served. */
  rings: number; served: number
  vehicles: VehicleId[]
  seen: Memory
  /** The two latest favourites, newest first. */
  favs: Double[]
}
const FRESH: Saved = { level: 1, top: 1, rings: 0, served: 0, vehicles: ['lorry'], seen: { lastSet: '', lastWin: null }, favs: [] }

/** 'free': the toy, nothing wanted. 'round': a customer waits. 'drive': a test drive, which any push of the mirror cuts short. 'busy': a moment in between. */
type Phase = 'free' | 'round' | 'drive' | 'busy' | 'over'
export type Wish = 'bell' | 'customer' | 'drum'

/** The workshop: everything that stands in it, what the child can do there, and what it suggests to do next. */
export class Garage {
  readonly saved: Saved
  readonly yard: Sprite
  readonly shutters: Sprite
  readonly hang: Hang
  readonly usta: Usta
  readonly rig: Rig
  readonly ceiling: Ceiling
  readonly mirror: Mirror
  readonly bell: Sprite
  readonly tyres: Sprite
  readonly customer: Sleeper
  readonly drum: Sleeper
  /** Where finished vehicles stand, in front of the wall. */
  readonly stand: Sprite
  private floor: Sprite
  private extras: Sprite[] = []
  private evening: Sprite
  private walls: Sprite
  /** Invisible: pushes the mirror from anywhere across the vehicle. */
  private band: Sprite
  phase: Phase = 'busy'
  /** The crank or the tyres are at work, or have only just finished. */
  private deaf = false
  private whirling = false
  private bellAgain = false
  private want: ((w: Wish) => void) | null = null
  private cut: (() => void) | null = null
  /** The very first "Bu yana! O yana!" is not cut short: both of them must have had their say. */
  whole = false
  /** How far a test drive is. 'soon': a push makes it hurry out. 'now': it is on its way out, and the mirror is the child's again. */
  leaving: '' | 'soon' | 'now' = ''
  /** "Aaa! İkizim varmış!", for as long as it takes. */
  shouted: Promise<void> = Promise.resolve()
  /** Nobody had ever rung the bell before this visit. */
  readonly firstVisit: boolean
  /** Somebody outside was fetched while a vehicle was still on its way: comes as soon as the garage is free. */
  private later: 'customer' | 'drum' | null = null
  /** Whom Tipi has called the child to since the drum cart parked. */
  private invited = { drum: false, customer: false }
  /** The mirror has been pushed since this vehicle came in. */
  private pushed = false
  /** Just arrived and not tried yet: this many more hints point at it. */
  private news = { crank: 0, tyres: 0 }
  /** Bells rung during this visit, and since the last customer left. */
  bells = 0
  sinceCustomer = 0
  /** Test drives with two drivers so far: the first two come with words, after that their horns say it all. */
  talks = 0
  pushes = 0
  /** Every vehicle rung during this visit, for the parade. */
  readonly rung: Double[] = []
  /** Finished vehicles that are still about. */
  private reals: Real[] = []
  puzzle: Puzzle | null = null
  misses = 0
  /** Set by the round: points at the unmet trouble, without giving the answer away. */
  nudge: (() => string | null) | null = null
  /** Set by the round: called whenever length, end or vehicle have changed. */
  onChange: (() => void) | null = null
  /** Cart and customer take turns in the hints. */
  private cartTurn = true
  private idle = 0
  /** Hands in a row that nobody followed: the pauses between them grow. */
  private unheeded = 0
  /** Hints since this try began. */
  private hints = 0
  /** In the free garage the hand points at the toy and at the visitors by turns: from one hint to the next, and never any other time. */
  private swapped = false
  /** What the last hint of the free garage was about. */
  private hinted: 'crank' | 'tyres' | 'called' | 'turn' | null = null
  /** Whom Tipi has just called the child to: the next hand points there as well. */
  private called: Sleeper | null = null
  private told = { bell: -9, noses: false, bottoms: false }
  private served0: number

  constructor(readonly g: Game) {
    const s = g.load<Saved>('shop', FRESH)
    this.saved = { ...FRESH, ...s }
    this.served0 = this.saved.served
    this.firstVisit = !this.saved.rings
    g.defs(`<clipPath id="${ID}-door"><rect class="${ID}-doorway"/></clipPath>`)
    g.background(g => outside(g, false))
    this.evening = g.add('', { layer: 'back', alpha: 0 })
    const walls = (this.walls = g.add('', { layer: 'back' }))
    this.yard = g.add(''); this.yard.el.setAttribute('clip-path', `url(#${ID}-door)`)
    this.customer = new Sleeper(g, 'customer', this.yard, () => this.wish('customer'), () => this.touched())
    this.drum = new Sleeper(g, 'drum', this.yard, () => this.wish('drum'), () => this.touched())
    this.shutters = g.add(''); this.shutters.el.setAttribute('clip-path', `url(#${ID}-door)`)
    this.hang = new Hang(this)
    this.usta = new Usta(g, () => this.askUsta())
    this.floor = g.add('', { inert: true })
    for (const [art, x, y, rattle] of [[toolbox, 205, 1105, 'can'], [cone, 500, 1120, 'boing']] as const) {
      const s = g.add(art, { hitRect: [-90, -76, 180, 146] })
      g.onLayout(() => { s.at(x, y); s.visible = g.portrait })
      g.tap(s, () => { this.touched(); void s.hop(26); void s.wobble(6); g.sfx(rattle, { pitch: 1.4, vol: 0.5 }) })
      this.extras.push(s)
    }
    const band = (this.band = g.add(''))
    this.stand = g.add('', { inert: true })
    this.rig = new Rig(g)
    this.ceiling = new Ceiling(g, this.rig)
    this.mirror = new Mirror(g)
    this.mirror.crank.el.before(this.rig.front.el)
    this.tyres = g.add(tyres(), { hitRect: [-60, -64, 120, 128] })
    this.tyres.visible = false
    this.bell = g.add(bell(), { hit: 64 })
    let was = this.L
    g.onLayout(() => {
      if (this.phase === 'over') return
      const L = this.L, { x0, x1, y0, y1 } = L.door, r = g.root.ownerDocument.querySelector(`.${ID}-doorway`)!
      for (const [k, v] of Object.entries({ x: x0, y: y0, width: x1 - x0, height: y1 - y0 })) r.setAttribute(k, String(v))
      this.evening.draw(outside(g, true)); walls.draw(workshop(g))
      this.bell.at(L.bell.x, L.bell.y); this.bell.scale = L.bell.s; this.bell.setHit(L.bell.r / L.bell.s)
      this.tyres.stop().at(L.tyres.x, L.tyres.y)
      band.setHit([g.view.x, L.band[0], g.view.w, L.band[1] - L.band[0]])
      this.rig.place(); this.follow()
      if (L !== was) { this.reals = this.reals.filter(r => !r.gone); this.reals.forEach(r => r.turn(turned(was, L))) }
      was = L
    })
    this.controls(band)
    g.tick(dt => this.watch(dt))
    g.hintAfter = Infinity
    g.nextMove(() => this.move())
    g.onHelp(() => { this.idle = 0; this.help(); return true })
  }
  get L(): Layout { return layout(this.g) }
  save(): void { this.g.save('shop', this.saved) }
  underVehicle(s: Sprite): void { s.moveTo(this.floor) }
  /** Parked cars stand before the vehicle, but never cover grip, crank or bell. */
  beforeMirror(s: Sprite): void { this.mirror.post.el.before(s.el) }
  dusk(on: boolean): void { void this.evening.to({ alpha: on ? 1 : 0 }, { d: 0.7 }) }
  get slack(): number { return (this.puzzle?.sheet || this.misses ? 0.12 : 0.08) + (this.g.portrait ? 0.01 : 0) }
  get canPlay(): boolean { return this.phase === 'free' || this.phase === 'round' }
  /** The drum ends the free play. Neither voice nor hand points at it before every kind of trouble has been met once: door, gap, nap and cats. */
  private get partyTime(): boolean { return this.saved.served >= 4 }

  // ------------------------------------------------------------ the story of a visit

  /** Opens the shop and lets the child play until the drum cart has been fetched. */
  async run(): Promise<void> {
    const { g, rig, saved } = this, fav = saved.favs[0]
    g.progress(0, 7)
    if (saved.rings) void this.mirror.dropCrank(true)
    if (saved.served) this.showTyres(true)
    if (fav) rig.show(fav, fav.k, fav.load)
    else rig.show({ id: 'lorry', end: 'nose' }, 0.9, g.rnd.pick(LOAD_NAMES))
    this.follow()
    // A favourite that has wheels on top as well comes with the mirror that gave it those.
    if (fav?.sky) { this.ceiling.on = true; void this.ceiling.down() }
    void g.instruct(fav ? SAY.tipi.favourite : SAY.tipi.push)
    if (fav) { void g.instruct(SAY.tipi.push, { silent: true }); g.after(0.25, () => rig.thump()) }
    if (saved.rings >= 2) g.after(1.2, () => void this.nextCustomer())
    g.after(1, () => { if (!this.pushed && this.phase === 'free' && !g.input.busy) void g.showHint() })
    for (;;) {
      this.phase = 'free'; this.idle = 0; this.swapped = false; this.hinted = this.called = null
      const w = await this.next()
      if (w === 'drum') break
      if (w === 'customer') { await playRound(this); this.sinceCustomer = 0; this.cartTurn = !this.cartTurn; this.newcomers() } else await this.tryOut()
    }
    this.phase = 'over'
  }
  /** Clears the floor for the parade. */
  close(): void {
    for (const s of [...this.extras, this.yard, this.shutters, this.hang.s, this.usta.s, this.floor, this.band, this.stand, this.rig.root, this.rig.front, this.tyres, this.bell, this.customer.s, this.drum.s]) s.remove()
    this.mirror.remove(); this.ceiling.remove()
    this.evening.remove(); this.walls.remove()
  }
  next(): Promise<Wish> {
    return new Promise(r => {
      this.want = r
      const w = this.later
      this.later = null
      // Unless the mirror has been pushed since, and everybody out there is asleep again.
      if (w && this[w].waiting) this.wish(w)
    })
  }
  /** Hands the child's wish to whoever waits for it, once. */
  private wish(w: Wish): boolean {
    // Whoever is fetched during a test drive has precedence over it.
    if (w !== 'bell' && !this.canPlay) { this.later = w; if (this.phase === 'drive' && !this.whole) this.callBack(); return false }
    if (!this.want || !this.canPlay || (w !== 'bell' && this.phase !== 'free')) return false
    const f = this.want
    this.want = null; this.phase = 'busy'; this.slide.on = false
    f(w)
    return true
  }
  /** Cuts a test drive short. */
  private callBack(): void { this.cut?.(); this.cut = null }
  /** A bell with no customer: a test drive, and straight back to the toy. */
  private async tryOut(): Promise<void> {
    const real = await this.ring(real => shout(this, real))
    this.sinceCustomer++; this.whole = false; this.leaving = ''
    this.phase = 'drive'
    let on = true
    const cut = new Promise<void>(r => { this.cut = r })
    await Promise.race([testDrive(this, real, () => on, cut), cut])
    const cutShort = this.cut === null
    this.cut = null
    // Whoever is on his way out goes on, behind the next one's back. Everybody else makes room at once.
    if (cutShort && !this.leaving) { on = false; void real.root.to({ alpha: 0, scale: real.root.scale * 0.7, y: real.root.y - 60 }, { d: 0.2 }).then(() => real.remove()); void this.usta.home(0.3) }
    await this.back(cutShort)
    this.newcomers()
  }
  /** ÇANG, POF! The picture turns real. `pof` is called in that very moment, a little before it has landed. */
  async ring(pof?: (real: Real) => void): Promise<Real> {
    const { g, rig, mirror, L } = this, x = rig.foldX
    this.slide.on = false
    this.bells++; this.saved.rings++; this.save()
    g.progress(Math.min(6, this.bells), 7)
    this.strike(); g.sfx('can')
    void mirror.post.shake(7); void mirror.grip.squash(0.2)
    await g.wait(0.1)
    const d: Double = { ...rig.half, k: rig.k, load: rig.load, ...(this.ceiling.on && { sky: true }) }
    this.rung.push(d)
    const real = new Real(g, d, { x, y: L.gy, scale: L.S, parent: this.stand })
    this.reals.push(real)
    rig.visible = false
    void mirror.fly(); void this.ceiling.up(); mirror.cover(rig.veiled = false)
    g.sfx('pop', { pitch: 0.5 }); g.sfx('magic', { vol: 0.7 })
    g.fx.ring(x, L.gy - 110 * L.S, 240 * L.S, '#fffdf7', 0.5)
    g.burst(x, L.gy - 130 * L.S, { n: 26, shape: ['star', 'paper'], power: 560 })
    void real.root.hop(40 * 1.2, 0.42); void real.root.squash(-0.16)
    real.face([{ mood: 'wow' }, { mood: 'wow' }])
    pof?.(real)
    await g.wait(0.42)
    real.dust(); g.sfx('thud', { pitch: 1.2, vol: 0.7 })
    return real
  }
  /** The same half stands in the garage again, mirror where it was. */
  async back(quick = false): Promise<void> {
    const { rig, mirror } = this
    rig.settle(); rig.rebuild(); this.follow()
    if (this.ceiling.on) void this.ceiling.down()
    if (quick) { rig.visible = true; rig.thump(); await mirror.land(0.14); return }
    const a = rig.arrive(0.45)
    await this.g.wait(0.16)
    await mirror.land(0.26)
    rig.glass()
    await a
  }
  /** Crank, customer, drum cart: new things come in one at a time, when there is time to look at them. */
  private newcomers(): void {
    const { g, saved } = this
    if (!this.mirror.hasCrank) {
      void this.mirror.dropCrank().then(() => { g.sfx('can', { pitch: 1.5, vol: 0.7 }); void this.mirror.crank.pop(1.3); this.news.crank = 2; void g.instruct(SAY.tipi.crank) })
      return
    }
    if (this.bells >= 6 && !this.drum.here) void this.drum.come()
    if (saved.rings >= 2 && !this.customer.here) void this.nextCustomer()
  }
  /** Tipi calls the child to somebody outside, and the next hand will mean the same. */
  private call(who: Sleeper, line: string): void {
    this.called = who; this.hinted = null
    this.unveil(who)
    void this.g.instruct(line)
  }
  /** A tractor on two decks is so tall that it hides the hill behind it: nobody is pointed at whom the child cannot see, so the ceiling mirror goes up. */
  private unveil(who: Sleeper): void {
    const { L, rig, ceiling } = this
    if (!ceiling.on || rig.sky == null || L.gy + 2 * rig.sky * L.S > who.s.y || who.s.x - 50 > L.ox + 2 * rig.k * LEN * L.S) return
    ceiling.on = false; void ceiling.up()
  }
  /** Once cart and customer are parked and nobody is talking, Tipi calls to the drum, if it is party time, and until then to the customer. Each of the two only once in a visit. */
  private invite(): void {
    const { drum, customer, partyTime } = this
    if (this.invited[partyTime ? 'drum' : 'customer'] || this.phase !== 'free' || !drum.ready || this.g.isTalking || customer.waiting || !customer.ready && (customer.here || !partyTime)) return
    this.invited[partyTime ? 'drum' : 'customer'] = true
    if (partyTime) this.call(drum, SAY.tipi.drum); else this.call(customer, SAY.tipi.customer)
  }
  private async nextCustomer(): Promise<void> {
    const p = (this.coming = nextPuzzle(this.g.rnd, this.saved.level, this.saved.top, this.saved.seen, 0.08, this.saved.level >= 8 && this.served0 % 2 === (this.saved.served + 1) % 2))
    await this.customer.come(p.start.id, this.g.rnd.pick(LOAD_NAMES))
    if (!this.saved.served && this.phase === 'free' && !this.g.isTalking && !this.customer.waiting) this.call(this.customer, SAY.tipi.customer)
  }
  /** What the customer out there has on his mind. */
  coming: (Puzzle & { set: string }) | null = null
  showTyres(quiet = false): void {
    const { g, tyres } = this
    if (tyres.visible) return
    tyres.visible = true
    if (quiet) return
    const L = this.L
    tyres.at(L.tyres.x - 260, L.tyres.y); tyres.rot = -300
    void tyres.to({ rot: 0 }, { d: 0.6 })
    void tyres.leap(L.tyres.x, L.tyres.y, { d: 0.6, height: 130 }).then(() => { this.news.tyres = 2; g.sfx('boing'); void g.instruct(SAY.tipi.tyres) })
  }

  // ------------------------------------------------------------ touch

  /** Every touch of the child ends the wait for the next hint. */
  touched(): void { this.idle = this.unheeded = 0 }
  follow(nudge = 0): void { this.mirror.place(this.rig.foldX, nudge); this.ceiling.place() }
  /** The push that is going on. A bell rung meanwhile with another finger ends it. A finger that is down too early is not lost: it takes hold as soon as the mirror can be pushed. */
  private slide = { on: false, /** It came down while nothing could be pushed: it may call a vehicle back from its test drive. */ cuts: false, /** Where the finger and the mirror were when it took hold. */ x0: 0, k0: 0, moved: false, stop: false, /** When the mirror last groaned because it cannot be pushed yet. */ groan: -9 }
  private controls(band: Sprite): void {
    const { g, mirror } = this
    const slide = this.slide
    let whistle: ReturnType<Game['steady']> | null = null, quiet = 0, squeak = 0
    const begin = () => {
      this.touched()
      slide.moved = slide.stop = false
      slide.cuts = !this.canPlay; slide.on = this.canPlay
      slide.x0 = 0; slide.k0 = this.rig.k
      return slide.on
    }
    /** From here on the finger moves the mirror, wherever it came down and whatever it has done so far. */
    const hold = (at: number) => {
      whistle?.stop(); whistle = null
      slide.on = true; slide.cuts = slide.moved = slide.stop = false
      slide.x0 = at; slide.k0 = this.rig.k
      g.sfx('grab'); void mirror.grip.squash(0.14)
    }
    /** The mirror stands there, but it is not its turn yet: it gives a little and squeaks. */
    const groan = () => {
      if (!mirror.stands || g.clock.now - slide.groan < 0.4) return
      slide.groan = g.clock.now
      void mirror.grip.wobble(7); g.sfx('squeak', { pitch: 0.9, vol: 0.3 })
    }
    const moveBy = (at: number) => {
      const L = this.L, unit = LEN * L.S
      if (!slide.on) {
        if (this.canPlay) hold(at)
        else if (this.phase === 'drive' && !this.whole && this.cut && slide.cuts) {
          // A push, not a poke, calls the vehicle back from its drive, and goes on from where the mirror comes down.
          if (Math.abs(at - slide.x0) < 18) return
          this.callBack(); hold(at)
        } else { slide.x0 = at; groan(); return }
      }
      this.touched()
      const dx = at - slide.x0
      const raw = slide.k0 + dx / unit, k = Math.min(KMAX, Math.max(KMIN, raw)), before = this.rig.k
      if (!slide.moved && Math.abs(dx) < 5) return
      if (!slide.moved) { this.nodOff(); slide.moved = this.pushed = true; whistle = g.steady({ wave: 'triangle', pitch: 330, vol: 0.001 }) }
      this.rig.setK(k)
      const over = (raw - k) * unit
      if (over && !slide.stop) { slide.stop = true; g.note('bass', 45, { vol: 0.5 }); g.sfx('knock', { pitch: 0.7, vol: 0.6 }) } else if (!over) slide.stop = false
      this.follow(Math.sign(over) * 25 * (1 - Math.exp(-Math.abs(over) / 50)))
      const t = (k - KMIN) / (KMAX - KMIN), speed = Math.abs(k - before)
      whistle?.set({ pitch: 330 * 4 ** t, vol: speed > 0.0005 ? 0.075 : 0 }); quiet = 0.1
      squeak += speed
      if (squeak > 0.16) { squeak = 0; g.sfx('squeak', { pitch: 0.55 + g.rnd.float(0, 0.12), vol: 0.3 }) }
      if (k < 0.4 && !this.told.noses && this.rig.half.end === 'nose' && this.rig.drivers() === 2 && this.phase === 'free' && !g.isTalking) { this.told.noses = true; void g.say(SAY.tipi.noses) }
      if (Math.abs(k - before) > 0.0001) this.onChange?.()
    }
    const end = () => {
      whistle?.stop(); whistle = null
      if (!slide.on) return
      slide.on = false
      if (Math.abs(mirror.x - mirror.post.x) > 1) { const n = { v: mirror.post.x - mirror.x }; void g.tween(n, { v: 0 }, { d: 0.5, ease: 'elastic', onUpdate: () => { if (!slide.on && this.canPlay) this.follow(n.v) } }) }
      if (slide.moved && !this.saved.rings) this.tellBell()
    }
    g.tick(dt => { if (whistle && (quiet -= dt) < 0) whistle.set({ vol: 0 }) })

    // The grip, and a broad invisible band across the whole vehicle: both push relative to where the finger landed.
    let gx = 0
    g.drag(mirror.grip, { home: false, lift: 1.06, keep: true, quiet: true, front: false,
      onGrab: () => { gx = mirror.grip.x; if (begin()) { g.sfx('grab'); void mirror.grip.squash(0.14) } else groan() },
      limit: p => { moveBy(p.x - gx); return { x: mirror.grip.x, y: mirror.grip.y } },
      onEnd: () => { mirror.grip.scale = 1; end() } })
    g.tap(mirror.grip, () => { if (this.canPlay && !slide.moved) void this.roll() })
    g.drag(band, { home: false, lift: 1, keep: true, quiet: true, front: false,
      onGrab: p => { begin(); this.poke(p) },
      limit: p => { moveBy(p.x); return { x: 0, y: 0 } }, onEnd: end })

    g.tap(mirror.crank, () => this.crankIt())
    g.tap(this.tyres, () => this.swapIt())
    g.tap(this.bell, () => this.ringIt())
  }
  /** Tapping the grip rolls the mirror a little way towards the middle. */
  private async roll(): Promise<void> {
    const mid = foldX(this.L, 0.62), dir = Math.sign(mid - this.mirror.x) || -1, from = this.rig.k, to = from + (dir * 40) / (LEN * this.L.S), o = { k: from }
    this.pushed = true; this.nodOff()
    this.g.sfx('squeak', { pitch: 0.6, vol: 0.4 })
    await this.g.tween(o, { k: to }, { d: 0.35, ease: 'inOut', onUpdate: () => { if (this.canPlay && !this.g.input.busy) { this.rig.setK(o.k); this.follow() } } })
    this.onChange?.()
    if (!this.saved.rings) this.tellBell()
  }
  /** Whoever was woken outside goes back to sleep: the mirror moves again. */
  private nodOff(): void { this.customer.sleep(); this.drum.sleep() }
  /** A finger on the broad band across the picture: whatever stands there answers, in the order in which it can be seen, and the bare floor with a ring. */
  private poke(p: Pt): void {
    const { g, rig, mirror, usta: { s: her } } = this
    if (mirror.covered && p.x > mirror.x && p.y < this.L.gy + 10) { void mirror.sheet.squash(0.05); void mirror.sheet.wobble(1.5); g.sfx('rustle', { pitch: 0.7 }); return }
    const part = rig.stands ? rig.partAt(p) : null
    if (part) return rig.poke(part)
    this.reals = this.reals.filter(r => !r.gone)
    if (this.reals.some(r => r.touch(p))) return
    if (Math.abs(p.x - her.x) < 64 * her.sy && p.y < her.y + 8 && p.y > her.y - 300 * her.sy) return this.askUsta()
    g.fx.ring(p.x, p.y, 46, C.snow, 0.35); g.sfx('toy', { pitch: 0.8 + g.rnd.float(0, 0.5), vol: 0.5 })
  }
  private askUsta(): void {
    this.touched()
    this.usta.look(this.puzzle ? 'up' : 'bell'); void this.usta.s.squash(-0.03); this.g.sfx('tap', { pitch: 0.5 })
  }
  private tellBell(): void {
    void this.bell.hop(26)
    if (this.g.isTalking || this.g.clock.now - this.told.bell < 6) return
    this.told.bell = this.g.clock.now
    void this.g.instruct(SAY.tipi.bell)
  }
  private crankIt(): void {
    const { g, mirror } = this
    this.touched()
    void mirror.crank.squash(0.16); g.sfx('zip', { pitch: 0.8 })
    if (this.deaf || !this.canPlay) return
    this.news.crank = 0
    mirror.crank.rot = 0
    void mirror.crank.to({ rot: 720 }, { d: 0.6 }).then(() => { mirror.crank.rot = 0 })
    g.noise({ from: 500, to: 2600, dur: 0.42, vol: 0.16, q: 3 })
    void this.turnOver(this.rig.whirl(), () => {
      if (this.told.bottoms || this.rig.half.end !== 'tail' || this.phase !== 'free') return
      this.told.bottoms = true
      void g.say(SAY.tipi.bottoms)
    })
  }
  private swapIt(): void {
    const { g, rig } = this
    this.touched()
    void this.tyres.squash(0.22); g.sfx('boing')
    if (this.deaf || !this.canPlay) return
    this.news.tyres = 0
    const list = VEHICLES.filter(v => this.saved.vehicles.includes(v) || v === rig.half.id), id = list[(list.indexOf(rig.half.id) + 1) % list.length]
    this.ceiling.fit(id)
    void this.turnOver(rig.swap(id, g.rnd.pick(LOAD_NAMES)))
  }
  /** Crank and tyres stay deaf until 0.4 s after the landing, so that mashing shows every result for a moment. */
  private async turnOver(act: Promise<void>, then?: () => void): Promise<void> {
    this.deaf = this.whirling = true
    await act
    this.whirling = false
    this.onChange?.(); then?.()
    if (this.bellAgain) { this.bellAgain = false; this.ringIt() }
    await this.g.wait(0.4)
    this.deaf = false
  }
  private strike(): void {
    const dome = this.bell.$('.dome'), v = { r: 11 }
    void this.bell.squash(0.2)
    void this.g.tween(v, { r: 0 }, { d: 0.9, ease: 'elastic', onUpdate: () => dome?.setAttribute('transform', `rotate(${v.r.toFixed(1)} 0 30)`) })
    this.g.fx.ring(this.bell.x, this.bell.y - 10, 100, '#ffe066', 0.4)
  }
  private ringIt(): void {
    this.touched()
    if (this.whirling) { this.bellAgain = true; return }
    if (!this.wish('bell')) { void this.bell.squash(0.12); this.g.sfx('ding', { pitch: 0.7, vol: 0.5 }) }
  }
  /** The hoist's secret: a second mirror from above. Not while somebody is waiting. */
  onHoist(): void {
    if (this.phase !== 'free') return
    this.ceiling.on = !this.ceiling.on
    this.usta.look('up')
    void (this.ceiling.on ? this.ceiling.down() : this.ceiling.up())
  }

  // ------------------------------------------------------------ what next?

  private slideTo(k: number): Move { const L = this.L; return { drag: [this.mirror.grip, { x: foldX(L, k), y: L.grip }] } }
  /** The next step towards solving the puzzle: another vehicle, the other end, another length, or the bell. */
  private step(p: Puzzle): Move {
    const { rig, slack } = this, h = rig.half, ts = p.troubles
    if (solves(h, rig.k, ts, slack * 0.9)) return { tap: this.bell }
    const k = can(h, ts, slack * 0.9, rig.k)
    if (k != null) return this.slideTo(k)
    return can({ id: h.id, end: h.end === 'nose' ? 'tail' : 'nose' }, ts, slack * 0.9) != null ? { tap: this.mirror.crank } : { tap: this.tyres }
  }
  /** In the free garage the suggestions alternate between the toy and whoever dozes outside. */
  private suggest(): Move | null {
    const { mirror, customer, drum, partyTime } = this
    // Somebody is awake and waits for the second tap. Until it counts there is nothing to do: a push of the mirror would only send them back to sleep.
    if (customer.waiting || drum.waiting && (partyTime || !customer.here || !drum.ready)) { const s = customer.waiting ? customer : drum; return s.ready ? { tap: s.s } : null }
    if (this.called?.ready) return { tap: this.called.s }
    if (this.news.crank) return { tap: mirror.crank }
    if (this.news.tyres) return { tap: this.tyres }
    const visitors = (this.sinceCustomer >= 1) !== this.swapped
    if (visitors) {
      if (drum.ready && partyTime && (this.cartTurn || !customer.here)) return { tap: drum.s }
      if (customer.ready) return { tap: customer.s }
      if (drum.ready && !customer.here) return { tap: drum.s }
    }
    // While a customer is still rolling in, there is always the mirror.
    if (!this.pushed || (visitors && customer.here)) return this.slideTo(this.rig.k > 0.6 ? 0.36 : 0.84)
    return { tap: this.bell }
  }
  private move(): Move | null {
    // The vehicle is as good as out of the door: a push brings the mirror down at once.
    if (this.phase === 'drive' && this.leaving === 'now' && this.cut && !this.g.input.frozen) { const L = this.L, { k } = this.rig; return { drag: [{ x: foldX(L, k), y: L.grip }, { x: foldX(L, k > 0.6 ? 0.36 : 0.84), y: L.grip }] } }
    if (!this.canPlay || this.deaf || this.g.input.frozen) return null
    return this.phase === 'round' && this.puzzle ? this.step(this.puzzle) : this.suggest()
  }
  /** Shows the hand and says what it is doing. In a fresh round it only points at the trouble first: once while everything is new, later twice. True if there was a hand. */
  private help(): boolean {
    if (!this.move()) return false
    if (this.phase === 'round' && !this.misses && this.hints < (this.saved.level <= 3 ? 1 : 2)) {
      const line = this.nudge?.()
      this.hints++
      if (line) void this.g.instruct(line)
      return false
    }
    const { customer, drum, news } = this
    // The last hint stands until now, so that the hand and the next move are always the same thing.
    if (this.phase === 'free') { if (this.hinted === 'called') this.called = null; else if (this.hinted === 'turn') this.swapped = !this.swapped; else if (this.hinted) news[this.hinted] = Math.max(0, news[this.hinted] - 1) }
    const m = this.move()!, t = 'tap' in m ? m.tap : null, awake = t === customer.s ? customer.waiting : t === drum.s && drum.waiting
    const line = t === this.bell ? SAY.tipi.bell : t === this.mirror.crank ? SAY.tipi.crank : t === this.tyres ? SAY.tipi.tyres : t === customer.s ? (awake ? SAY.tipi.again : SAY.tipi.customer) : t === drum.s ? SAY.tipi.drum : null
    if (t === drum.s || t === customer.s) this.unveil(t === drum.s ? drum : customer)
    if (awake) (t === drum.s ? drum : customer).call()
    this.hinted = awake ? null : t === this.called?.s ? 'called' : t === this.mirror.crank && news.crank ? 'crank' : t === this.tyres && news.tyres ? 'tyres' : 'turn'
    void this.g.showHint()
    void this.g.instruct(line ?? (this.phase === 'round' ? this.nudge?.() : null) ?? SAY.tipi.push)
    this.hints++
    return true
  }
  /** The wait for a hint: long while a fresh puzzle deserves a thought, short once the hand leads the way. */
  private watch(dt: number): void {
    if (this.phase === 'over') return
    this.invite()
    if (!this.move() || this.g.input.busy) { this.idle = 0; return }
    this.idle += dt
    const led = this.phase === 'round' && this.misses >= 2, waiting = this.phase === 'free' && (this.customer.waiting || this.drum.waiting)
    if (this.idle > (led ? (this.ledOnce ? 2.2 : 0.5) : this.phase === 'round' ? 8 : waiting ? 3 : 6.5)) { this.ledOnce = true; this.idle = this.help() ? -3 * Math.min(4, ++this.unheeded) : 0 }
  }
  private ledOnce = false
  /** A new vehicle stands at the mirror. */
  fresh(h: Half, k: number, load: Double['load']): void { this.rig.show(h, k, load); this.pushed = false; this.hints = 0; this.ledOnce = false; this.follow() }
  newTry(): void { this.hints = 0; this.ledOnce = false }

  // ------------------------------------------------------------ ways out of the door

  /** Out through the big door, sideways. From there on the walls are in front of it. */
  async goOut(real: Real, sec?: number, alive?: () => boolean): Promise<boolean> {
    const L = this.L
    real.edgeOn()
    const to = { x: midDoor(L), y: L.yard, scale: 0.68 * L.S }, ok = await (real.d.sky ? real.tumble(to, 4, alive) : real.crab(to, { sec, alive }))
    if (ok && !real.gone) real.root.moveTo(this.yard)
    return ok
  }
  /** On up the hill until it is a dot. Nobody waits for it. */
  async away(real: Real): Promise<void> {
    const d = this.L.door, x = this.g.pos(400, midDoor(this.L)), x2 = this.g.pos(300, midDoor(this.L)), top = this.g.pos(262, 384)
    const half = { x, y: (this.L.yard + top) / 2 + 8, scale: real.root.scale * 0.5 }
    await (real.d.sky ? real.tumble(half, 2) : real.crab(half, { sec: 0.9 }))
    if (real.gone) return
    void real.root.to({ alpha: 0 }, { d: 0.35, delay: 0.3 })
    await real.crab({ x: x2, y: Math.max(top, d.y0 + 60), scale: real.root.scale * 0.35 }, { sec: 0.6 })
    real.remove()
  }
  /** Backwards, in again, to its old place. */
  async comeBack(real: Real): Promise<void> {
    const L = this.L
    real.root.moveTo(this.stand)
    await real.crab({ x: this.rig.foldX, y: L.gy, scale: L.S }, { sec: 0.4 })
  }
}
