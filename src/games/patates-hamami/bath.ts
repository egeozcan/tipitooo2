import { type Control, type DragControl, type Game, type Pt, type Sprite } from '../../kit'
import { layoutOf } from './layout'
import { L } from './lines'
import { Machine } from './machine'
import { P } from './palette'
import { Potato } from './potato'
import { KINDS } from './potato-art'
import { doorLeaf } from './props-art'
import { Rope } from './rope'
import { obeys, picturesOf, type RopeKind } from './rules'
import { Scene } from './scene'
import { Hall, HUSHED, SLEEPY } from './sound'
import { Curtain, Spare } from './spare'
import { Tellak } from './tellak'
import type { Wear } from './wear'

/** What a pull means at the moment: a puzzle round and the playground answer differently. */
export interface Rules {
  /** The gang starts to gulp. */
  started?: (gang: Potato[], rope: Rope) => void
  /** One of them hits the foam. */
  landed?: (p: Potato) => void
  /** All are under. Bring them up again; resolves when the next pull may start. */
  settle: (gang: Potato[], rope: Rope) => Promise<void>
  /** The rope moved nobody. */
  nobody: (rope: Rope) => Promise<void>
  /** Somebody was dressed by the child. */
  given?: (p: Potato, w: Wear) => void
  /** The child keeps trying to carry him to the water: the hand should show the rope that does it. */
  tugged?: (p: Potato) => void
  /** A spare was tapped rather than dragged. */
  spareTapped: (s: Spare) => void
  golden: () => void
  door: () => void
  /** How many things a potato can wear. */
  limit: number
}

interface RopeSpec { rule: RopeKind; hook: number }
/** A finger this far from where it landed on a potato wants to carry him off. */
const TUG = 30
/** What somebody says whom no rope can move. He must not claim to wear nothing with a flower on his head. */
export const lonelyLine = (p: Potato): string => (p.wears.length ? L.patates.forgot : L.patates.andMe)
const call = (r: RopeKind): string => (r.kind === 'pair' ? L.tellak.both : L.tellak[r.kind === 'not' ? 'without' : 'with'][r.a])

/** The whole bathhouse: actors, ropes, spares, and the one machine that lets a gang fall. */
export class Bath {
  readonly scene: Scene; readonly hall: Hall; readonly machine: Machine; readonly tellak: Tellak
  readonly potatoes: Potato[]
  /** Those who take part in this round. */
  crew: Potato[] = []
  ropes: Rope[] = []
  spares: Spare[] = []
  readonly golden: Rope
  readonly curtains: Curtain[]
  readonly exit: Sprite
  rules!: Rules
  /** Ropes, spares and potatoes answer. */
  live = false
  /** The rope whose gang is falling; the golden one until the finale is over. */
  active: Rope | null = null
  /** When the child last touched anything, in clock seconds. */
  touchedAt = 0
  /** Every touch, for the hints. */
  onTouch: () => void = () => {}
  /** Somebody tried to carry a potato to the water, for the n-th time since the last pull or gift. */
  onTug: (n: number) => void = () => {}
  private tugs = 0
  /** The spare that is up for giving just now. */
  private offered: Spare | null = null
  private queue: Rope | null = null
  private leaf: Sprite
  private controls: Control[] = []
  private saidAt = new Map<string, number>()
  /** When somebody last made small talk. */
  private chatAt = -99

  constructor(readonly g: Game) {
    this.scene = new Scene(g); this.hall = new Hall(g); this.machine = new Machine(g, this.scene)
    this.tellak = new Tellak(g, this.scene, this.machine, this.hall)
    this.potatoes = Array.from({ length: KINDS }, (_, i) => new Potato(g, this.scene, this.machine, this.hall, i))
    this.golden = new Rope(g, this.scene, 'everybody', 3, this.ropeCalls)
    this.curtains = [0, 1, 2].map(i => new Curtain(g, this.scene, i))
    this.exit = g.add('', { parent: this.scene.on.wall, hitRect: [-62, -84, 124, 158] })
    this.leaf = g.add(doorLeaf(), { parent: this.exit, x: -50 })
    this.wire()
    // Whoever comes up while a spare is waiting holds out his arms, too.
    g.tick(() => { const o = this.offered; for (const p of this.crew) p.begging = !!o && p.state === 'up' && !p.wears.includes(o.wear) })
    g.onLayout(() => {
      const l = layoutOf(g)
      this.exit.at(l.exit.x, l.exit.y)
      for (const p of this.potatoes) p.place()
    })
  }

