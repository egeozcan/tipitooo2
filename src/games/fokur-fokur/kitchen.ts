import { mix, type Game, type Move, type Pt, type Sprite } from '../../kit'
import { Cauldron } from './cauldron'
import { Ingredient, SIZE, type Place } from './ingredient'
import { L } from './lines'
import { RASCALS, TINT, isRascal, type Kind, type Rascal } from './ingredient-art'
import { GHOST_R, layoutOf, type Layout } from './layout'
import { P, SOUP, blend } from './palette'
import { Dondu, placeSpoon } from './people'
import { MOUTH, SOUP_Y } from './pot-art'
import { scenery } from './scenery'
import { Show, type ShowOpts } from './show'
import { StirReader } from './stir'
import { Talk } from './talk'
import { NOTES, NOTE_EVERY, Tune } from './tune'
import { Washing } from './washing'
import { World } from './world'

/** The fastest the tape runs, in degrees per second. */
const FASTEST = 540
/** Once round past the end of the tape, and it snaps. */
const PAST_END = 360
/** A finger that moved less than this has only tapped. */
const TAP = 14
/** Reach of a peg, and how far beyond the mouth counts as the soup. */
const PEG_REACH = 95, SOUP_REACH = 60
/** So much is enough to finish by itself: less in the direction she stirred, more against it. A stroke shorter than SHY degrees hardly counts. */
const NEARLY = 0.65, ALMOST = 0.75, SHY = 30
/** How strongly the habits show while the soup is only standing there. */
const MILD = 0.32
/** To and fro: a turn back counts after so many degrees, and three of them within so many seconds mean that she rocks. */
const SWEEP = 40, ROCKING = 5
/** So long a cooked soup may wait for its show, and so long a finger that lies still holds up the next round. */
const SERVE_AFTER = 0.5, STILL = 0.4
const JOKES: Partial<Record<Kind, string>> = { trumpet: L.dondu.tooting, top: L.dondu.spinning, ice: L.dondu.shivering, balloon: L.dondu.floating, feather: L.dondu.giggling }

/** What a round decides; the kitchen does the rest. */
export interface Rules {
  hint: () => Move | null
  /** Which way the hint hand would stir now: 1 = cook, -1 = back. */
  way?: () => 1 | -1
  popped?: (it: Ingredient) => void
  sunk?: (it: Ingredient) => void
  hung?: (it: Ingredient) => void
  grabbed?: (it: Ingredient) => void
  /** POF, and everything is outside. */
  boiled?: () => void
  /** Nothing hangs any more and nothing bobs. Comes again every now and then until the soup has had its show. */
  cooked?: () => void
  /** Let go over something that belongs to this round. Return true if it is dealt with. */
  dropped?: (it: Ingredient, near: (p: Pt, r: number) => boolean) => boolean
  /** Stirring a pot with nothing in it and nothing to cook, or one that is done for today. */
  emptyStir?: (deg: number) => void
  /** Stirred back in the middle of a show. */
  brokeOff?: () => void
  /** Rascals hold on to the line when everything is sucked in. */
  cling?: boolean
  /** How many pegs of the line can be used. Default: all five. */
  pegs?: number
  /** The lid is on: nothing can go in, so stirring forwards makes the pot boil over. */
  closed?: boolean
  /** Shot out of the pot: how it gets to the line. Default: in an arc onto its peg. */
  launch?: (it: Ingredient, o: { d: number; h: number; spin: number }) => void
  /** Nothing is cooked any more: stirring only throws sparkles, and nobody can be carried about. */
  done?: boolean
  /** Any finger that comes down on the meadow or on an ingredient. */
  touched?: (p: Pt) => void
  tappedPot?: () => void
  /** Tapped somewhere: return true if that was something of this round. */
  tapped?: (p: Pt) => boolean
}
const IDLE: Rules = { hint: () => null }

/** The meadow with its cauldron, its line and the tape: the whole toy, without any goal. */
export class Kitchen {
  readonly tune: Tune; readonly talk: Talk
  readonly pot: Cauldron; readonly dondu: Dondu; readonly line: Washing; readonly world: World
  /** From back to front. */
  readonly layers: Record<'line' | 'body' | 'pot' | 'meadow' | 'air' | 'hands' | 'crew' | 'bows' | 'top', Sprite>
  rules: Rules = IDLE
  /** Everybody who is part of the soup, in the pot or on the line, and whoever waits on the cloth. */
  crew: Ingredient[] = []
  /** Whoever is half in, half out; `p` is how far out, 0…1. */
  cur: Ingredient | null = null
  p = 0
  show: Show | null = null
  /** This soup has had its show, right to the end. */
  served = false
  /** More things that live by the frame: sheep, little pots. */
  readonly extras = new Set<(dt: number) => void>()
  /** Between rounds: nothing to do, and stirring only throws sparkles. */
  paused = true
  /** Where the basket is, for whoever jumps into it. */
  basket: () => Pt = () => this.pot.mouth
  lastTouch = 0
  /** When somebody last made music: then the meadow is quiet and listens. */
  playedAt = -9
  private hushed = false
  private boils = 0
  /** Degrees the spoon has gone round. */
  spoon = -150
  /** Degrees of stirring that take one ingredient in or out. */
  perStep = 240
  private reader = new StirReader(); private finger: { start: Pt; at: Pt; way: number } | null = null
  /** What the finger has asked for and the tape still has to do, in degrees; and what the tape does by itself: it ends with the first pop or sink. */
  private pending = 0; private auto: { left: number; way: 1 | -1; settling?: Ingredient } | null = null
  /** The stroke so far: how far it went round, whether it has brought somebody all the way in or out, and whether the finger has gone. */
  private stroke = { turn: 0, done: false, lifted: false }
  private boast: { kind: Rascal; until: number } | null = null
  private vel = 0; private lastWay = 0; private scratched = 0; private strain = 0; private whirl = 0; private whirlWay = 1
  /** Half circles to and fro, added up: where the finger is, where this sweep began and how far it came, and when it turned back. */
  private sweep = { at: 0, from: 0, to: 0, way: 0, turns: [] as number[], helped: false }
  /** Degrees that whoever was stirring when a show ended may stir on before the pot boils over. */
  private grace = 0
  private unserved = 0; private movedAt = 0
  private restless = 0; private slosh = 0; private net = 0; private gone = 0; private bubbled = 0; private hummed = 0; private tiptoe = 1

