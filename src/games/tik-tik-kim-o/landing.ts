import { type Game, type Move, type Pt, type Sprite } from '../../kit'
import { bandStep, bumpSound, doorSound, Groove, HUM, pifSound } from './band'
import { BumpRow } from './bumps'
import type { Who } from './cast'
import { Door, irisOf, THEIRS } from './door'
import type { Floor, House } from './house'
import { landingPlan, type LandingPlan } from './layout'
import { L } from './lines'
import { Neighbour } from './neighbour'
import { knockPad, type Pad } from './pad'
import { P } from './palette'
import { Basket, Bell, Hatch, Slipper } from './props'
import { echo, pattern, read, same, seconds, steps, TOP_STEP, type Gap, type Rhythm } from './rhythm'
import { doorOutline, landing as landingArt, mat as matArt, stairs, type DoorKind, type Paper } from './scenery'

/** Who lives where on the way up. */
export interface Visit { who: Who; kind: DoorKind; color: string; paper: Paper; round: number }
/** What the building remembers while the child climbs. */
export interface Memory {
  /** Rung of the copying ladder, 1–8. It moves at every door and is saved. */
  step: number
  /** The step of the last door that was played: it decides how the party is judged. */
  lastStep: number
  firstVisit: boolean
  /** Raw waits of last session's secret knock. */
  secret: number[] | null
  said: Set<string>
  /** The child has found out that taps play along with a dance. */
  drums: boolean
  saveStep: () => void
}

/** Silence that ends a knock. */
const DONE = 1.0
/** After the last bump the door listens a moment longer: one more knock would be one too many. */
const QUIET = 0.45
const MASH = 8
/** In a first demo the long waits are cut a little shorter from here on: six to eight knocks are a lot to sit through. */
const LONGEST = 2.55
/** A slower demo takes no longer than this, unless the knock itself does. */
const SLOWEST = 2.7
/** After a miss the child is on again in about this time: the gag gets what the slower demo leaves of it. */
const BACK_ON = 4.35
/** A child who knocks along is a little late: just after the last bump that was not yet the answer. */
const LATE = 0.2
/** Between a neighbour's turn and the first bump. */
const LEAD = 0.3
/** A door that is being rescued waits so long for a knock, then it opens by itself. */
const MERCY = 12
/** The door is ajar before anybody comes out of it. */
const AJAR = 0.06
/** Seconds without a move: a first hint, Tipi's advice, and then it happens by itself. */
const HINTS = [5, 11, 25]

/**
 * theirs: a neighbour knocks, answers or fools about, touches are only heard softly · listen: free knocking ·
 * copy: bump by bump · rescue: the fist helps, any knock opens · dance: the door is open, knocks are drum beats
 */
type Mode = 'theirs' | 'listen' | 'copy' | 'rescue' | 'dance'
const ENTRANCES = ['burst', 'below', 'side', 'spin', 'flip'] as const

/** One landing of the stairwell: a door that is knocked open, as often as the child likes, until the ball goes up. */
export class Landing implements Floor {
  readonly root: Sprite
  private plan: LandingPlan
  private back: Sprite
  private mat: Sprite
  private inside: SVGElement
  private front: Sprite
  private rail: Sprite
  private door: Door
  private gold: BumpRow | null = null
  private pad: Pad
  private bell: Bell
  private basket: Basket
  private slipper: Slipper
  private hatch: Hatch | null = null
  private guy: Neighbour | null = null
  private paper

  private mode: Mode = 'listen'
  private left = false
  /** Every new scene gets a number; a scene that finds a newer one stops. */
  private scene = 0
  private groove: Groove | null = null
  private next: Floor | null = null
  private done: () => void = () => {}
  private offTick: () => void
  private offSurface: () => void

  /** Moments of the child's knocks: in this try, or while the door listens. */
  private knocks: number[] = []
  private lastTouch = -9
  private idle = 0
  private hints = 0
  /** Taps on the ball where it wants to be pushed. */
  private pokes = 0
  private opened = false
  private dances = 0
  private danceTaps = 0
  private barTaps = 0

  private gaps: Gap[] = []
  private step = 1
  private tries = 0
  private popped = 0
  private extras = 0
  private crooked = 0
  private shorts: number[] = []
  /** When the next knock is due, for bumps that wait. */
  private due = 0
  /** When the last demo was over, if the child knocked along with it. */
  private along = -9
  /** Uzun Orhan is unfolding: a knock moves the ruler on, he is not dancing yet. */
  private unfolding: (() => void) | null = null

