import { blob, C, type Control, ease, type Game, type Move, type Pt, type Sprite } from '../../kit'
import { Actor, type Spot } from './actor'
import { Folk } from './bathers'
import { lolly } from './costume'
import { Drop } from './drop'
import { Garland, type Doll } from './garland'
import { DEPTH, FIT, STANDING, TOWER, type Scene } from './layout'
import { L } from './lines'
import { P } from './palette'
import { Pictures } from './pictures'
import { fits, next, simulate, START, type Hole, type Hook, type Pic, type State } from './plan'
import { BATHERS, DIVERS, type Who } from './rig'
import { Scenery } from './scenery'
import { aside, type Opening } from './sheet'
import { BEACH, Sound } from './sound'
import { World } from './world'

/** What a fall came to. `torn`: the rows where the pose did not fit. */
interface Fall { states: State[]; torn: number[] }
/** Lets some time of a dive pass; `fn` gets 0…1. */
type Pass = (sec: number, fn?: (u: number) => void) => Promise<void>
/** Slow at both ends: a beat of hanging in the air at every sheet. */
const glide = (u: number) => u - (Math.sin(u * Math.PI * 2) / (Math.PI * 2)) * 0.82
/** Seconds of being stuck, of squeezing aside and of a last look: the joke in full, shorter where many sheets follow or on another try, and every further tear of the same dive. */
const JAM = { first: [0.6, 0.2, 0.1], tall: [0.5, 0.18, 0.06], again: [0.4, 0.18, 0.04], more: [0.16, 0.1, 0] } as const
/** Once something has torn nobody has to watch closely any more: seconds per sheet, and less after every further tear. */
const TUMBLE = (sheets: number, torn: number) => (sheets > 3 ? 0.4 : 0.5) * (torn > 1 ? 0.8 : 1)
/** Touches make a fall faster in two steps. */
const HASTE = [1, 1.7, 2.4] as const
export type Diver = (typeof DIVERS)[number]

/** The whole place with everybody in it, and the things that happen in every puzzle as well as in the show. */
export class Beach {
  readonly world: World
  readonly sound: Sound
  readonly pics: Pictures
  readonly divers = {} as Record<Diver, Actor>
  readonly folk: Folk[]
  readonly drop: Drop
  readonly garland: Garland
  readonly scenery: Scenery
  /** Behind the bathers and the tower, and where the rack is. */
  readonly parasolLayer: Sprite; readonly rackLayer: Sprite
  /** In front of everything: what comes close to the glass. */
  readonly front: Sprite
  diver: Actor
  /** She stands on the board and may be poked. */
  ready = false
  /** Who listens to what right now. */
  onPoke: () => void = () => {}
  onDrop: () => void = () => {}
  onRow: (row: number) => void = () => {}
  onPlan: (row: number, pic: Pic | null) => void = () => {}
  onSkip: () => void = () => {}
  onReturned: () => void = () => {}
  /** While this is set, every touch counts, whatever it hits. */
  onAnywhere: (() => void) | null = null
  /** What a scene does with a person who is touched. True if nothing else has to happen. */
  onPerson: ((a: Actor) => boolean) | null = null
  move: () => Move | null = () => null
  /** Beads at the top. */
  total = 4
  /** When somebody last touched something that matters, in game time. */
  touchedAt = 0
  private readyAt = 0
  private acting = 0
  /** Lines that should be heard only once in a session. */
  private heard = new Set<string>()
  /** Resolves when the latest of those lines is over. */
  spoken: Promise<void> = Promise.resolve()
  /** Somebody has fallen through the sheets in this visit. Nobody has to watch that in full twice. */
  seen = false
  /** Somebody is falling, and a touch may make it faster. */
  hurry: (() => void) | null = null