  constructor(readonly g: Game) {
    g.background(() => scenery(g, this.l))
    const layer = () => g.add('')
    const sky = g.add('', { layer: 'back' })
    this.layers = { line: layer(), body: layer(), pot: layer(), meadow: layer(), air: layer(), hands: layer(), crew: layer(), bows: layer(), top: layer() }
    this.tune = new Tune(g); this.talk = new Talk(g)
    const layout = () => this.l
    this.line = new Washing(g, this.layers.line, this.layers.bows, layout)
    this.dondu = new Dondu(g, this.layers.body, this.layers.hands, layout)
    this.pot = new Cauldron(g, { size: 1, parent: this.layers.pot, air: this.layers.air, tune: this.tune })
    this.world = new World(g, sky, this.layers.air, layout)
    g.onLayout(() => this.place())
    g.surface({ down: p => this.down(p), move: p => this.move(p), up: (p, cancelled) => this.up(p, cancelled) })
    g.nextMove(() => (this.paused || this.whirl > 0 ? null : this.rules.hint()))
    g.tick(dt => this.tick(dt))
  }
  get l(): Layout { return layoutOf(this.g) }
  private place(): void { const { pot } = this.l; this.pot.sprite.at(pot.x, pot.y); this.pot.bobAt(this.l.bob.x); this.line.place() }

  // ------------------------------------------------------------------ who is where

  spawn(kind: Kind, slot: number, place: Place, seat = -1): Ingredient {
    const { g } = this, it = new Ingredient(g, kind, this.layers.crew)
    it.slot = slot; it.place = place; it.seat = seat; it.sprite.scale = SIZE[place]
    it.touch = g.tap(it.sprite, () => this.trick(it))
    it.drag = g.drag(it.sprite, {
      home: false, keep: true, lift: 1.12, quiet: true,
      limit: p => (it.place === 'hand' ? p : { x: it.sprite.x, y: it.sprite.y }),
      onGrab: p => this.grab(it, p), onMove: p => this.carry(it, p), onEnd: cancelled => this.letGo(it, cancelled), onMiss: () => this.drop(it),
    })
    this.fitHit(it)
    this.crew.push(it)
    if (place === 'line' || place === 'cloth') { const t = this.target(it); it.sprite.at(t.x, t.y); it.sprite.visible = true }
    return it
  }
  remove(it: Ingredient): void {
    if (this.cur === it) this.cur = null
    it.drag.off(); it.touch.off()
    it.sprite.remove()
    this.crew = this.crew.filter(x => x !== it)
  }
  /** Lets go of the line for good; whoever calls this moves it from now on. */
  leaveLine(it: Ingredient): void { this.line.tie(it.slot, false); it.place = 'away'; it.slot = -1 }
  clearCrew(): void { for (const it of [...this.crew]) this.remove(it); this.cur = null; this.p = 0; this.strain = 0; this.pending = 0; this.auto = null }
  /** Touch area: 110 units on the line, 130 elsewhere. */
  private fitHit(it: Ingredient): void { it.sprite.setHit((it.place === 'line' ? 55 : 65) / SIZE[it.place]) }
  in(place: Place): Ingredient[] { return this.crew.filter(it => it.place === place && it.slot >= 0).sort((a, b) => a.slot - b.slot) }
  get members(): Ingredient[] { return this.crew.filter(it => it.slot >= 0).sort((a, b) => a.slot - b.slot) }
  of(slot: number): Ingredient | undefined { return this.crew.find(it => it.slot === slot) }
  /** The recipe as it is in the pot, in the order of the pegs. */
  get recipe(): Kind[] { return this.in('pot').map(it => it.kind) }
  get isCooked(): boolean { return !this.cur && !this.in('line').length && !this.crew.some(it => it.place === 'hand' && it.slot >= 0) && this.in('pot').length > 0 }
  private get idle(): boolean { return this.paused || !!this.rules.done }
  get performing(): boolean { return !!this.show && !this.show.over }
  /** How far past the end of the tape: 1 = boils over, -1 = sucks everything in. */
  get tension(): number { return this.strain }
  get stirring(): boolean { return Math.abs(this.vel) > 25 || !!this.auto }
  get fingerDown(): boolean { return this.g.input.busy }