  constructor(private g: Game, private house: House, private visit: Visit, private memory: Memory) {
    const { round, kind, color, who } = visit
    this.root = house.host()
    this.paper = visit.paper
    this.plan = landingPlan(g, kind === 'tiny')
    const layer = (inert = true) => g.add('', { parent: this.root, inert })
    this.back = layer()
    const walls = layer(), under = layer()
    this.inside = g.add(`<clipPath id="tik-tik-kim-o-way-${round}"><path/></clipPath><g class="in" clip-path="url(#tik-tik-kim-o-way-${round})"></g>`, { parent: this.root, inert: true }).$('.in')!
    const over = layer()
    this.mat = layer()
    this.front = layer()
    const things = layer()
    this.rail = layer()
    this.door = new Door(g, { kind, color, iris: irisOf(color), who, wall: this.paper.wall, under, over })
    const padLayer = layer(false), plates = layer(false)
    this.pad = knockPad(g, padLayer, { knock: p => this.knock(p), rub: p => this.door.look(house.local(p)), stir: (p, landed) => house.stir(p, landed) })
    const played = () => this.played()
    this.bell = new Bell(g, walls, plates, () => { played(); this.complain() })
    this.basket = new Basket(g, things, plates, played)
    this.slipper = new Slipper(g, things, plates, played)
    if (round > 0) this.hatch = new Hatch(g, walls, plates, String(round), () => { this.unfolding?.(); played() })
    if (round === 0 && memory.secret) this.gold = new BumpRow(g, this.door.swing, { color: P.gold, width: 370 })
    this.showSecret()
    this.offTick = g.tick(dt => this.tick(dt))
    const surface = g.surface({ down: p => { house.stir(p, true); this.touchWall(p) }, move: p => house.stir(p) })
    this.offSurface = surface.off
    surface.enabled = false
    this.wake = () => { surface.enabled = true; this.pad.enable(); this.bell.enable(); this.hatch?.enable() }
    this.layout()
  }
  /** Until the child arrives here nothing can be touched. */
  private wake: () => void

  layout(): void {
    const { g, visit: { kind } } = this
    const plan = (this.plan = landingPlan(g, kind === 'tiny')), d = plan.door
    this.back.draw(landingArt(plan, this.paper, this.house.top, g.view.y + g.view.h, g.portrait))
    this.rail.draw(stairs(plan, g.portrait, g.view.h + 400))
    this.root.$('clipPath path')!.setAttribute('d', doorOutline(kind, d.w, d.h))
    this.root.$('clipPath path')!.setAttribute('transform', `translate(${d.x + d.w / 2} ${plan.floor}) scale(${THEIRS}) translate(0 ${-d.h / 2})`)
    this.mat.draw(matArt()); this.mat.at(plan.mat.x, plan.mat.y)
    this.door.layout(plan)
    this.gold?.root.at(plan.row.x - d.x - d.w / 2, plan.row.y - plan.floor)
    this.placePad()
    this.bell.place(plan.bell); this.basket.place(plan.basket); this.slipper.place(plan.slot, plan.mat); this.hatch?.place(plan.hatch)
    this.placeGuy()
    // Turning the tablet takes time: the next bump waits patiently from now on.
    this.due = Math.max(this.due, g.clock.now)
  }
  /** Whoever dances in front of the tiny door is much bigger than it, and wants to be drummed on everywhere. */
  private placePad(): void { this.pad.place(this.mode === 'dance' ? this.plan.reach : this.plan.hit) }
  /** The first door remembers the secret knock of the last party. */
  private showSecret(): void { this.gold?.set(read(this.memory.secret!).gaps, true) }
  private placeGuy(): void {
    const { feet } = this.plan
    this.guy?.at.at(feet.x, feet.y)
    // The twins are two: on a narrow landing they stand a little further back.
    if (this.guy) this.guy.at.scale = feet.scale * (this.g.portrait && this.guy.who === 'ikizler' ? 0.94 : 1)
  }
  remove(): void {
    this.offTick(); this.offSurface(); this.groove?.stop()
    this.door.remove(); this.gold?.remove(); this.guy?.remove()
    this.root.remove()
  }

  /** Lives until the ball has brought everybody to the next storey. */
  play(next: Floor): Promise<void> {
    const { g, house, visit } = this
    this.next = next
    house.prepare(next)
    this.wake()
    house.handler = {
      free: () => this.opened && !this.left, touch: () => { if (this.opened) this.touched(); else this.played() },
      poke: () => this.poked(), back: () => this.ballBack(), climb: () => this.climb(),
    }
    g.music(HUM)
    g.onHelp(() => this.help())
    this.calm()
    if (visit.round === 0) void this.hello()
    else void this.invite()
    return new Promise(done => { this.done = done })
  }
  private begin(mode: Mode): () => boolean {
    const mine = ++this.scene
    this.mode = mode
    this.placePad()
    this.calm()
    this.house.ghost(mode !== 'rescue')
    return () => mine === this.scene && !this.left
  }