  // ------------------------------------------------------------------ who is where

  get running(): boolean { return this.active !== null }
  get standing(): Potato[] { return this.crew.filter(p => p.state === 'up') }
  /** Those a rope would move now: on the plank or on the way up to it, from left to right. */
  gang(r: Rope): Potato[] { return this.crew.filter(p => (p.state === 'up' || p.state === 'climb') && (r.rule === 'everybody' || obeys(p.wears, r.rule))).sort((a, b) => a.door - b.door) }
  ropesOf(p: Potato): Rope[] { return this.ropes.filter(r => r.rule !== 'everybody' && obeys(p.wears, r.rule)) }
  /** The same, the nearest one first. */
  nearRopes(p: Potato): Rope[] { return this.ropesOf(p).sort((a, b) => Math.abs(a.x - p.sprite.x) - Math.abs(b.x - p.sprite.x)) }

  // ------------------------------------------------------------------ talking

  /** A line that matters: cuts off whoever is talking. */
  say(line: string): void { void this.g.say(line) }
  /** A remark: only if nobody is talking, and not the same one again within `rest` seconds. */
  remark(line: string, rest = 9): boolean {
    const { g } = this, last = this.saidAt.get(line) ?? -99
    if (g.isTalking || g.clock.now - last < rest) return false
    this.saidAt.set(line, this.chatAt = g.clock.now)
    void g.say(line)
    return true
  }
  /** The answer to what the child is just doing: cuts off small talk, but lets Tipi and Tellak finish. Not again within `rest` seconds. */
  private answer(line: string, rest: number): void {
    const { g } = this, { now } = g.clock
    if (now - (this.saidAt.get(line) ?? -99) < rest) return
    const queue = g.isTalking && now - this.chatAt > 3
    this.saidAt.set(line, now)
    if (!queue) this.chatAt = now
    void g.say(line, { queue })
  }

  // ------------------------------------------------------------------ touch