  private bobY(p: number): number { return SOUP_Y + 62 - 124 * p }
  /** Where it should be, in stage units. */
  private target(it: Ingredient): Pt {
    const l = this.l
    if (it.aim) return it.aim()
    switch (it.place) {
      case 'line': { const q = l.pegs[it.slot]; return { x: q.x, y: q.y + it.dy } }
      case 'cloth': return l.cloth.places[it.seat] ?? l.cloth.at
      case 'surface': return this.pot.at(l.bob.x, this.bobY(this.p))
      case 'basket': return this.basket()
      default: return this.pot.at(l.bob.x, SOUP_Y)
    }
  }
  /** Lets it jump to a new place. Whatever it was doing ends. */
  send(it: Ingredient, place: Place, o: { d?: number; h?: number; spin?: number; land?: () => void } = {}): void {
    this.leaveBobs(it)
    it.place = place; it.sprite.visible = true; it.peek = 0; it.cheerUp()
    this.fitHit(it)
    void it.sprite.to({ scale: SIZE[place] }, { d: 0.2 })
    it.fly(o.d ?? 0.46, o.h ?? 110, () => { this.landed(it); o.land?.() }, o.spin)
  }
  private landed(it: Ingredient): void {
    if (it.aim) return
    if (it.place === 'line') { it.dy = 0; it.vy = 460; this.line.tug(it.slot, 130); this.g.sfx('boing', { pitch: 1.25 + it.slot * 0.09, vol: 0.4 }); void it.sprite.squash(-0.16) }
    else if (it.place === 'cloth') { void it.sprite.squash(0.24); this.g.sfx('drop', { pitch: 1.1, vol: 0.7 }) }
    else if (it.place === 'surface') { this.enterBobs(it); this.plop(it) }
    else if (it.place === 'pot') { it.sprite.visible = false; this.plop(it) }
  }
  private plop(it: Ingredient): void {
    const m = this.pot.at(this.l.bob.x, SOUP_Y)
    this.tune.splash(false, 0.8); void this.pot.rig.squash(0.05)
    this.g.burst(m.x, m.y, { n: 12, shape: 'drop', colors: [this.colourNow(), mix(TINT[it.kind], '#ffffff', 0.3)], power: 330, angle: -90, spread: 110, size: 15, life: 0.6 })
  }
  private enterBobs(it: Ingredient): void { it.sprite.moveTo(this.pot.bobs); const y = this.bobY(this.p); it.sprite.at(this.l.bob.x, y); it.sprite.visible = true; it.inSoup = true }
  private leaveBobs(it: Ingredient): void {
    if (!it.inSoup) return
    it.inSoup = false
    const p = this.pot.at(it.sprite.x, it.sprite.y)
    it.sprite.moveTo(this.layers.crew); it.sprite.at(p.x, p.y); it.sprite.rot = 0
  }

  // ------------------------------------------------------------------ the tape