  /** We have hints of our own: the kit's ghost hand starts counting afresh. */
  private calm(): void { this.house.hush(() => this.move()) }

  // ------------------------------------------------------------------ touches

  private touched(): void { this.idle = 0; this.hints = 0 }
  /**
   * The child is busy with something that leads nowhere: bell, basket, slipper, hatch, wall. The hints come all the same,
   * round after round, but nothing opens or climbs by itself under playing hands.
   */
  private played(): void { if (this.idle > HINTS[1] + 4) this.touched() }
  /** The ball looks like a button. At first it just rolls a little; whoever taps again is shown that it wants to be pushed. */
  private poked(): void {
    const { house, opened } = this
    if (!opened || this.left) { this.played(); return }
    this.touched()
    if (++this.pokes < 2) void house.nudge(); else this.showBall(false)
  }
  /** The paper hand pushes the ball, and if nobody has said so yet, or if `speak`, Tipi explains it. */
  private showBall(speak: boolean): void {
    const { g, house, memory } = this
    void house.showPush()
    if (speak || !memory.said.has('ball')) { memory.said.add('ball'); void g.instruct(L.tipi.ball) }
  }
  private strike(p: Pt, strength = 1): void {
    this.house.mark(p)
    this.door.hit(strength)
    void this.mat.hop(9 * strength, 0.22)
  }
  private knock(p: Pt): void {
    if (this.left) return
    const now = this.g.clock.now
    this.touched()
    this.lastTouch = now
    this.door.look(this.house.local(p))
    switch (this.mode) {
      case 'listen':
        this.house.hideFist()
        this.strike(p)
        this.gold?.pop(this.knocks.length)
        this.knocks.push(now)
        if (this.knocks.length === MASH) void this.answer(true)
        break
      case 'copy': if (now - this.along < LATE) this.aside(p); else this.copy(p, now); break
      case 'rescue': this.strike(p); void this.rescued(); break
      case 'dance': this.drum(p); break
      case 'theirs': this.aside(p)
    }
  }
  /** Not the child's turn: heard, but not counted. */
  private aside(p: Pt): void { this.door.flinch(); this.g.fx.ring(p.x, p.y, 40) }
  private touchWall(p: Pt): void {
    const { g } = this, floor = this.house.local(p).y > this.plan.floor
    // While somebody dances, every touch is a drum beat: a long leg or a barbell reaches far beyond the door.
    if (this.mode === 'dance') { this.pad.knock(p); return }
    this.played()
    if (floor) { g.sfx('thud', { vol: 0.6 }); void this.mat.hop(14, 0.3) } else g.note('wood', 64, { vol: 0.4 })
    g.burst(p.x, p.y, { n: 4, shape: 'dot', colors: [P.tile, '#E3CDAA'], power: 130, size: 10, life: 0.4 })
  }
  private complain(): void {
    if (this.mode === 'dance' || this.memory.said.has('bell')) return
    this.memory.said.add('bell')
    this.touched() // that was a hint by itself
    void this.g.say(L.komsu.bell); void this.door.talk(4)
  }

  // ------------------------------------------------------------------ time