  private touch(): void { this.touchedAt = this.g.clock.now; this.onTouch() }
  private wire(): void {
    const { g } = this
    for (const p of this.potatoes) this.controls.push(this.wirePotato(p))
    this.controls.push(
      g.tap(this.tellak.sprite, () => { this.touch(); if (this.tellak.seated) void this.tellak.pat() }),
      g.tap(this.exit, () => { this.touch(); this.rules.door() }),
      g.surface({ yields: true, down: p => { this.touch(); this.poke(p) } }),
      this.golden.drag,
    )
  }
  private wirePotato(p: Potato): DragControl {
    const { g } = this, s = p.sprite
    const home = (): Pt => ({ x: layoutOf(g).doors[p.door], y: layoutOf(g).plank + 3 })
    /** `deaf`: this touch was for something else (a spare, a swimmer). `touches` counts them, for what is said a moment later. */
    let start: Pt = { x: 0, y: 0 }, tugging = false, deaf = false, touches = 0
    return g.drag(s, {
      lift: 1.05, quiet: true, front: false, home: false,
      // He never leaves his trapdoor; he only stretches after the finger.
      limit: () => (p.state === 'up' ? home() : { x: s.x, y: s.y }),
      onGrab: pt => {
        this.touch(); start = pt; tugging = false; deaf = true
        const my = ++touches
        if (p.state === 'pool') { p.dropBack(); return p.duck() }
        if (p.state !== 'up') return
        const spare = this.spares.find(x => x.hovering)
        if (spare) { if (!p.wants(spare.wear, this.rules.limit)) { g.sfx('hmm'); void s.shake(9) } else void spare.give(p); return }
        deaf = false
        this.tickle(p)
        // A finger that goes on to drag him gets a better answer than this.
        g.after(0.2, () => { if (my === touches && !tugging && p.state === 'up') this.chat(p) })
      },
      onMove: pt => {
        const dx = pt.x - start.x, dy = pt.y - start.y
        if (deaf || p.state !== 'up' || (!tugging && Math.hypot(dx, dy) < TUG)) return
        if (!tugging) { tugging = true; this.notMe(p) }
        p.stretch(dx, dy)
      },
      onEnd: cancelled => {
        if (p.state !== 'up') { p.dropBack(); return void s.to({ scale: 1 }, { d: 0.15 }) }
        void s.to({ ...home(), scale: 1 }, { d: 0.5, ease: 'elastic' })
        if (!tugging) return
        this.pointOut(p)
        if (cancelled) return
        if (++this.tugs > 1) this.rules.tugged?.(p)
        this.onTug(this.tugs)
      },
    })
  }
  /** Somebody tries to drag him into the water. */
  private notMe(p: Potato): void {
    this.g.sfx('boing', { pitch: 0.8, vol: 0.6 })
    this.answer(this.ropesOf(p).length ? L.patates.theRope : lonelyLine(p), 3)
  }
  /** Let go again: he shakes his head and points at the rope that would do it, and his ropes swing. Who has no rope looks for something to wear. */
  private pointOut(p: Potato): void {
    const { g } = this, list = this.nearRopes(p)
    p.refuse(list.length ? { x: list[0].x, y: layoutOf(g).medal } : null)
    g.after(0.8, () => {
      if (p.state !== 'up' || this.running) return
      list.forEach((r, i) => { if (!r.gone) { r.swing(r.x < p.sprite.x ? -2.2 : 2.2); g.sfx('ding', { pitch: 1 + r.hook * 0.12 }); if (!i) g.fx.ring(r.x, layoutOf(g).medal, 96, P.gold, 0.6) } })
      if (!list.length) for (const s of this.spares) void s.sprite.hop(18, 0.35)
    })
  }
  /** Touched: he laughs, and shows which ropes he listens to. */
  private tickle(p: Potato): void {
    this.g.sfx('kikir', { pitch: 1.15 - p.kind * 0.05 })
    if (p.muddy) p.scratch(1.2); else p.giggle()
    this.showRopes(p)
  }
  private chat(p: Potato): void {
    if (p.muddy) this.remark(L.patates.itchy)
    else if (this.rules.limit < 2) return
    else if (this.crew.some(x => x.muddy && x.state !== 'fall')) this.remark(L.patates.clean)
    // All the mud is washed off and now the clean ones beg: he wants to come too, and says how.
    else if (!this.ropesOf(p).length || !this.remark(L.patates.theRope)) this.remark(L.patates.usToo)
  }
  showRopes(p: Potato): void {
    const list = this.ropesOf(p)
    for (const r of list) this.machine.toRope(p.door, r.x, () => { r.swing(this.g.rnd.pick([-1, 1])); this.g.sfx('ding', { pitch: 1 + r.hook * 0.12, vol: 0.5 }) })
    if (!list.length && p.muddy) p.puzzled()
  }
  /** Everything that is only there to be poked: windows, foam, curtains, tiles. */
  private poke(p: Pt): void {
    const { g } = this, l = layoutOf(g), w = l.windows.findIndex(x => Math.hypot(x.x - p.x, x.y - p.y) < 62)
    const niche = this.curtains.find(c => c.shut && Math.hypot(l.niches[c.niche].x - p.x, l.niches[c.niche].y - p.y) < 68)
    if (w >= 0) { this.hall.ting(1 + w * 0.2); this.scene.nudge(w) } else if (niche) niche.tickle()
    else if (p.y > l.foamBack - 14) {
      g.sfx('fis', { pitch: 0.9 + g.rnd.next() * 0.3 })
      g.burst(p.x, p.y, { n: 12, shape: ['bubble', 'dot'], colors: ['#fff', '#fff', P.foam2], power: 210, gravity: -40, size: 22, life: 0.9 })
    } else { g.sfx('drip', { pitch: 0.8 + g.rnd.next() * 0.5, vol: 0.7 }); g.fx.ring(p.x, p.y, 44, '#ffffff', 0.4) }
  }
  /** Switch every touchable thing on or off (the finale wants the whole screen for itself). */
  enable(on: boolean): void {
    for (const c of this.controls) c.enabled = on
    for (const r of this.ropes) r.drag.enabled = on
    for (const s of this.spares) s.enable(on)
  }