  /** Runs the tape. `one`: no further than the first pop or sink. */
  private advance(deg: number, one = false): void {
    const back = deg < 0, was = this.spoon
    this.spoon += deg
    this.gurgle(Math.abs(deg), back)
    if (this.idle) { this.sparkle(Math.abs(deg)); this.rules.emptyStir?.(deg); return }
    if (this.performing && !back) { this.show!.speed = 3; return }
    this.interrupt()
    let left = Math.abs(deg) / this.perStep
    for (let guard = 0; left > 1e-6 && guard < 12; guard++) {
      if (!this.cur && !back && this.rules.closed) { this.pastTheEnd(1, left * this.perStep, was); return }
      if (!this.cur) {
        const next = back ? this.in('pot').at(-1) : this.in('line')[0]
        if (!next) { this.pastTheEnd(back ? -1 : 1, left * this.perStep, was); return }
        this.strain = 0
        this.surface(next, back)
      }
      const it = this.cur!, before = this.noteAt()
      if (back) { const d = Math.min(left, 1 - this.p); this.p += d; left -= d } else { const d = Math.min(left, this.p); this.p -= d; left -= d }
      const now = this.noteAt()
      if (now !== before) this.tune.note(it.kind, back ? now : before, back)
      if (back && this.p >= 1 - 1e-6) { this.pop(it); if (one) return }
      else if (!back && this.p <= 1e-6) { this.sink(it); if (one || this.performing) return }
    }
  }
  /** Breaks off a show, and off comes the wig. */
  private interrupt(): void {
    if (this.performing) { this.show!.stop(); this.rules.brokeOff?.() }
    if (this.pot.wigged) this.pot.wearWig(false)
  }
  private noteAt(): number { return Math.min(NOTES - 1, Math.floor((1 - this.p) * NOTES + 1e-6)) }
  private surface(it: Ingredient, back: boolean): void {
    this.cur = it
    this.p = back ? 0 : 1
    if (back) { it.place = 'surface'; it.flight = null; this.fitHit(it); it.sprite.scale = SIZE.surface; this.enterBobs(it); this.tune.splash(true, 0.5); this.tune.note(it.kind, NOTES - 1, true); it.feel('wow', 0.5) }
    else { this.line.tie(it.slot, false); it.feel('wow', 0.5); this.send(it, 'surface', { d: 0.34, h: 90 }); this.g.sfx('whoosh', { vol: 0.5 }); this.tune.note(it.kind, 0, false) }
  }
  /** Out it comes, onto its own peg. */
  private pop(it: Ingredient): void {
    const m = this.pot.at(this.l.bob.x, SOUP_Y - 30), { g } = this
    this.cur = null; this.arrived()
    g.sfx('pop', { pitch: 0.9 + it.slot * 0.08 }); this.tune.splash(true, 0.8)
    g.burst(m.x, m.y, { n: 14, shape: 'drop', colors: [this.colourNow(), TINT[it.kind]], power: 420, angle: -90, spread: 90, size: 16, life: 0.6 })
    void this.pot.rig.squash(-0.08); this.pot.flash('wow', 0.4)
    it.feel('joy', 1.1)
    this.launch(it, { d: 0.5, h: 130, spin: 360 })
    this.rules.popped?.(it)
  }
  /** Somebody is all the way in or out. Whatever the tape was doing by itself is over: the next one is left alone. */
  private arrived(): void { this.auto = null; this.stroke.done = true; if (this.sweep.helped) this.sweep.turns = [] }
  private launch(it: Ingredient, o: { d: number; h: number; spin: number }): void {
    if (this.rules.launch) this.rules.launch(it, o); else this.send(it, 'line', { ...o, land: () => this.rules.hung?.(it) })
  }
  private sink(it: Ingredient): void {
    this.cur = null; this.arrived()
    it.place = 'pot'
    if (!it.flight) { this.leaveBobs(it); it.sprite.visible = false }
    this.g.sfx('bubble', { pitch: 0.55 }); this.pot.flash('yum', 0.5)
    if (isRascal(it.kind)) { this.pot.act(it.kind, MILD); this.joke(it.kind) } else this.pot.act(it.kind)
    this.rules.sunk?.(it)
    if (this.isCooked) this.rules.cooked?.()
  }
  /** Too cooked: foam climbs. Too empty: the pot giggles. After one more turn it snaps. */
  private pastTheEnd(way: 1 | -1, deg: number, from: number): void {
    if (Math.floor(from / NOTE_EVERY) !== Math.floor(this.spoon / NOTE_EVERY)) this.tune.note(null, Math.abs(Math.floor(this.spoon / NOTE_EVERY)), way < 0)
    if (!this.members.length) { this.rules.emptyStir?.(deg * way); return }
    if (way < 0 && !this.in('line').some(it => !this.rules.cling || !isRascal(it.kind))) return
    if (way > 0 && this.grace > 0) { const free = Math.min(this.grace, deg); this.grace -= free; deg -= free; if (deg <= 0) return }
    if (this.strain * way < 0) this.strain = 0
    this.strain += (way * deg) / PAST_END
    if (way < 0 && this.g.clock.now - this.hummed > 0.55) { this.hummed = this.g.clock.now; this.g.sfx('kikir', { pitch: 1 + Math.abs(this.strain) * 0.4, vol: 0.7 }); this.pot.flash('joy', 0.7); void this.pot.rig.wobble(5) }
    if (way > 0 && this.g.clock.now - this.hummed > 0.5) { this.hummed = this.g.clock.now; this.g.sfx('kopuk', { pitch: 0.8 + this.strain * 0.6, vol: 0.7 }); this.pot.flash('wow', 0.7) }
    if (Math.abs(this.strain) >= 1) way > 0 ? this.boilOver() : this.gulp()
  }
  private snap(way: 1 | -1): void { this.strain = 0; this.pending = 0; this.auto = null; this.whirl = 0.8; this.whirlWay = way; this.reader.start(this.finger?.at ?? { x: 0, y: 0 }) }
  /** POF! Everything shoots out onto the line. */
  boilOver(): void {
    const { g } = this, m = this.pot.mouth, out = this.in('pot')
    this.snap(1)
    g.sfx('thud', { pitch: 1.4 }); g.sfx('pop', { pitch: 0.6 }); this.tune.splash(false); void this.pot.rig.squash(0.3); this.pot.flash('wow', 1)
    g.burst(m.x, m.y, { n: 34, shape: ['bubble', 'dot'], colors: [P.steam, '#ffffff', this.colourNow()], power: 720, angle: -90, spread: 130, size: 26, life: 1 })
    out.forEach((it, i) => { it.feel('wow', 1); this.leaveBobs(it); it.sprite.at(m.x, m.y - 10); this.launch(it, { d: 0.55 + i * 0.07, h: 130 + ((i * 2) % 5) * 50, spin: 720 }) })
    this.dondu.feel('wow', 1.4)
    // A favourite trick. She shouts at the first one and at every third, or nobody else would get a word in.
    if (!this.rules.closed && this.boils++ % 3 === 0) this.talk.say(L.dondu.boiledOver)
    this.rules.boiled?.()
  }
  /** Hüüüp! Everything that hangs dives in. */
  private gulp(): void {
    const all = this.in('line'), stay = this.rules.cling ? all.filter(it => isRascal(it.kind)) : [], go = all.filter(it => !stay.includes(it))
    this.snap(-1)
    this.g.sfx('hup'); void this.pot.rig.squash(-0.24); this.pot.flash('yum', 1)
    // Rascals cling on and move to the back of the queue.
    if (stay.length) { const slots = this.members.map(it => it.slot), order = [...this.members.filter(it => !stay.includes(it)), ...stay]; order.forEach((it, i) => { const moved = it.slot !== slots[i]; it.slot = slots[i]; if (moved && it.place === 'line' && stay.includes(it)) { it.feel('cheeky', 1.2); this.send(it, 'line', { d: 0.35, h: 36 }) } }) }
    go.forEach((it, i) => { this.line.tie(it.slot, false); it.feel('wow', 1); this.send(it, 'pot', { d: 0.4 + i * 0.09, h: 100, spin: -360, land: () => { if (i === go.length - 1 && this.isCooked) this.rules.cooked?.() } }) })
  }
  /**
   * After the finger has gone, whoever is nearly in or out goes the rest of the way by itself. So does whoever was only brushed by the tail of a stroke
   * that had already brought somebody else: it goes back. But a short stroke of its own must get somewhere: it leaves its ingredient half out, and the next one finishes it.
   */
  private settle(): void {
    this.stroke.lifted = false
    const it = this.cur, { turn, done } = this.stroke, back = turn < 0, p = this.p, goBack = done || Math.abs(turn) < SHY
    if (!it || this.auto) return
    const way = p >= (back ? NEARLY : ALMOST) && (back || goBack) ? -1 : p <= 1 - (back ? ALMOST : NEARLY) && (!back || goBack) ? 1 : 0
    if (way) this.auto = { left: Infinity, way, settling: it }
  }

  // ------------------------------------------------------------------ the finger on the meadow