  private tick(dt: number): void {
    if (this.left || !this.next) return
    const { now } = this.g.clock, last = this.knocks[this.knocks.length - 1]
    if (this.mode === 'listen' && this.knocks.length) { if (now - last >= DONE) void this.answer(false) }
    else if (this.mode === 'copy' && this.popped) {
      if (this.popped > this.gaps.length) { if (now - last >= QUIET) void this.settle() }
      else if (now > Math.max(last, this.due) + 2.5) void this.fail()
    } else if (this.mode !== 'theirs' && this.mode !== 'dance' && !this.house.busy) { this.idle += dt; this.remind() }
  }
  /** The child does nothing: at first a hint, then Tipi, and in the end it happens by itself. */
  private remind(): void {
    const { mode, opened, visit } = this
    if (mode === 'rescue') { if (this.idle >= MERCY) void this.rescued(); return }
    if (this.hints > 2 || this.idle < (!this.hints && opened && visit.round > 0 ? 3 : HINTS[this.hints])) return
    const level = this.hints++, { g, house } = this
    this.calm()
    if (opened) {
      if (level === 2) { this.climb(); return }
      this.showBall(level === 1)
    } else if (mode === 'listen') {
      if (level === 0) void this.fistKnock([0.3])
      else if (level === 1) void g.instruct(L.tipi.knock)
      else void this.fistKnock([seconds('S'), seconds('L')]).then(all => { if (all && this.mode === 'listen' && !this.knocks.length) { this.knocks = [0, seconds('S'), seconds('S') + seconds('L')]; void this.answer(false) } })
    } else {
      if (level === 0) void this.demo(this.tries > 0)
      else if (level === 1) void house.knock(() => this.plan.fist, this.gaps.map(x => seconds(x)), () => this.door.hit(0.5))
      else void this.rescue().then(() => this.rescued())
    }
  }
  /** Tipi was tapped. The fist and the paper hand show it themselves; the kit's ghost hand beside them would be one hand too many. */
  private help(): boolean {
    const { g, house } = this
    if (this.left) return false
    this.touched()
    switch (this.mode) {
      case 'listen':
        // In the middle of a knock the door is about to answer anyway.
        if (this.knocks.length) { void g.instruct(this.opened ? L.tipi.ball : L.tipi.knock); return true }
        this.begin('listen')
        if (this.opened) this.showBall(true); else { void g.instruct(L.tipi.knock); void this.fistKnock([0.3]) }
        return true
      case 'copy':
        // With all bumps knocked the door is about to open anyway.
        if (this.popped <= this.gaps.length) { void g.instruct(L.tipi.copy); void this.demo(this.tries > 0) }
        return true
      case 'rescue': void g.instruct(L.tipi.copy); return true // the fist is knocking already
      case 'dance': this.showBall(true); return true
      default: return false
    }
  }
  private fistKnock(waits: readonly number[]): Promise<boolean> {
    return this.house.knock(() => this.plan.fist, waits, () => { this.door.hit(0.7); void this.mat.hop(6, 0.2) })
  }

  // ------------------------------------------------------------------ the free door

  private async hello(): Promise<void> {
    const { g, memory } = this, live = this.begin('listen')
    this.door.turn('child')
    void g.instruct(L.tipi.knock, { silent: true })
    await g.wait(1)
    if (this.knocks.length || !live()) return
    // Whoever has rung the bell already is just hearing the same from behind the door.
    void g.instruct(L.tipi.knock, { silent: memory.said.has('bell') })
    void this.gold?.twinkle()
    void this.fistKnock(memory.secret ? echo(memory.secret) : [0.3])
  }
  /** The door knocks the child's own knock back, and somebody asks who it is. */
  private async answer(mash: boolean): Promise<void> {
    const { g, door, memory } = this, live = this.begin('theirs')
    const raw = this.knocks.slice(1).map((t, i) => t - this.knocks[i]), rhythm = read(raw), waits = echo(raw)
    const secret = !!memory.secret && !!this.gold && same(rhythm.gaps, read(memory.secret).gaps)
    this.knocks = []
    this.house.hideFist()
    door.turn('neighbour')
    if (this.gold) { if (secret) this.gold.twinkle(); else this.gold.clear() }
    if (secret) { door.gild(); g.sfx('magic'); void g.say(L.komsu.secret); void door.talk(5) }
    if (mash) { void g.say(L.komsu.coming); void door.talk(6) }
    const parade = secret ? null : door.row
    parade?.set(rhythm.gaps)
    await g.wait(0.14)
    for (let i = 0; i <= waits.length; i++) {
      if (i) await g.wait(waits[i - 1])
      if (!live()) return
      if (parade) door.bulge(i); else door.hit(0.8)
    }
    if (secret) await g.wait(0.5)
    else if (!mash) { void g.say(L.komsu.who); door.call(); await g.wait(0.34) }
    if (!live()) return
    if (!mash) await door.listen(this.dances ? 0.4 : 0.9)
    if (live()) void this.dance(rhythm, this.dances || this.visit.round ? null : L.komsu.another)
  }

  // ------------------------------------------------------------------ knock the same