  constructor(readonly g: Game) {
    const layer = () => g.add('')
    this.seen = g.session > 0
    this.sound = new Sound(g)
    const strings = layer()
    this.parasolLayer = layer()
    const column = layer(), rack = (this.rackLayer = layer()), over = layer(), veil = layer()
    const swag = layer(), wet = layer()
    this.front = layer()
    this.world = new World(g, column, over)
    this.scenery = new Scenery(g, this.world, veil)
    this.pics = new Pictures(g, this.world, rack, {
      changed: (row, pic) => { this.touch(); this.changed(row, pic) },
      tapped: row => this.tapRow(row),
      touched: () => this.touch(),
      returned: () => this.onReturned(),
    })
    const pokes: [Sprite, Control][] = []
    for (const who of DIVERS) {
      const a = (this.divers[who] = new Actor(g, this.world, who, this.world.liftSlot, this.onLift))
      a.show(false)
      pokes.push([a.sprite, g.tap(a.sprite, () => this.tapDiver(a))])
    }
    this.diver = this.divers.nine
    this.folk = BATHERS.map((who, i) => new Folk(g, this.world, who, i, a => { this.touch(); return this.onPerson?.(a) ?? false }))
    this.drop = new Drop(g, wet, () => this.world.pool.tint, () => { this.touch(); this.onDrop() })
    this.garland = new Garland(g, strings, swag, g.load<Doll[]>('garland', []).filter(d => DIVERS.includes(d?.who as Diver) || BATHERS.includes(d?.who as never)), () => this.touch())
    this.world.rows.forEach((r, i) => pokes.push([r.hit, g.tap(r.hit, () => this.tapRow(i))]))
    g.surface({ yields: true, down: p => { if (!this.onAnywhere) this.splashAbout(p); this.touch() } })
    g.music(BEACH)
    g.nextMove(() => this.move())
    let hit = 0
    g.tick((dt, now) => {
      this.world.tick(dt, now); this.scenery.tick(now); this.pics.tick(dt, now)
      for (const a of this.actors) a.tick()
      for (const f of this.folk) f.tick(dt, now)
      this.drop.tick(now); this.garland.tick(dt, now)
      // Nobody can be poked who is hidden, or has slid out of the picture or under the home button while the camera looks down.
      for (const [s, tap] of pokes) { const at = this.world.near > 0.01 ? s.center() : null; tap.enabled = s.visible && (!at || (at.y > 0 && (at.y > 125 || at.x > 125))) }
      // A diver is easy to poke however small the tower is.
      // In the close-up they are big, and sit side by side.
      const r = this.world.near > 0.5 ? Math.round(Math.max(62, 58 / this.world.cam.s)) : Math.round(Math.max(84, 64 / this.world.cam.s))
      if (r !== hit) { hit = r; for (const who of DIVERS) this.divers[who].sprite.setHit(r) }
    })
  }
  get actors(): Actor[] { return [...DIVERS.map(w => this.divers[w]), ...this.folk.map(f => f.actor)] }
  touch(): void { this.touchedAt = this.g.clock.now; this.hurry?.(); this.onAnywhere?.() }
  /** Say something only the first time it is funny. */
  once(line: string, o?: { queue?: boolean; still?: () => boolean }): boolean {
    if (this.heard.has(line)) return false
    this.heard.add(line); this.spoken = this.g.say(line, o)
    return true
  }

  // ------------------------------------------------------------------ places