  private down(p: Pt): void {
    this.touched(); this.rules.touched?.(p); this.movedAt = this.g.clock.now; this.grace = 0
    this.finger = { start: p, at: p, way: 0 }
    this.reader.start(p); this.stroke = { turn: 0, done: false, lifted: false }
    this.g.fx.ring(p.x, p.y, 44, '#ffffff', 0.35)
    if (this.onPot(p)) void this.pot.rig.squash(0.035)
    this.g.sfx('tap', { pitch: 0.7, vol: 0.35 })
  }
  private move(p: Pt): void {
    const f = this.finger
    if (!f) return
    f.way += Math.hypot(p.x - f.at.x, p.y - f.at.y); f.at = p; this.movedAt = this.g.clock.now
    this.stir(this.reader.move(p))
  }
  private up(p: Pt, cancelled: boolean): void {
    const f = this.finger
    this.finger = null
    if (!f) return
    this.stroke.lifted = true
    if (f.way < TAP && !cancelled) this.tapMeadow(p)
  }
  private touched(): void { this.lastTouch = this.g.clock.now }
  /** Adds so many degrees to what the tape still has to do. */
  private stir(turned: number): void {
    if (!turned) return
    this.touched()
    const deg = this.unrock(turned)
    if (this.auto?.settling) this.auto = null
    if (this.pending * deg < 0) this.pending = 0
    this.pending = Math.max(-150, Math.min(150, this.pending + deg))
    const way = Math.sign(deg)
    if (this.lastWay && way !== this.lastWay && Math.abs(this.vel) > 90 && this.g.clock.now - this.scratched > 0.3) { this.scratched = this.g.clock.now; this.tune.scratch() }
    this.lastWay = way
    this.net += deg; this.stroke.turn += deg
  }
  /**
   * Half circles to and fro cancel each other out: none is long enough to bring anybody all the way in or out. Whoever has turned back three times like that
   * is heard all the same: every sweep counts, the way the hint hand would circle, until somebody has arrived. One longer sweep, and she is stirring properly.
   */
  private unrock(deg: number): number {
    const s = this.sweep, now = this.g.clock.now
    s.at += deg; s.way ||= Math.sign(deg)
    if ((s.at - s.to) * s.way >= 0) s.to = s.at
    else if (Math.abs(s.at - s.to) > SWEEP) { s.turns.push(now); s.from = s.to; s.to = s.at; s.way = -s.way }
    s.turns = Math.abs(s.to - s.from) < this.perStep ? s.turns.filter(t => now - t < ROCKING) : []
    const way = this.rules.way?.() ?? 1
    s.helped = s.turns.length >= 3 && !this.idle && !!(this.cur ?? this.in(way > 0 ? 'line' : 'pot')[0])
    return s.helped ? Math.abs(deg) * way : deg
  }
  /** The middle of its belly, where it is tapped. */
  get middle(): Pt { return this.pot.at(0, -130) }
  /** Is this point on the cauldron? */
  onPot(p: Pt): boolean { const q = this.pot.local(p); return (q.x / 265) ** 2 + ((q.y + 140) / 165) ** 2 < 1 || ((q.x / 225) ** 2 + ((q.y - MOUTH.y) / 100) ** 2 < 1) }
  private tapMeadow(p: Pt): void {
    if (this.rules.tapped?.(p)) return
    const k = this.line.at(p)
    if (k >= 0) { this.line.flap(k); return }
    if (this.onPot(p)) { this.knock(); this.rules.tappedPot?.(); return }
    if (this.dondu.has(p)) { this.dondu.twirl(); this.dondu.feel('joy', 1.2); this.g.sfx('whoosh', { pitch: 1.3, vol: 0.6 }); return }
    this.g.sfx('toy', { pitch: 1.1, vol: 0.5 })
  }
  /** Dong! */
  knock(): void { this.tune.dong(this.g.rnd.float(0.96, 1.05)); void this.pot.rig.squash(0.1); this.pot.flash('wow', 0.35) }

  // ------------------------------------------------------------------ the finger on an ingredient