  // ------------------------------------------------------------------ ropes

  private ropeCalls = {
    press: (r: Rope) => {
      this.touch()
      this.cancelHover()
      if (r.wound) return
      for (const p of this.standing) p.glance(r.sprite)
      if (this.live) this.showGang(r)
    },
    slip: (r: Rope) => {
      const list = this.running ? [] : this.gang(r).filter(p => p.state === 'up')
      this.g.sfx('swish')
      for (const p of list) p.sigh()
      if (list.length) this.remark(L.patates.phew, 2)
    },
    release: (r: Rope) => {
      this.dim()
      this.g.after(0.9, () => { if (!this.ropes.some(x => x.pressed)) for (const p of this.standing) p.glance(null) })
    },
    fire: (r: Rope) => { this.tugs = 0; this.pull(r) },
  }
  /** Sparks run to everybody who belongs to the rope; what they wear lights up. */
  showGang(r: Rope): void {
    for (const p of this.gang(r)) {
      if (p.state !== 'up') continue
      this.machine.toDoor(r.x, p.door, () => {
        if (p.state !== 'up' || !(r.pressed || this.active === r || this.queue === r)) return
        this.mark(p, r); void p.sprite.wobble(6); this.g.sfx('tap', { pitch: 1 + p.door * 0.1, vol: 0.6 })
      })
    }
  }
  private mark(p: Potato, r: Rope): void {
    const k = r.rule
    p.glow(k === 'everybody' ? { wears: p.wears } : k.kind === 'not' ? { lacks: k.a } : { wears: picturesOf(k) })
  }
  /** Of those who stand, only the gang of a rope that is held or waits stays lit: a light that says nothing any more would be a wrong clue. */
  private dim(): void {
    // The golden rope lights up everybody, also while he waits for the last one to hop onto the plank.
    if (this.active?.golden) return
    const r = [...this.ropes, this.golden].find(x => x.pressed && !x.wound) ?? this.queue, lit = r ? this.gang(r) : []
    for (const p of this.standing) if (r && lit.includes(p)) this.mark(p, r); else p.glow(null)
  }
  /** One pull runs, one waits; the rest only jingle. */
  private pull(r: Rope): void {
    const { g } = this
    if (r.wound) { this.hall.ting(1.3); r.swing(2); void this.tellak.wag(); return }
    if (!this.live) { g.sfx('bell', { pitch: 1.2 }); r.swing(); return }
    if (this.running) {
      if (this.queue) { g.sfx('bell', { pitch: 1 + r.hook * 0.1, vol: 0.6 }); r.swing() } else { this.queue = r; r.waiting = true; this.dim() }
      return
    }
    void this.run(r)
  }
  private async run(r: Rope): Promise<void> {
    this.active = r
    const { g } = this
    if (r.golden) this.rules.golden()
    else {
      const gang = this.gang(r)
      if (gang.length) await this.drop(gang, r)
      else await this.rules.nobody(r)
    }
    if (r.golden) return
    this.active = null
    const next = this.queue
    this.queue = null
    if (next) { next.waiting = false; if (this.live && !next.gone) void this.run(next) }
    this.dim()
    g.hit()
  }
  /** Forget the pull that waits. */
  clearQueue(): void { if (this.queue) { this.queue.waiting = false; this.queue = null; this.dim() } }