  readonly onLift: Spot = () => ({ x: TOWER, y: this.world.liftY + STANDING, s: 1 })
  readonly onBoard: Spot = () => ({ x: 0, y: STANDING, s: 1 })
  /** On the front rim of the pool, where everybody can see her take a bow: close to the glass, so she is as tall beside a high tower as beside a low one. */
  readonly onRim: Spot = () => { const s = Math.min(1.35, 1 / this.world.rest.s); return { x: 0, y: this.world.waterY + DEPTH + 2 + STANDING * s, s } }
  /** Among the bathers, on the glass. */
  readonly onDeckMiddle = (): Pt => { const { x, y } = this.folk[2].deck(); return this.world.toGlass({ x, y: y + 20 }) }
  sitting(x = 0, s = 1): Spot { return () => ({ x, y: this.world.waterY + DEPTH - 76 * s, s }) }
  floating(x = 0, s = 1): Spot { return () => ({ x, y: this.world.waterY + 22 + Math.sin(this.g.clock.now * 3 + x) * 5, s }) }
  /** Height of a falling diver: -1 is the board, 0, 1, 2 … the sheets, and the number of sheets is the water. */
  private fallY(p: number): number {
    const w = this.world, n = w.count, stop = (k: number) => (k < 0 ? STANDING : k >= n ? w.waterY + 50 : w.rowY(k))
    const k = Math.floor(p), t = p - k
    return p < -1 ? STANDING + (p + 1) * w.gap : stop(k) + (stop(k + 1) - stop(k)) * t
  }

  // ------------------------------------------------------------------ touches

  private tapDiver(a: Actor): void {
    this.touch()
    if (this.onPerson?.(a)) return
    if (a === this.diver && this.ready && this.g.clock.now - this.readyAt > 0.4) { this.ready = false; this.onPoke(); return }
    if (a === this.diver && !this.ready) this.onSkip()
    this.wink(a)
  }
  wink(a: Actor): void { a.fig.express('cheeky'); void a.sprite.pop(1.08); this.g.sfx('chirp', { pitch: 0.85 * this.sound.pitch(a.who), vol: 0.6 }) }
  tapRow(row: number): void {
    this.touch()
    if (this.pics.offer(row)) return
    this.g.sfx('creak', { pitch: 1 + row * 0.1 }); this.pics.rattle(row)
    void this.world.rows[row].storey.wobble(3); void this.world.rows[row].sheet.front.wobble(1.6)
    if (this.ready) this.perform(row); else this.onSkip()
    this.onRow(row)
  }
  private changed(row: number, pic: Pic | null): void {
    this.g.hit(); if (pic) this.sound.clip()
    if (this.ready && pic) this.perform(row)
    this.onPlan(row, pic)
  }
  /** A finger on the water, the pole, the sky: nothing stays silent. */
  private splashAbout(p: Pt): void {
    const { g, world: w } = this, q = w.toColumn(p), [l, r] = w.pool.walls
    if (q.x > l && q.x < r && q.y > w.waterY - 20 && q.y < w.waterY + DEPTH && w.pool.level > 0.5) {
      w.pool.rough = Math.max(w.pool.rough, 0.3); this.sound.plip(); g.fx.ring(p.x, w.toGlass({ x: 0, y: w.waterY + 8 }).y, 46, C.snow, 0.45)
      g.burst(p.x, p.y, { n: 4, shape: 'drop', colors: w.pool.splashColours(), power: 260, angle: -90, spread: 50, gravity: 900, life: 0.5, size: 14 })
    } else if (q.y < w.waterY - 20) { g.sfx('creak', { pitch: 1.5, vol: 0.4 }); this.scenery.breeze(); g.fx.ring(p.x, p.y, 34, C.snow, 0.3) }
    else { g.sfx('thud', { pitch: 1.6, vol: 0.4 }); g.burst(p.x, p.y, { n: 5, colors: [P.sand, '#E8C88F', P.cream], power: 190, angle: -90, spread: 80, gravity: 900, life: 0.45, size: 12 }) }
  }
  /** On the board she shows what she will be in this row. */
  perform(row: number): void {
    const plan = this.pics.plan, s = simulate(plan)[row]
    if (!s) return
    const a = this.diver, mine = ++this.acting
    this.sound.pose(this.soundOf(plan, row), a.who)
    a.strike(s); a.fig.express(s.flip ? 'wow' : 'happy'); void a.sprite.squash(-0.12); this.world.bounceBoard(3)
    this.g.after(1.15, () => { if (mine === this.acting && this.ready && a === this.diver) { a.upright(); a.fig.express('smile') } })
  }
  /** A bare hook repeats what was last heard. */
  private soundOf(plan: readonly Hook[], row: number): Pic { return plan.slice(0, row + 1).findLast(h => h !== null) ?? 'pencil' }