  private soupNear(p: Pt, more: number): boolean { const m = this.pot.mouth; return ((p.x - m.x) / (MOUTH.rx + more)) ** 2 + ((p.y - m.y) / (MOUTH.ry + more)) ** 2 < 1 }
  private grab(it: Ingredient, p: Pt): void {
    this.touched(); this.rules.touched?.(p)
    it.before = { place: it.place, slot: it.slot, seat: it.seat, p: this.p, turned: 0 }
    it.finger = p
    this.reader.start(p); this.stroke = { turn: 0, done: false, lifted: false }; this.pending = 0
    if (this.auto?.settling) this.auto = null
    if (this.cur === it) { this.cur = null; const next = this.in('pot').filter(x => x !== it).at(-1); if (next) { next.peek = 0.7; this.g.after(0.25, () => this.g.sfx('bubble', { pitch: 1.5, vol: 0.5 })) } }
    if (it.place === 'line') { this.line.tie(it.slot, false); this.line.tug(it.slot, -60) }
    this.leaveBobs(it)
    it.flight = null; it.sprite.rot = 0; it.place = 'hand'; it.cheerUp()
    it.feel('wow', 0.5)
    this.g.sfx('grab', { pitch: 1.1 })
    this.rules.grabbed?.(it)
  }
  private carry(it: Ingredient, p: Pt): void {
    const b = it.before
    it.finger = p; this.movedAt = this.g.clock.now
    if (!b) return
    // Circled round about the soup for half a turn: she wants to stir, not to carry.
    if (b.place !== 'surface' || this.idle) return
    const d = this.reader.move(p)
    if (it.place !== 'hand') { this.stir(d); return }
    if (!this.soupNear(p, 200)) { b.turned = 0; this.reader.start(p); return }
    b.turned += d
    if (Math.abs(b.turned) < 180) return
    it.place = 'surface'; this.cur = it; this.p = b.p
    this.fitHit(it); this.enterBobs(it); this.plop(it)
    this.stir(b.turned)
  }
  private letGo(it: Ingredient, cancelled: boolean): void {
    it.mayDrop = it.place === 'hand' && !cancelled && !this.idle
    if (it.place === 'hand') this.putBack(it); else this.stroke.lifted = true
  }
  /** Back to where it was taken from. */
  private putBack(it: Ingredient): void {
    const b = it.before!
    it.place = b.place
    const t = this.target(it), far = Math.hypot(it.sprite.x - t.x, it.sprite.y - t.y) > 24, o = { d: far ? 0.36 : 0.12, h: far ? 50 : 0 }
    if (b.place !== 'surface') { this.send(it, b.place, { ...o, land: () => { if (b.place === 'line') this.rules.hung?.(it) } }); return }
    if (this.cur) { this.send(it, 'pot', o); return }
    this.cur = it; this.p = Math.max(0.3, Math.min(0.7, b.p))
    this.send(it, 'surface', o)
  }
  /** Let go for real. `letGo` has already sent it home; this changes its mind. */
  private drop(it: Ingredient): void {
    if (!it.mayDrop) return
    const at = it.finger!, body = { x: it.sprite.x, y: it.sprite.y }, near = (p: Pt, r: number) => Math.min(Math.hypot(at.x - p.x, at.y - p.y), Math.hypot(body.x - p.x, body.y - p.y)) <= r
    if (this.cur === it) this.cur = null
    if (this.rules.dropped?.(it, near)) return
    const pegs = this.l.pegs.slice(0, this.rules.pegs ?? 5), j = pegs.map((p, i) => ({ i, d: Math.min(Math.hypot(at.x - p.x, at.y - p.y), Math.hypot(body.x - p.x, body.y - p.y)) })).sort((a, b) => a.d - b.d)[0]
    if (j.d <= PEG_REACH) this.hangOn(it, j.i)
    else if (this.soupNear(at, SOUP_REACH) || this.soupNear(body, SOUP_REACH)) this.intoSoup(it)
    else if (it.slot >= 0) this.send(it, 'line', { land: () => this.rules.hung?.(it) })
    else this.send(it, 'cloth')
  }
  private firstFree(above = -1): number { const used = new Set(this.members.map(it => it.slot)); return [0, 1, 2, 3, 4].find(i => i > above && !used.has(i)) ?? -1 }
  /** No place for a sixth one. */
  private refuse(it: Ingredient): void { this.g.sfx('gegir'); void this.pot.rig.squash(0.14); this.pot.flash('cheeky', 0.8); it.feel('wow', 0.8); this.send(it, 'cloth', { d: 0.55, h: 170, spin: -360 }); this.g.miss(undefined, { quiet: true }) }
  /** Hangs on peg `j`, trading places with whoever that peg belongs to. */
  private hangOn(it: Ingredient, j: number): void {
    const owner = this.of(j), from = it.slot
    if (owner && owner !== it) {
      if (from < 0) {
        if (owner.place === 'line') { owner.slot = -1; owner.seat = it.seat; this.line.tie(j, false); this.send(owner, 'cloth') }
        else { const free = this.firstFree(); if (free < 0) { this.refuse(it); return } owner.slot = free }
      } else {
        owner.slot = from
        if (owner.place === 'line') { this.line.tie(j, false); this.send(owner, 'line', { d: 0.42, h: 70, land: () => this.rules.hung?.(owner) }) }
      }
    }
    if (from < 0) this.interrupt()
    it.slot = j; it.seat = -1
    this.g.hit()
    this.send(it, 'line', { d: 0.16, h: 0, land: () => this.rules.hung?.(it) })
  }
  /** Two that hang trade places. */
  swap(a: Ingredient, b: Ingredient): void {
    [a.slot, b.slot] = [b.slot, a.slot]
    for (const [it, h] of [[a, 90], [b, 50]] as const) this.send(it, 'line', { d: 0.5, h, land: () => this.rules.hung?.(it) })
  }
  /** Pushes whoever bobs under. */
  dunk(): void {
    const it = this.cur
    if (!it) return
    this.cur = null; this.leaveBobs(it); it.place = 'pot'; it.flight = null; it.sprite.visible = false
  }
  /** Lets somebody look out of the soup, half in, half out. */
  halfOut(it: Ingredient): void { this.cur = it; this.p = 0.5; it.place = 'surface'; this.fitHit(it); it.sprite.scale = SIZE.surface; this.enterBobs(it) }
  /** Bobs half out. It trades turns with the one that was next, and pushes under whoever bobs already. */
  intoSoup(it: Ingredient): void {
    // No place for a sixth one. Whoever bobs goes on bobbing, and a show goes on, as if nothing had happened.
    if (it.slot < 0 && this.members.length >= 5) { this.refuse(it); return }
    this.interrupt()
    if (this.cur !== it) this.dunk()
    const next = this.in('line').find(x => x !== it)
    if (it.slot < 0) {
      const last = this.in('pot').at(-1)?.slot ?? -1
      if (next && next.slot > last) { it.slot = next.slot; next.slot = this.firstFree(next.slot) >= 0 ? this.firstFree(next.slot) : this.firstFree(); this.send(next, 'line', { d: 0.4, h: 60 }) }
      else {
        if (this.firstFree(last) < 0) this.in('pot').forEach((x, i) => { x.slot = i })
        it.slot = this.firstFree(this.in('pot').at(-1)?.slot ?? -1)
      }
    } else if (next && next.slot < it.slot) {
      const s = it.slot
      it.slot = next.slot; next.slot = s; this.line.tie(it.slot, false)
      this.send(next, 'line', { d: 0.42, h: 70, land: () => this.rules.hung?.(next) })
    }
    it.seat = -1; this.cur = it; this.p = 0.5
    this.g.hit()
    this.send(it, 'surface', { d: 0.24, h: 40 })
  }
  /** Tapped: it shows what it can do. */
  trick(it: Ingredient): void {
    const { g } = this, s = it.sprite
    this.touched()
    it.feel('joy', 0.9)
    for (let i = 0; i < NOTES; i++) g.after(i * 0.085, () => this.tune.play(it.kind, i, 0, 0.7))
    if (it.kind === 'trumpet') { void s.squash(0.3); g.sfx('melodi-duut', { pitch: 1.25, vol: 0.7 }) }
    else if (it.kind === 'top') { void s.wobble(70); g.sfx('whoosh', { pitch: 1.4, vol: 0.5 }) }
    else if (it.kind === 'ice') { it.feel('brr', 0.9); void s.shake(18); g.sfx('rustle', { pitch: 1.3 }) }
    else if (it.kind === 'balloon') void s.hop(64, 0.8)
    else if (it.kind === 'feather') { void s.wobble(26); g.sfx('minik-kikir', { pitch: 0.9, vol: 0.7 }) }
    else { void s.hop(30, 0.4); g.sfx('pop', { pitch: 1.2, vol: 0.5 }) }
    if (it.place === 'line') it.vy += 260
  }