  private get remembers(): boolean { return this.step > 4 }
  private async invite(): Promise<void> {
    const { g, memory, door } = this, live = this.begin('theirs')
    door.turn('neighbour')
    this.step = memory.step
    memory.lastStep = this.step
    this.gaps = pattern(this.step, g.rnd, memory.firstVisit && this.visit.round === 1 && this.step === 1)
    // The first knock comes while Tipi is still explaining: nobody has to wait for a voice.
    void g.instruct(L.tipi.copy, { silent: this.visit.round > 1 })
    await g.wait(this.visit.round > 1 ? 0.25 : 0.6)
    if (live()) void this.demo()
  }
  /** The waits of a demo. A slower one draws out the long waits first, and the short ones if there is time left. */
  private pace(slow: boolean): number[] {
    const longs = this.gaps.filter(x => x === 'L').length, shorts = this.gaps.length - longs
    let L = seconds('L'), S = seconds('S')
    if (!slow && longs) L = Math.min(L, Math.max(S * 2, (LONGEST - shorts * S) / longs))
    let left = slow ? Math.max(0, SLOWEST - longs * L - shorts * S) : 0
    if (longs) { const more = Math.min(L * 0.4, left / longs); L += more; left -= more * longs }
    if (shorts) S += Math.min(S * 0.4, left / shorts)
    return this.gaps.map(x => (x === 'L' ? L : S))
  }
  /** The neighbour knocks. Every knock leaves a bump; before a long wait the next bump swells. */
  private async demo(slow = false): Promise<void> {
    const { g, door } = this, live = this.begin('theirs')
    this.popped = 0; this.knocks = []
    this.house.hideFist()
    door.turn('neighbour'); door.row.set(this.gaps)
    const asked = g.clock.now
    await g.wait(LEAD)
    while (live() && g.clock.now - this.lastTouch < 0.5 && g.clock.now - asked < 3) await g.wait(0.1)
    const waits = this.pace(slow), start = g.clock.now
    for (let i = 0; i <= this.gaps.length; i++) {
      if (!live()) return
      if (i) {
        if (this.gaps[i - 1] === 'L') door.row.swell(i, waits[i - 1])
        await g.wait(waits[i - 1])
        if (!live()) return
      }
      door.bulge(i, 1)
    }
    void this.yourTurn(this.lastTouch > start)
  }
  /** Eager children answer right on the beat, so knocks count as soon as the last bump is out. The door steps forward meanwhile. */
  private async yourTurn(knockedAlong: boolean): Promise<void> {
    const { g, door } = this, live = this.begin('copy')
    this.knocks = []; this.extras = 0; this.crooked = 0; this.shorts = []; this.due = 0
    this.along = knockedAlong ? g.clock.now : -9
    await g.wait(0.2)
    if (live()) door.turn('child')
    await g.wait(0.12)
    if (live() && this.remembers) door.row.sink()
  }
  /** How long the child has to wait before a knock after a long gap: in proportion to the child's own speed. */
  private patience(): number {
    const mean = this.shorts.length ? this.shorts.reduce((a, b) => a + b, 0) / this.shorts.length : 0.3
    const need = Math.max(0.4, mean * 1.25)
    return this.step <= 3 ? Math.min(0.8, need) : need
  }
  private copy(p: Pt, now: number): void {
    const { g, door, gaps } = this, i = this.popped, last = this.knocks[this.knocks.length - 1]
    this.house.hideFist()
    this.knocks.push(now)
    if (i > gaps.length) {
      this.strike(p)
      if (++this.extras === 1) void this.basket.dip()
      else void this.fail()
      return
    }
    this.popped++
    if (i && gaps[i - 1] === 'L' && now - last < this.patience()) {
      pifSound(g)
      this.house.mark(p, '#D8C5A2', 0.6)
      this.crooked++
      door.row.crook(i)
    } else {
      if (i && gaps[i - 1] === 'S') this.shorts.push(now - last)
      this.strike(p)
      door.row.pop(i); bumpSound(g, i)
    }
    if (gaps[i] !== 'L') { this.due = now; return }
    const peak = this.patience() * 1.2
    this.due = now + peak
    if (this.step <= 3) door.row.swell(i + 1, peak)
  }
  /** All bumps are knocked and it has been quiet for a moment. */
  private async settle(): Promise<void> {
    if (this.crooked) { void this.fail(); return }
    const { memory } = this
    if (!this.tries && !this.extras) memory.step = Math.min(TOP_STEP, this.step + 1)
    if (this.extras) await this.unlock(L.komsu.another, L.komsu.extra); else await this.unlock(L.komsu.exact)
  }
  /** The door opens: `now` is called at once from behind it, and `after` when the dance is over. */
  private async unlock(after: string, now: string | null = null): Promise<void> {
    const { g, door, memory } = this, live = this.begin('theirs')
    const beat = this.shorts.length ? Math.min(0.38, Math.max(0.2, [...this.shorts].sort((a, b) => a - b)[this.shorts.length >> 1])) : 0.28
    memory.saveStep()
    this.house.hideFist(); this.slipper.away()
    door.row.twinkle()
    g.hit()
    if (now) { void g.say(now); void door.talk(7) }
    await g.wait(0.42)
    if (!live()) return
    door.turn('neighbour')
    // Words or not: the reedy call asks the same.
    if (!now) void g.say(L.komsu.who)
    door.call()
    await g.wait(0.34)
    if (!live()) return
    await door.listen(0.4)
    if (live()) void this.dance({ gaps: this.gaps, beat }, after, !!now)
  }
  /** Not quite: one funny thing happens, then the knock comes again, slower. After a second try the fist helps. */
  private async fail(): Promise<void> {
    const { g, door, memory } = this, live = this.begin('theirs')
    const left = this.popped <= this.gaps.length, rescue = ++this.tries > 1
    const gag = Math.min(1.7, Math.max(0.9, BACK_ON - QUIET - LEAD - this.pace(true).reduce((a, b) => a + b, 0)))
    this.house.hideFist()
    door.turn('neighbour')
    if (this.extras > 1) void this.basket.drop(this.plan.floor)
    else if (left) { void g.say(L.komsu.slipper); door.peek(true); void this.slipper.offer().then(() => door.peek(false)) }
    else if (this.hatch) {
      void this.hatch.peep(gag - 0.2)
      g.after(0.2, () => { if (live()) void g.say(L.kamil.hatch) })
    }
    // Tipi's advice comes over the end of the gag, right behind whoever is still talking.
    const advice = this.crooked ? L.tipi.slow : L.tipi.copy
    if (!rescue) g.after(gag - 0.2, () => { if (live()) void g.instruct(advice, { queue: true, still: live }) })
    await g.wait(gag)
    if (!live()) return
    if (rescue) { memory.step = Math.max(1, this.step - 1); void this.rescue() } else void this.demo(true)
  }
  /** The fist knocks along, and any knock will do. */
  private async rescue(): Promise<void> {
    const { g, door, house } = this, live = this.begin('rescue')
    this.idle = 0
    door.turn('child')
    door.row.set(this.gaps, true)
    const waits = this.gaps.map(x => seconds(x))
    void (async () => {
      while (live()) {
        door.row.restore()
        await g.wait(0.3)
        if (!live()) return
        await house.knock(() => this.plan.fist, waits, i => { door.hit(0.7); door.row.pop(i); bumpSound(g, i) })
        await g.wait(1)
      }
    })()
    await g.wait(0.6)
  }
  private async rescued(): Promise<void> {
    const { door, gaps } = this
    if (this.mode !== 'rescue') return
    this.begin('theirs')
    for (let i = 0; i <= gaps.length; i++) door.row.pop(i)
    await this.unlock(L.komsu.another)
  }