  async drop(gang: Potato[], r: Rope): Promise<void> {
    if (r.rule !== 'everybody') this.say(call(r.rule))
    this.rules.started?.(gang, r)
    await this.plunge(gang, r)
    this.g.music(SLEEPY)
    await this.rules.settle(gang, r)
  }
  /** The heart of it: gulp together, then through the trapdoors from left to right. Resolves when all are under. */
  async plunge(gang: Potato[], r: Rope): Promise<void> {
    const { g } = this, climbers = gang.filter(p => p.state === 'climb'), standers = gang.filter(p => p.state === 'up')
    const down = climbers.map(p => this.sink(p))
    if (standers.length) {
      g.music(HUSHED); g.sfx('gluk')
      for (const p of standers) { this.mark(p, r); void p.gulp() }
      await g.wait(1)
      down.push(...standers.map((p, i) => this.letGo(p, i * 0.14)))
    }
    await Promise.all(down)
  }
  /** Whoever swims or hangs on his cord hops back onto his trapdoor: the golden rope is for everybody, and nobody is left out. */
  async muster(): Promise<void> {
    await Promise.all(this.crew.filter(p => p.state !== 'up').map(p => p.hopUp(p.door * 0.03)))
  }
  /** Trapdoor open, potato down. */
  async letGo(p: Potato, delay: number): Promise<void> {
    if (delay) await this.g.wait(delay)
    this.hall.play('cat', { pitch: 0.9 + p.door * 0.05 })
    this.machine.open(p.door); this.machine.close(p.door, 0.75)
    await this.sink(p)
  }
  private async sink(p: Potato): Promise<void> { await p.fall(); this.rules.landed?.(p) }

  // ------------------------------------------------------------------ setting up

  /** New ropes at once, while steam hides everything. */
  setRopes(list: RopeSpec[]): void {
    for (const r of this.ropes) r.cut()
    this.hang(list)
    for (const r of this.ropes) r.hangNow()
  }
  /** The old ropes roll up, new ones roll down. */
  async swapRopes(list: RopeSpec[]): Promise<void> {
    const old = this.ropes
    this.ropes = []
    await Promise.all(old.map(r => r.rollUp()))
    this.hang(list)
    this.ropes.forEach((r, i) => void r.unroll(i * 0.12))
    this.regild()
  }
  private hang(list: RopeSpec[]): void {
    this.clearQueue()
    this.ropes = list.map(({ rule, hook }) => new Rope(this.g, this.scene, rule, hook, this.ropeCalls))
  }
  setSpares(pics: Wear[]): void {
    const { g } = this
    pics.forEach((w, niche) => {
      if (this.spares.some(s => s.niche === niche)) return
      const s = new Spare(g, this.scene, this.hall, this.tellak, w, niche, () => this.rules.limit, {
        standing: () => (this.live ? this.standing : []),
        offer: (x, on) => { this.touch(); if (on) { this.offered = x; this.cancelHover(x) } else if (this.offered === x) this.offered = null },
        tap: x => this.rules.spareTapped(x),
        given: (p, what, off) => { this.tugs = 0; this.regild(); this.rules.given?.(p, what); if (off.length) g.sfx('pop', { pitch: 0.8 }) },
      })
      this.spares.push(s)
      this.curtains[niche].open()
      void s.appear(0.2 + niche * 0.12)
    })
  }
  /** Only one spare hovers at a time, and none while a rope is pulled. */
  cancelHover(except?: Spare): void { for (const s of this.spares) if (s !== except) s.hover(false) }
  /** A picture everybody wears turns its rope to gold. */
  regild(): void { for (const r of this.ropes) r.gild(this.crew.length === KINDS && this.crew.every(p => r.rule !== 'everybody' && obeys(p.wears, r.rule))) }

  // ------------------------------------------------------------------ the wooden door

  /** 0 shut, 0.2 ajar, 1 open. */
  setDoor(to: number): void { void this.leaf.to({ sx: 1 - to * 0.78 }, { d: 0.4, ease: 'back' }) }
  /** Shut for now: tık tık, and steam comes through the cracks. */
  knock(): void {
    const { g } = this, l = layoutOf(g)
    g.sfx('knock', { pitch: 0.8 }); void this.exit.shake(5)
    g.burst(l.exit.x, l.exit.y - 40, { n: 9, shape: 'dot', colors: ['#fff', P.foam2], power: 130, gravity: -90, size: 26, life: 0.9, angle: -90, spread: 120 })
  }
}