  // ------------------------------------------------------------------ performing

  perform(kinds: readonly Kind[], o: ShowOpts = {}): Show {
    this.show?.stop()
    this.pending = 0
    const all = [...(o.before ?? []), ...kinds], both = (a: Kind, b: Kind) => all.includes(a) && all.includes(b)
    this.show = new Show(this.g, this.pot, this.tune, kinds, {
      ...o,
      // A joke that only two can make takes its time, even if she stirs on.
      savour: both('top', 'balloon') || both('ice', 'trumpet'),
      onStep: (k, i) => { if (isRascal(k)) this.joke(k); o.onStep?.(k, i) },
      onEnd: () => { this.served = true; this.grace = PAST_END; o.onEnd?.() },
      onTogether: () => {
        if (both('top', 'balloon')) this.pot.wearWig(true)
        o.onTogether?.()
      },
    })
    return this.show
  }
  /** However it came to be cooked, no soup is left without its show: if nobody else calls for it, it comes by itself. */
  private serve(dt: number): void {
    if (!this.isCooked) this.served = false
    const waits = this.isCooked && !this.served && !this.performing && !this.idle && !this.stirring && this.whirl <= 0 && !this.in('pot').some(it => it.flying)
    this.unserved = waits ? this.unserved + dt : 0
    if (this.unserved > SERVE_AFTER) { this.unserved = 0; this.rules.cooked?.() }
  }
  /** Döndü has something to say about every habit, once a session. */
  private joke(kind: Kind): void { const line = JOKES[kind]; if (line) this.talk.once(line) }

  // ------------------------------------------------------------------ hints

  /** Once round, for the ghost hand: clockwise cooks, anticlockwise un-cooks. */
  circle(way: 1 | -1): Move {
    const { grip } = this.l, pts: Pt[] = []
    for (let i = 0; i <= 26; i++) { const a = -Math.PI / 2 + (way * i * Math.PI * 2) / 24; pts.push({ x: grip.x + Math.cos(a) * GHOST_R, y: grip.y + Math.sin(a) * GHOST_R }) }
    return { path: pts }
  }
  /** Waits until no finger is at work, but not for long: a child who stirs on and on wants the next soup, too. A thumb that only lies there holds nothing up. */
  async handsOff(): Promise<void> { const { clock, input } = this.g, until = clock.now + 1.2; await this.g.until(() => !input.busy || clock.now - this.movedAt > STILL || clock.now > until) }

  // ------------------------------------------------------------------ sound and light of stirring

  private gurgle(deg: number, back: boolean): void {
    this.bubbled += deg
    if (this.bubbled > 105) { this.bubbled = 0; if (back) this.g.tone({ from: 620, to: 250, dur: 0.15, attack: 0.13, vol: 0.13 }); else this.g.sfx('bubble', { pitch: this.g.rnd.float(0.6, 1), vol: 0.5 }) }
  }
  private sparkle(deg: number): void {
    this.slosh += deg
    if (this.slosh < 70) return
    this.slosh = 0
    const p = this.finger?.at ?? this.pot.mouth
    this.g.burst(p.x, p.y, { n: 5, shape: ['star', 'dot'], colors: [P.flameHot, P.shine, '#ffffff'], power: 210, size: 15, life: 0.6 }); this.g.sfx('sparkle', { pitch: this.g.rnd.float(0.9, 1.3), vol: 0.25 })
  }

  // ------------------------------------------------------------------ colours

  private colourNow(): string {
    const veg = (list: Ingredient[]) => { const v = list.filter(it => !isRascal(it.kind)).at(-1)?.kind; return v ? SOUP[v as keyof typeof SOUP] : SOUP.water }
    const inside = this.in('pot'), without = veg(inside)
    if (!this.cur || isRascal(this.cur.kind)) return without
    return blend(without, veg([...inside, this.cur].sort((a, b) => a.slot - b.slot)), Math.max(0, Math.min(1, 1.15 - this.p * 1.3)))
  }

  // ------------------------------------------------------------------ every frame