  // ------------------------------------------------------------------ open door

  /** Out bursts the neighbour, dancing the child's rhythm. Every knock of the child is a drum beat in it. */
  private async dance(rhythm: Rhythm, after: string | null, talking = false): Promise<void> {
    const { g, door, house, visit, memory } = this, live = this.begin('dance')
    const first = !this.dances++, { hits, loop } = steps(rhythm.gaps)
    if (first) { this.opened = true; void g.instruct(L.tipi.ball, { silent: true }) }
    g.music(null)
    this.knocks = []; this.barTaps = 0; this.danceTaps = 0
    const guy = (this.guy ??= new Neighbour(g, visit.who, this.front))
    this.placeGuy()
    g.sfx('kapi'); void door.swingTo(1, 0.3)
    if (first) void g.say(L[visit.who].hello, { queue: talking })
    await this.enter(guy, first)
    if (!live()) return

    let bars = 2, showed = memory.drums
    await new Promise<void>(over => {
      this.groove = new Groove(g, rhythm.beat, (step, delay) => {
        if (!live()) { this.groove?.stop(); return }
        const i = step % 8
        if (!i) this.calm()
        if (step && !i) { if (this.barTaps && bars < 4) bars++; this.barTaps = 0 }
        if (step >= bars * 8) { this.groove!.stop(); over(); return }
        bandStep(g, step, 1, delay)
        if (hits.has(step % loop)) { doorSound(g, visit.kind, { delay }); guy.sound({ vol: 0.55, delay }); guy.beat(); void this.mat.hop(8, 0.2) }
        else if (i === 7) guy.flourish()
        else if (i % 3 === 0) guy.bounce()
        // Nobody has drummed yet: the fist shows once that one can.
        if (step === 6 && !showed && !this.danceTaps && !house.pushing) { showed = true; void house.knock(() => this.plan.drum, [rhythm.beat * 2], () => this.drumBeat()) }
      })
    })
    await this.leave(guy)
    if (!live()) return
    this.listenAgain()
    // The voice behind the door is anybody's: it must not come out of a neighbour one can see.
    if (after) { void g.say(after); void door.talk(7) }
  }
  private listenAgain(): void {
    const { g, door, house } = this
    this.begin('listen')
    this.knocks = []; this.idle = 0; this.hints = 0
    door.row.clear(); this.showSecret(); door.turn('child')
    g.music(HUM)
    // Whoever knocks on and on never waits long enough for a hint: after every few dances the hand shows the way up.
    if (this.dances % 3 === 0) {
      const news = !this.memory.said.has('ball')
      this.memory.said.add('ball')
      g.after(0.5, () => { if (this.mode === 'listen' && !this.left) { void house.showPush(); if (news && !this.knocks.length) void g.instruct(L.tipi.ball) } })
    }
  }
  private drumBeat(): void {
    this.door.hit(0.9)
    void this.mat.hop(12, 0.22)
    this.guy?.sound()
    if (this.unfolding) { this.unfolding(); return }
    this.guy?.beat(1.35); this.guy?.jump(20)
  }
  private drum(p: Pt): void {
    this.danceTaps++; this.barTaps++
    this.memory.drums = true
    this.house.mark(p, P.gold)
    this.house.hideFist()
    this.drumBeat()
    if (this.unfolding) return
    const l = this.house.local(p), f = this.plan.feet
    this.guy?.gaze(Math.max(-1, Math.min(1, (l.x - f.x) / 200)), Math.max(-1, Math.min(1, (l.y - f.y + 310 * f.scale) / 250)))
  }
  /** Never the same way twice in a row. */
  private async enter(guy: Neighbour, first: boolean): Promise<void> {
    const { g, plan } = this, { body } = guy, h = plan.door.h / plan.feet.scale
    guy.rest(); guy.mood(first ? 'joy' : g.rnd.pick(['happy', 'joy', 'cheeky'] as const))
    body.stop().at(0, 0); body.rot = 0; body.scale = 1
    const land = (jump: number) => { g.sfx(guy.who === 'kamil' ? 'havlu' : 'thud', { vol: 0.55 }); guy.squash(0.16); guy.jump(jump); void this.mat.hop(16, 0.3) }
    const how = guy.who === 'orhan' ? 'unfold' : ENTRANCES[first ? 0 : 1 + ((this.dances - 2) % (ENTRANCES.length - 1))], outside = how === 'unfold' || how === 'burst'
    // Most entrances begin inside the doorway: the closed door and the frame hide what has not arrived yet.
    if (!outside) guy.at.moveTo(this.inside)
    if (how === 'below') body.y = h
    if (how === 'side') { body.x = plan.door.w * 0.75; body.rot = 78 }
    if (how === 'flip') { body.y = -h; body.rot = 180 }
    if (how === 'spin') body.scale = 0.4
    // Whoever begins in front of it may not be seen before there is a gap to come out of.
    guy.at.visible = !outside
    await g.wait(AJAR)
    if (this.left) return
    guy.at.visible = true
    if (how === 'unfold') { await this.unfold(guy, first); this.unfolding = null; return }
    if (how === 'burst') {
      body.scale = 0.35; body.y = -40
      const c = this.house.stage({ x: plan.door.x + plan.door.w / 2, y: plan.door.y + plan.door.h / 2 })
      g.burst(c.x, c.y, { n: 16, shape: ['paper', 'dot'], power: 640, size: 18, life: 0.7 })
      g.sfx('boing')
      await body.to({ scale: 1, y: 0 }, { d: 0.34, ease: 'back' })
      land(30)
      return
    }
    if (how === 'below') { g.sfx('slideUp', { vol: 0.7 }); await body.to({ y: 0 }, { d: 0.42, ease: 'back' }) }
    if (how === 'side') { g.sfx('swish'); await body.to({ x: 0, rot: 0 }, { d: 0.42, ease: 'back' }) }
    if (how === 'flip') { g.sfx('slideDown', { vol: 0.7 }); void body.to({ rot: 360 }, { d: 0.46 }); await body.to({ y: 0 }, { d: 0.46, ease: 'bounce' }); body.rot = 0 }
    if (how === 'spin') {
      const t = { a: 0 }
      g.sfx('whoosh')
      await g.tween(t, { a: 1 }, { d: 0.55, onUpdate: () => { const s = 0.4 + 0.6 * t.a; body.sy = s; body.sx = s * Math.cos(t.a * Math.PI * 4) } })
      body.scale = 1
    }
    guy.at.moveTo(this.front)
    land(18)
  }
  /**
   * Uzun Orhan comes out of the tiny door folded up: knee, knee, elbow, elbow, until his head is off the screen.
   * Drumming must not spoil it: each knock clicks out the next section, and later on just makes him wobble.
   */
  private async unfold(guy: Neighbour, first: boolean): Promise<void> {
    const { g, plan } = this, { body } = guy
    let hurry = () => {}
    this.unfolding = () => { guy.bounce(0.6); hurry() }
    guy.pose({ body: { y: 118 }, head: { r: 24, y: 26 }, handL: { x: 40, y: 120 }, handR: { x: -40, y: 120 } })
    body.scale = 0.3; body.y = -30
    await body.to({ scale: 1, y: 0 }, { d: 0.3, ease: 'back' })
    g.sfx('drop'); guy.squash(0.15)
    if (!first) { guy.rest(); await g.wait(0.12); return }
    const click = (n: number) => { g.note('wood', 58 + n * 5, { vol: 0.9 }); g.sfx('creak', { pitch: 1 + n * 0.15, vol: 0.7 }) }
    const tall = -(plan.feet.y + 330) / plan.feet.scale + 196
    const stages: [number, number][] = [[40, 0], [-60, 14], [tall * 0.55, -14], [tall, 0]]
    for (const [i, [y, x]] of stages.entries()) {
      await new Promise<void>(go => { hurry = go; g.after(0.17, go) })
      click(i)
      guy.pose({ body: { y, x }, handL: { x: i > 1 ? -30 : 0, y: y * 0.8 }, handR: { x: i > 1 ? 30 : 0, y: y * 0.8 } })
    }
    hurry = () => {}
    await g.wait(0.5)
    // His head is somewhere up there. He folds over and looks in, upside down.
    g.sfx('creak', { pitch: 0.7 })
    guy.mood('wow')
    guy.pose({ body: { y: -150, r: 168 }, head: { r: 14 }, handL: { x: 60, y: -60 }, handR: { x: -60, y: -60 } })
    await g.wait(0.95)
    guy.mood('joy'); guy.rest()
    await g.wait(0.2)
  }
  /** Ducks back in, and the door falls shut. */
  private async leave(guy: Neighbour): Promise<void> {
    const { g, door, plan } = this, { body } = guy
    guy.rest(); guy.mood('cheeky')
    await g.wait(0.12)
    g.sfx('swish')
    if (guy.who === 'orhan') await body.to({ scale: 0, y: -60 }, { d: 0.26, ease: 'inBack' })
    else {
      guy.at.moveTo(this.inside)
      await body.to({ y: plan.door.h / plan.feet.scale + 40, rot: 8 }, { d: 0.3, ease: 'inBack' })
      guy.at.moveTo(this.front)
    }
    guy.at.visible = false
    await door.swingTo(0, 0.16, 'in')
    g.sfx('carpma'); door.hit(0.3); void this.mat.hop(10, 0.25)
  }