  // ------------------------------------------------------------------ up on the tower

  /** The next diver rides up and steps on the board: çın! */
  async arrive(who: Diver, quick = false): Promise<void> {
    const { world: w, g } = this, a = (this.diver = this.divers[who])
    this.acting++
    a.in(w.liftSlot).show(true); a.turn = a.tilt = a.up = 0; a.whirl = 1; a.state = START
    a.fig.tutu(0).lolly(false).wear(who).express('smile'); a.act('stand', 0)
    w.liftAt = 0; a.put(this.onLift)
    g.sfx('creak', { pitch: 1.4, vol: 0.5 }); g.tone({ from: 260, to: 620, dur: 0.5, vol: 0.06, wave: 'triangle' })
    await g.tween<World>(w, { liftAt: 1 }, { d: quick ? 0.5 : 0.65, ease: 'inOut' })
    await this.stepOut(a)
  }
  async stepOut(a: Actor): Promise<void> {
    a.in(this.world.topSlot)
    await a.go(this.onBoard, { d: 0.3, arc: 46 })
    this.world.bounceBoard(5); this.sound.ready()
    a.fig.express('happy')
    this.ready = true; this.readyAt = this.g.clock.now
    this.g.after(0.8, () => { if (this.ready && a === this.diver && a.fig.act === 'stand') a.fig.express('smile') })
  }

  // ------------------------------------------------------------------ the fall