  private tick(dt: number): void {
    const { pot } = this
    let did = 0
    // A quick finger is gone before the spoon has caught up with it.
    if (this.stroke.lifted && !this.pending) this.settle()
    if (this.whirl > 0) {
      // The spoon is beyond anybody's control.
      this.whirl -= dt
      did = this.whirlWay * 1150 * dt * Math.max(0.15, this.whirl / 0.8); this.spoon += did
      if (this.pending) { this.sparkle(Math.abs(this.pending)); this.pending = 0 }
    } else if (this.auto) {
      const a = this.auto, d = Math.min(a.left, 430 * dt)
      a.left -= d
      if (a.left <= 0.01 || (a.settling && (a.settling !== this.cur || this.idle))) this.auto = null
      if (!a.settling || this.auto) { did = d * a.way; this.advance(did, true) }
    } else if (this.pending) {
      const d = Math.sign(this.pending) * Math.min(Math.abs(this.pending), FASTEST * dt)
      this.pending = Math.abs(this.pending - d) < 0.05 ? 0 : this.pending - d
      did = d; this.advance(d)
      // The spoon drifts to where the finger is on its circle.
      const a = this.reader.angle(Math.sign(d))
      if (a !== null) { const off = ((((a - this.spoon + 180) % 360) + 360) % 360) - 180; this.spoon += Math.max(-130, Math.min(130, off * 4)) * dt }
    }
    this.vel += (did / Math.max(dt, 1e-4) - this.vel) * Math.min(1, dt * 11)
    this.watchScribble(dt)
    if (!this.stirring && !this.finger) this.strain *= Math.max(0, 1 - dt * 2.5)
    if (this.cur && !this.stirring && !this.finger && !this.auto) this.p += (0.5 - this.p) * Math.min(1, dt * 5)

    if (this.show) { this.show.speed += (1 - this.show.speed) * Math.min(1, dt * (Math.abs(this.vel) > 60 ? 0 : 4)); this.show.update(dt) }
    this.serve(dt)
    if (this.performing || Math.abs(this.vel) > 25) this.playedAt = this.g.clock.now
    const hush = this.g.clock.now - this.playedAt < 0.9
    if (hush !== this.hushed) { this.hushed = hush; this.g.musicLevel(hush ? 0 : 1, hush ? 0.15 : 1.4) }
    if (!this.performing) this.mild()
    const back = this.vel < -25
    this.world.update(dt, Math.abs(this.vel) < 25 ? 1 : back ? -1.5 + this.vel / 110 : 1.5 + this.vel / 110)
    pot.soupColour(this.colourNow()); pot.wake(!!this.cur && !this.cur.flying)
    pot.foam(this.rules.closed ? 0 : Math.min(1, this.strain))
    pot.update(dt, this.world.tape, this.spoon)
    this.dondu.update(dt, this.spoon, this.stirring || this.whirl > 0, this.talk.dondu)
    placeSpoon(pot, this.dondu.hands, this.spoon, this.l)
    this.tune.hum(Math.min(1, Math.abs(this.vel) / 420))
    for (const it of this.crew) this.moveOne(it, dt)
    this.encourage(dt)
    this.line.update(dt, [0, 1, 2, 3, 4].map(i => this.crew.find(it => it.place === 'line' && it.slot === i) ?? null))
    for (const fn of this.extras) fn(dt)
  }
  private moveOne(it: Ingredient, dt: number): void {
    const big = it.sprite.scale > 0.78 * SIZE[it.place], free = big && (it.place === 'line' || it.place === 'cloth' || it.place === 'surface')
    it.touch.enabled = free; it.drag.enabled = (free && !this.idle) || it.place === 'hand'
    if (it.place === 'away') return
    if (it.place === 'line') it.spring(dt)
    if (it.place === 'hand') { it.update(dt, { x: it.sprite.x, y: it.sprite.y }); return }
    if (it.flight) { it.update(dt, this.target(it)); return }
    const bob = this.l.bob.x
    if (it.place === 'surface') {
      const t = this.g.clock.now, sway = Math.sin(t * 2.6)
      it.update(dt, { x: bob + Math.cos((this.spoon * Math.PI) / 180) * 7, y: this.bobY(this.p) + sway * 4 })
      it.sprite.rot = Math.sin((this.spoon * Math.PI) / 180) * (this.stirring ? 9 : 0) + sway * 3
    } else if (it.place === 'pot' && it.peek > 0) {
      // Peeps out, sees that it is not its turn, and ducks.
      it.peek -= dt
      if (this.cur || it.peek <= 0) { it.peek = 0; this.leaveBobs(it); it.sprite.visible = false; return }
      if (!it.inSoup) this.enterBobs(it)
      it.update(dt, { x: bob, y: this.bobY(0.42 * Math.sin(Math.min(1, (0.7 - it.peek) / 0.7) * Math.PI)) })
    } else it.update(dt, this.target(it))
  }
  /** While a rascal is in, its habit shows a little. The pot stays on the ground as long as somebody stirs. */
  private mild(): void {
    const inside = new Set(this.in('pot').map(it => it.kind)), at = this.stirring || this.fingerDown, busy = at || !!this.cur
    if (this.boast && (at || !inside.has(this.boast.kind) || this.g.clock.now > this.boast.until)) this.boast = null
    for (const r of RASCALS) this.pot.want[r] = r === this.boast?.kind ? 1 : inside.has(r) ? (r === 'balloon' && busy ? 0 : MILD) : 0
  }
  /** Shows its habit off for a moment, until somebody puts a finger on the meadow. */
  showOff(kind: Rascal, sec: number): void { this.boast = { kind, until: this.g.clock.now + sec }; this.pot.act(kind) }
  /** The next one to go in stands on tiptoe like a diver. */
  private encourage(dt: number): void {
    if ((this.tiptoe -= dt) > 0) return
    this.tiptoe = 1.5
    const next = this.in('line')[0]
    if (next && !this.cur && !this.stirring && !next.flying && !this.idle && !this.performing) { void next.sprite.squash(-0.13); next.vy -= 70 }
  }
  /** A scribble is not a circle, but it must not be for nothing either: every now and then one goes by itself. */
  private watchScribble(dt: number): void {
    const f = this.finger, moved = f ? f.way - this.gone : 0
    this.gone = f?.way ?? 0
    this.net *= Math.max(0, 1 - dt * 1.3)
    if (!f || this.idle || this.auto || Math.abs(this.net) > 75) { this.restless = Math.max(0, this.restless - dt * 2); return }
    if (moved < 1.5) return
    this.restless += dt
    if (Math.floor(this.restless * 5) !== Math.floor((this.restless - dt) * 5)) this.g.sfx('swish', { pitch: 0.6, vol: 0.3 })
    if (this.restless < 2.5) return
    this.restless = 0
    this.auto = { left: this.perStep, way: this.rules.way?.() ?? 1 }
  }
}