  // ------------------------------------------------------------------ upstairs

  /** The ball was let go too early. */
  private ballBack(): void {
    if (this.opened || this.left) return
    this.door.hit(0.3)
    void this.mat.hop(20, 0.35)
  }
  private climb(): void {
    if (this.left) return
    this.left = true
    const { g, house, visit } = this
    this.scene++
    this.groove?.stop()
    g.input.release()
    g.music(HUM)
    this.basket.rise()
    // Upstairs of these two nobody explains anything at once, so it can be heard to the end.
    // Somebody in the stairwell calls it, not whoever is still dancing down there: first he must be out of sight.
    if (visit.round === 1 || visit.round === 3) g.after(this.guy?.at.visible ? 0.6 : 0, () => void g.say(L.komsu.party))
    void house.climb(visit.round === 3).then(() => this.done())
  }

  private move(): Move | null {
    if (this.left) return null
    const { mode, g, house } = this, tap: Move = { tap: this.pad.sprite }, push: Move = { drag: [house.ball, house.ballGoal] }
    switch (mode) {
      case 'theirs': return null
      case 'rescue': return tap
      case 'dance': return this.danceTaps < 2 || g.clock.now - this.lastTouch > 1.6 ? tap : null
      case 'copy': return this.popped <= this.gaps.length && g.clock.now >= this.due ? tap : null
      case 'listen': return this.opened ? (this.knocks.length ? null : push) : this.knocks.length < 3 ? tap : null
    }
  }
}