  /**
   * Somebody falls through all sheets and reads the plan on the way. `row`: seconds per sheet; `dx`: lane beside the
   * fall line; `lead`: the camera and the whistle follow this one; `again`: not the first try at this puzzle, so there
   * is less to wait for; `tempo`: how fast time passes, for somebody else to change. A touch makes it faster as soon as
   * something has torn. Whoever has seen one fall need not watch the next ones in full either.
   */
  async fall(a: Actor, plan: readonly Hook[], holes: readonly Hole[], o: { row: number; dx?: number; size?: number; lead?: boolean; camera?: boolean; again?: boolean; tempo?: { k: number }; cut?: (s: State, row: number, at: { x: number; y: number }) => void }): Promise<Fall> {
    const { g, world: w, sound } = this, lane = o.dx ?? 0, size = o.size ?? FIT, f = { p: -1, dx: lane }, n = plan.length, torn: number[] = [], states: State[] = []
    let s = START, stuck = false, nth = 0, haste = 0
    const begun = g.clock.now, known = this.seen, pace = () => HASTE[haste] * (o.tempo?.k ?? 1)
    const pass = this.timed(pace)
    const hurry = () => {
      // The poke itself is often a double one.
      if (haste > 1 || !(known || torn.length) || g.clock.now - begun < 0.4) return
      haste++; g.sfx('whoosh', { pitch: 1 + haste * 0.3 }); void a.sprite.squash(-0.18)
    }
    if (o.lead && !o.tempo) this.hurry = hurry
    this.acting++
    a.upright(0.15, 'flail'); a.fig.express('wow'); void a.sprite.squash(0.3)
    w.bounceBoard(11); g.sfx('boing', { pitch: o.lead ? 1 : 1.3, vol: 0.8 })
    a.in(w.topSlot)
    const spot: Spot = () => ({ x: f.dx, y: this.fallY(f.p), s: size })
    void a.go(spot, { d: 0.18 })
    if (o.camera) void g.tween<World>(w, { run: 1 }, { d: 0.5, ease: 'inOut' })
    await g.tween<Actor>(a, { up: 62 }, { d: 0.19, ease: 'out' })
    void g.tween<Actor>(a, { up: 0 }, { d: 0.3, ease: 'in' })
    if (o.lead) sound.fall(a.who)
    const off = o.lead ? g.tick(() => { if (o.camera) w.look = this.fallY(f.p); sound.falling((f.p + 1) / (n + 1), stuck) }) : () => {}
    for (let i = 0; i < n; i++) {
      const hook = plan[i], sheet = w.rows[i].sheet
      s = next(s, hook); states.push(s)
      const now = s, d = (torn.length ? Math.min(o.row, TUMBLE(n, torn.length)) : o.row) * (i ? 1 : 0.92)
      void pass(d * 0.2).then(() => {
        w.flashRow(i); this.pics.flash(i)
        a.strike(now, Math.min(0.24, (d * 0.45) / pace())); sound.pose(this.soundOf(plan, i), a.who, o.lead ? 0.9 : 0.55)
        a.fig.express(now.flip ? 'wow' : 'happy')
      })
      if (a.who === 'topac') void this.pirouette(a, d * 0.86, pass)
      if (f.dx !== lane) void g.tween(f, { dx: lane }, { d: d * 0.55, ease: 'inOut' })
      await pass(d, u => { f.p = i - 1 + glide(u) })
      const at = () => w.toGlass({ x: f.dx, y: w.rowY(i) }), hole = holes[i]
      if (fits(s, hole)) {
        sound.fit(nth++)
        if (!hole && !sheet.holes.some(h => h.dx === lane && h.who === a.who && h.state.pose === s.pose && h.state.flip === s.flip)) { sheet.punch({ who: a.who, state: s, dx: lane, size }); g.burst(at().x, at().y, { n: 10, colors: [P.cream, P.edge, C.snow], power: 300, life: 0.6, size: 14 }) }
        else { void sheet.front.squash(-0.035); g.fx.ring(at().x, at().y, 90 * w.cam.s, C.snow, 0.35) }
        o.cut?.(s, i, at())
      } else {
        const [jam, slip, look] = JAM[torn.length ? 'more' : o.again ? 'again' : n > 2 ? 'tall' : 'first'], nr = torn.length
        torn.push(i); stuck = true
        sheet.bulge(); sound.jam(nr); void a.sprite.squash(0.16); a.fig.express('wow'); w.shake(6)
        await pass(jam)
        a.fig.express('cheeky'); g.sfx('squeak', { pitch: 0.7 + nr * 0.15 })
        g.clock.stop(f, ['dx'])
        const x = f.dx
        await pass(slip, u => { f.dx = x + (lane + aside(a.who) - x) * ease.back(u) })
        if (look) await pass(look)
        sound.rip(nr); sheet.punch({ who: a.who, state: s, dx: lane + aside(a.who), torn: true }); w.shake(9)
        a.fig.tutu(torn.length); stuck = false
        g.burst(at().x, at().y, { n: 22, colors: [P.cream, P.edge, C.snow], power: 460, life: 0.9, size: 20 })
      }
      a.in(sheet.slot)
    }
    if (f.dx !== lane) void g.tween(f, { dx: lane }, { d: 0.26, ease: 'inOut' })
    if (o.lead && plan.every(h => h === null) && w.scene === 'show') await this.readOnTheWay(a, f, n, pass)
    else await pass(torn.length ? 0.26 : 0.3, u => { f.p = n - 1 + u })
    off(); sound.quiet()
    if (this.hurry === hurry) this.hurry = null
    this.seen = true
    a.in(w.poolSlot)
    return { states, torn }
  }
  /** Time that runs `pace()` times as fast, asked anew on every frame. */
  timed(pace: () => number): Pass {
    return (sec, fn) => new Promise(done => {
      let t = 0
      const stop = this.g.tick(dt => { t = Math.min(1, t + (dt * pace()) / sec); fn?.(t); if (t >= 1) { stop(); done() } })
    })
  }
  /** Topaç turns like a top between two sheets and faces us at the next. */
  private async pirouette(a: Actor, d: number, pass: Pass): Promise<void> {
    await pass(d, u => { const t = Math.PI * 4 * ease.out(u); a.whirl = Math.cos(t); a.fig.spin(t * 90) })
    a.whirl = 1
  }
  /** No pictures at all: there is time to read the paper. It carries her like a parachute. */
  private async readOnTheWay(a: Actor, f: { p: number; dx: number }, n: number, pass: Pass): Promise<void> {
    const { g } = this
    a.upright(0.15, 'hold'); a.fig.express('yum').paper(true); g.sfx('rustle')
    const off = g.tick((_, now) => { a.tilt = Math.sin(now * 5) * 9 })
    await pass(1.05, u => { f.p = n - 1 + u })
    off(); a.tilt = 0; a.fig.paper(false)
  }

  // ------------------------------------------------------------------ the pool

  /** Silence. Then the whole pool leaves, and she sits in a puddle. Resolves when the water hangs in the sky. */
  async cumburlop(a: Actor, show: boolean): Promise<void> {
    const { g, world: w } = this, at = () => w.toGlass({ x: 0, y: w.waterY })
    this.sound.plip(); w.pool.rough = 0.12
    g.fx.ring(at().x, at().y, 60, C.snow, 0.5)
    a.act('ball', 0.12)
    await a.go(() => ({ x: 0, y: w.waterY + 64, s: 1 }), { d: 0.12 })
    g.burst(at().x, at().y + 20, { n: 5, shape: 'bubble', colors: [C.snow], power: 90, gravity: -160, life: 0.5, size: 16 })
    await g.wait(show ? 0.28 : 0.4)
    this.boom(false, show)
    a.upright(0.16, 'sit'); a.fig.express('wow', [0, -1])
    void a.go(this.sitting(), { d: 0.22, ease: 'bounce' })
    await w.pool.blow(() => { const p = w.toColumn(this.drop.spot); return { x: p.x, y: p.y - w.waterY } })
    this.drop.appear(show ? 'show' : 'puzzle', this.onDeckMiddle)
    g.sfx('bubble', { pitch: 0.5 })
  }
  /** `big`: six people at once; `calm`: in the show, where it happens all the time. */
  boom(big: boolean, calm = false): void {
    const { g, world: w } = this, p = w.toGlass({ x: 0, y: w.waterY })
    this.sound.cumburlop(big); w.shake(big ? 26 : calm ? 13 : 20)
    void g.tween<World>(w, { run: 0 }, { d: 0.75, ease: 'inOut' })
    if (!calm) w.focus(big ? 'pool' : 'deck')
    g.burst(p.x, p.y, { n: 46, shape: ['drop', 'bubble'], colors: w.pool.splashColours(), power: 900, angle: -90, spread: 110, gravity: 1100, life: 1.2, size: 24 })
    for (const f of this.folk) if (!f.away) f.startle()
    g.sfx('ayy', { vol: 0.5 })
  }
  /** Löp: the lolly that flew up comes down on somebody's cap. */
  async lollyOn(a: Actor): Promise<void> {
    const { g, world: w } = this, defne = this.folk[1]
    defne.carry(null)
    const s = g.add(lolly(1), { parent: w.deckSlot, inert: true }), t = { v: 0 }, from = defne.hand, k = defne.actor.at.s
    const off = g.tick(() => {
      const to = a.at, hx = to.x, hy = to.y - 42 * to.s
      s.at(from.x + (hx - from.x) * t.v, from.y + (hy - from.y) * t.v - Math.sin(t.v * Math.PI) * 330); s.rot = t.v * 1090; s.scale = k + (0.9 - k) * t.v
    })
    await g.tween(t, { v: 1 }, { d: 0.85, ease: 'linear' })
    off(); s.remove()
    a.fig.lolly(true); this.sound.lop(); void a.sprite.squash(0.3); a.fig.express('sleepy')
    g.after(0.25, () => { if (a.fig.act === 'sit') a.fig.express('wow', [0, -1]) })
  }
  /**
   * The drop is about to hang there: it falls when it is poked, or by itself some time after `soon`. Every drop has
   * timers of its own, so that one that was poked never tugs at the next. `shut`: it can't be poked yet.
   */
  hang(): { readonly fell: boolean; poked: Promise<void>; soon: (sec: number) => void; shut: boolean } {
    const timers: (() => void)[] = []
    let go = () => {}
    const d = { fell: false, shut: false, poked: new Promise<void>(done => { go = done }), soon: (sec: number) => { if (!d.fell) timers.push(this.g.after(sec, fall)) } }
    const fall = () => { if (d.fell) return; d.fell = true; for (const off of timers) off(); go() }
    this.onDrop = () => { if (d.shut) this.drop.tremble(); else fall() }
    return d
  }
  /** Foooş! The drop comes down on everybody, and the pool is full again. */
  async drench(after?: () => void): Promise<void> {
    const { g, world: w } = this
    await this.drop.release()
    this.sound.drench(); w.shake(12)
    const at = this.drop.target, colours = w.pool.splashColours()
    const splat = g.add(`<path d="${blob(330, 130, 13, 0.24, 7)}" fill="${w.pool.tint}"/><path d="${blob(230, 80, 11, 0.24, 4)}" fill="${colours[1]}"/>`, { parent: this.front, inert: true, x: at.x, y: at.y, scale: 0.4, alpha: 0.95 })
    void splat.to({ sx: 1.25, sy: 1.15, y: at.y - 20 }, { d: 0.2, ease: 'out' })
    void splat.to({ alpha: 0 }, { d: 0.34, delay: 0.14 }).then(() => splat.remove())
    g.burst(at.x, at.y - 20, { n: 70, shape: 'drop', colors: colours, power: 820, angle: -90, spread: 170, gravity: 1300, life: 1.1, size: 26 })
    for (const f of this.folk) if (!f.away) f.drench()
    w.pool.refill()
    after?.()
    await g.wait(0.3)
  }
  /** A finished diver leaves over the edge and down the hatch, unless it is this one's turn again before that. */
  async leave(a: Actor): Promise<void> {
    const visit = a.entrances
    a.in(this.world.topSlot); a.act('cheer', 0.15)
    await a.go(() => ({ x: TOWER, y: this.world.waterY - 10 + STANDING, s: 1 }), { d: 0.5, arc: 130 })
    if (a.entrances !== visit) return
    a.in(this.world.liftSlot); await a.go(() => ({ x: TOWER, y: this.world.waterY + 90, s: 1 }), { d: 0.2 })
    if (a.entrances === visit) a.show(false)
  }
  setScene(scene: Scene, d?: number): void { this.world.setScene(scene, d) }
  /** New paper unrolls, one sheet after the other. */
  unroll(openings: Opening[][], delay: number): void {
    openings.forEach((list, i) => {
      const { sheet } = this.world.rows[i]
      sheet.set(list)
      for (const s of [sheet.card, sheet.front]) { s.sx = 0.02; s.alpha = 0; void s.to({ sx: 1, alpha: 1 }, { d: 0.5, ease: 'back', delay: delay + i * 0.1 }) }
      this.g.after(delay + i * 0.1, () => this.g.sfx('swish', { pitch: 1 + i * 0.12, vol: 0.5 }))
    })
  }
  keepDolls(): void { this.g.save('garland', this.garland.list) }
  /** The voice of the diver after a dive, each once. */
  brag(who: Who): boolean { return who === 'halit' ? this.once(L.halit.feet) : who === 'topac' ? this.once(L.topac.spin) : false }
}
