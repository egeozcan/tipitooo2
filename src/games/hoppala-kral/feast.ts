import { C, el, type Mood, type Pt, type Sprite } from '../../kit'
import { Furniture, Guard, Rifki, type Actor } from './actors'
import type { Hump } from './carpet'
import { teaGlass, tray } from './cast-art'
import { airborne, CHECKS, cloth, doorway, egg, hoop, leaf, plate, simit, splat, table, teapot, throne } from './feast-art'
import { Flyer, Leash } from './flyer'
import { looseCrown } from './king-art'
import { HUGE } from './layout'
import { L } from './lines'
import { clamp, lerp, steps } from './motion'
import type { Grip, Palace, Scene, Thing } from './palace'
import { P, WALLS } from './palette'
import type { Ride } from './ride'
import type { Size } from './rules'
import { DISHES, store, type Dish, type Saved } from './saved'
import { gallery, roomArt } from './scenery'
import { group, oval } from './shapes'

/** Who can wear something. The order is the order on the stage, from left to right. */
const KING = 0, GUARD = 1, TABLE = 2, THRONE = 3
/** Seconds in the air: the tassel works, the king complains, everything sinks by itself. */
const TASSEL_FROM = 1, COMPLAIN = 6, SINK = 12
/** A finger holds things so far below their middle. */
const ABOVE = 40
/** How far the door has to be pushed. */
const DOOR_WAY = 100
/** What each dish sounds like when it is touched where it stands or lies. */
const CLINK: Record<Dish, string> = { teapot: 'ding', egg: 'squish', simit: 'boing', cloth: 'rustle' }
/** What the king says to what he wears, and how he looks. */
const MOODS: Record<Dish, Mood> = { teapot: 'joy', egg: 'wow', simit: 'joy', cloth: 'happy' }

const wornArt = (d: Dish, whole: boolean): { head?: string; front?: string; back?: string } => ({
  teapot: { head: teapot() },
  egg: { head: whole ? egg() : splat() },
  simit: { front: group('translate(0 -36)', hoop(88, true)), back: group('translate(0 -36)', hoop(88, false)) },
  cloth: { front: cloth.worn() },
}[d])
/** How a thing lies on guard, upturned table or throne: the part in front, its height over the floor, and a part behind them. */
const perched = (d: Dish, on: number): { art: string; up: number; far?: string } => {
  const top = [0, 220, 118, 290][on]
  if (d === 'teapot') return { art: teapot(), up: top - 2 }
  if (d === 'egg') return { art: splat(), up: top }
  if (d === 'cloth') return { art: group(`scale(${on === GUARD ? 1 : 1.25})`, cloth.hung()), up: top + 4 }
  if (on === THRONE) return { art: group('translate(0 26)', simit()), up: top - 4 }
  const r = on === GUARD ? 56 : 72, up = on === GUARD ? 210 : 46
  return { art: hoop(r, true), up, far: hoop(r, false) }
}
/** The perfect table, before anybody lifts anything. */
const SET: Record<Dish, { x: number; art: () => string }> = {
  cloth: { x: 0, art: cloth.laid }, simit: { x: 62, art: () => group('translate(0 -56) scale(.94)', simit()) }, egg: { x: 6, art: () => group('translate(0 6) scale(.9)', egg()) }, teapot: { x: -60, art: teapot },
}

const ownGlass = (full: number): string => tray() + teaGlass(full)

/** One of the four things from the table. */
class Piece {
  readonly root: Sprite
  /** Top of the lid, where a crown can sit. */
  readonly tip: Sprite
  private art: Sprite
  private far: Sprite
  private shown = ''
  state: 'set' | 'air' | 'rest' = 'set'
  held: Pt | null = null
  /** The king wears it: it is drawn with him. */
  worn = false
  /** Seconds since it set off for somebody else. */
  since = 0
  private vx = 0; private vy = 0
  /** Somersault in degrees, and a jump on the way. */
  spin = 0; arc = 0
  /** Small hops on the table. */
  private z = 0; private vz = 0
  constructor(private w: Palace, readonly kind: Dish, top: Sprite, behind: Sprite) {
    const { g } = w
    this.far = g.add('', { parent: behind })
    this.root = g.add('', { parent: top })
    this.art = g.add('', { parent: this.root })
    this.tip = g.add('', { parent: this.root, y: -110 })
  }
  show(key: string, art: () => string, far = ''): void {
    if (key === this.shown) return
    this.shown = key; this.art.draw(art()); this.far.draw(far)
  }
  hop(v: number): void { if (this.z < 2) this.vz = v }
  knock(): void { void this.art.squash(0.18) }
  /** Take me! */
  wink(): void { void this.art.wobble(20); this.vy -= 210 }
  flip(): void {
    this.spin = 0
    void this.w.g.tween(this as Piece, { spin: 360 }, { d: 0.5, ease: 'inOut' }).then(() => { this.spin = 0 })
    void this.w.g.tween(this as Piece, { arc: 1 }, { d: 0.25, ease: 'out' }).then(() => this.w.g.tween(this as Piece, { arc: 0 }, { d: 0.25, ease: 'in' }))
  }
  /** Lying somewhere; it follows what carries it, with small hops of its own. */
  rest(p: Pt, rot: number, dt: number): void {
    steps(dt, h => { this.vz -= 1500 * h; this.z += this.vz * h; if (this.z <= 0) { this.z = 0; this.vz = Math.abs(this.vz) > 90 ? -this.vz * 0.35 : 0 } })
    this.put(p.x, p.y - this.z, rot)
    this.vx = this.vy = 0
  }
  /** Floating after a goal. */
  float(goal: Pt, dt: number, tight: boolean): void {
    const k = tight ? 620 : 110, c = tight ? 42 : 15
    let { x, y } = this.root
    steps(dt, h => { this.vx += ((goal.x - x) * k - this.vx * c) * h; this.vy += ((goal.y - y) * k - this.vy * c) * h; x += this.vx * h; y += this.vy * h })
    this.put(x, y, clamp(this.vx * 0.03, -24, 24))
  }
  put(x: number, y: number, rot: number): void {
    const s = this.w.p.cast
    this.root.at(x, y); this.root.rot = rot; this.root.scale = s
    this.art.rot = this.spin; this.art.y = -this.arc * 110
    this.far.at(x, y); this.far.rot = rot; this.far.scale = s
  }
  reveal(on: boolean): void { this.root.visible = this.far.visible = on }
}

/** The breakfast hall: the biggest wave of all, and then everything hangs in the air until the child has arranged it. */
export class Feast implements Scene {
  readonly actors: Actor[]
  readonly total = 0
  private back: Sprite
  private leaf: Sprite
  private mid: Sprite
  private top: Sprite
  private shade: Sprite
  private shadows: Sprite[]
  private plates: Sprite[]
  private guard: Guard
  private table: Furniture
  private throne: Furniture
  private rifki: Rifki
  private crown: Sprite
  private crownOn: 'king' | 'air' | 'fall' | 'teapot' = 'king'
  private crownV = { x: 0, y: 0 }
  private spin = { whirl: 0 }
  private leash = new Leash()
  private tea: SVGPathElement
  private flyers: Flyer[]
  private pieces: Piece[]
  /** What king, guard, table and throne have. */
  private order: Dish[]
  private phase: 'table' | 'rising' | 'air' | 'falling' | 'muddle' = 'table'
  private dx = 0
  private quake = { y: 0 }
  private active = false
  private act = 0
  private waves = 0
  private wave: Hump | null = null
  private airAt = 0
  /** The hand has shown in this flight that flying things can be moved. */
  private taught = false
  private touchedAt = 0
  private complained = false
  private arranged = false
  /** What Tipi showed last in this flight: how to carry a dish, or the tassel. */
  private shown: 'dish' | 'tassel' | null = null
  private onThrone = false
  private flights = 0
  private sips = 0
  /** The child's own glass of tea, while it waits to be drunk. */
  private own: Sprite | null = null
  private treated = false
  /** When the last tea was finished. */
  private drunkAt = Infinity
  /** The big lift was shown once more to a child who has only watched so far. */
  private reminded = false
  // The door.
  private door = { open: 1 }
  /** Counts the fingers on the door: a newer one ends whatever the last one set going. */
  private pushes = 0
  private over = false
  private mentioned = false
  private showDoor = false
  private leave: () => void = () => {}
  private stop: () => void

  /** `muddle`: how the last breakfast ended. `treat`: the child gets a glass, too. */
  constructor(private w: Palace, private r: Ride, private saved: Saved, private o: { muddle?: Dish[]; treat?: boolean } = {}) {
    const { g, carpet } = w, { muddle } = o
    this.order = muddle ? [...muddle] : g.rnd.shuffle(DISHES)
    this.back = g.add('', { layer: 'back' }); this.leaf = g.add('', { layer: 'back' })
    this.mid = g.add('', { parent: w.people })
    this.top = g.add('')
    this.shadows = [0, 1, 2, 3].map(() => g.add(oval(0, 0, 46, 11, C.ink, 'opacity=".22"'), { parent: this.mid, alpha: 0 }))
    this.shade = g.add('', { parent: this.mid })
    const x = (i: number) => () => this.w.p.feast.x[i] + this.dx
    this.throne = new Furniture(g, carpet, x(THRONE), this.mid, throne(), 140, 240)
    this.table = new Furniture(g, carpet, x(TABLE), this.mid, table(), 59, 130, 118)
    this.guard = new Guard(g, carpet, x(GUARD), this.mid)
    this.rifki = new Rifki(g, carpet, () => (this.onThrone ? this.w.p.feast.x[THRONE] : this.w.p.feast.rifki.x) + this.dx, this.mid)
    this.rifki.onLanded = () => { if (this.active && this.still) w.talk.remark(L.rifki.hop, 12) }
    this.actors = [this.throne, this.table, this.guard, this.rifki]
    this.plates = [-88, 88].map(px => g.add(plate(), { parent: this.top, scale: w.p.cast, x: px }))
    this.pieces = (['cloth', 'simit', 'egg', 'teapot'] as const).map(k => new Piece(w, k, this.top, this.shade))
    this.crown = g.add(looseCrown(), { parent: this.top }); this.crown.visible = false
    this.tea = el('path', { fill: 'none', stroke: P.tea, 'stroke-width': 9, 'stroke-linecap': 'round' }, g.add('', { parent: this.top }).art)
    const ground = (i: number) => () => this.w.p.line - 15 - carpet.lift(this.w.p.feast.x[i])
    const tall = (h: number) => () => h * this.w.p.cast
    const flyer = (a: Actor, i: number, lean: number, middle: number) => new Flyer(a, () => x(i)(), ground(i), () => this.w.p.feast.up[i], lean, tall(middle), (px, py, rot) => { a.root.at(px, py); a.root.rot = rot })
    const k = w.king
    this.flyers = [
      new Flyer(null, () => x(KING)(), () => carpet.top(this.w.p.feast.x[KING]) + 4, () => this.w.p.feast.up[KING], -5, () => 0, (px, py, rot) => { k.root.at(px, py); k.lean = rot }),
      flyer(this.guard, GUARD, 9, 105), flyer(this.table, TABLE, -7, 59), flyer(this.throne, THRONE, 8, 135),
      new Flyer(this.rifki, t => lerp(this.onThrone ? this.w.p.feast.x[THRONE] : this.w.p.feast.rifki.x, this.w.p.feast.rifki.x, t) + this.dx, ground(THRONE), () => this.w.p.feast.rifki.up, -3, tall(110), (px, py, rot, somersault) => { this.rifki.root.at(px, py); this.rifki.root.rot = rot; this.rifki.somersault = somersault }),
    ]
    this.rifki.fill(0)
    if (muddle) this.setMuddle()
    this.stop = g.tick((dt, now) => this.live(dt, now))
  }
  /** Breakfast is over already; the child knows this picture. */
  private setMuddle(): void {
    const { king } = this.w
    this.phase = 'muddle'; this.onThrone = true; this.rifki.sit(true); this.rifki.fill(0.35); this.table.turn.rot = 180
    for (const p of this.pieces) p.state = 'rest'
    for (const p of this.plates) p.visible = false
    king.crowned = false; this.crownOn = 'teapot'; this.crown.visible = true
    this.dress(false)
  }

  // ------------------------------------------------------------------ scene

  rise(): number { return 0 }
  corners(): number[] { return [] }
  medallions(): { x: number; glow: number }[] { return [] }
  layout(): void {
    const { g, p } = this.w, v = g.view, tall = g.portrait, size = tall ? { w: 170, h: 360, up: 190 } : { w: 170, h: 270, up: 138 }, xs = tall ? [150, 400] : [235, 655]
    const windows = xs.map(x => ({ x, ...size }))
    for (let x = -140; x > v.x - 90; x -= 250) windows.push({ x, ...size })
    for (let x = p.door.x + 220; x < v.x + v.w + 90; x += 250) windows.push({ x, ...size })
    this.back.draw(`<defs>${CHECKS}</defs>` + roomArt(v, p, {}, { wall: WALLS.feast, sun: 1, windows, ...gallery(v, null), door: false }) + group(`translate(${p.door.x} ${p.line - 44})`, doorway(p.door.w, p.door.h)))
    this.leaf.draw(leaf(p.door.w, p.door.h))
    for (const a of this.actors) a.layout()
    if (this.phase === 'rising' && !this.w.carpet.humps.length) this.wave = null
    this.shift(this.dx)
  }
  shift(dx: number): void {
    const { p } = this.w
    this.dx = dx
    this.back.at(dx, this.quake.y); this.leaf.at(p.door.x + p.door.w / 2 + dx, p.line - 44 + this.quake.y)
  }
  settle(): void { this.live(0, this.g.clock.now) }
  remove(): void { this.stop(); for (const s of [this.back, this.leaf, this.mid, this.top]) s.remove(); this.w.king.wear(null); this.w.focus = () => null }

  things(): Thing[] {
    const { p, g, king } = this.w, out: Thing[] = []
    if (this.own?.touchable) out.push({ x: this.own.x, y: this.own.y - 20, w: 140, h: 150, first: true, tap: () => void this.ownTea() })
    if (this.phase === 'air') {
      const size = g.portrait ? 110 : 124
      this.pieces.forEach(d => {
        const grab = (at: Pt) => this.grab(d, at)
        if (!d.worn) { out.push({ x: d.root.x, y: d.root.y, w: size, h: size, grab, first: true }); return }
        const k = king.root, s = k.scale
        // What he wears is taken where it is seen; the tablecloth is all of him.
        const box = { teapot: { up: 205, w: 150, h: 130 }, egg: { up: 190, w: 130, h: 130 }, simit: { up: 38, w: 210, h: 110 }, cloth: { up: 75, w: 190, h: 200 } }[d.kind]
        out.push({ x: k.x, y: k.y - box.up * s, w: Math.max(size, box.w * s), h: Math.max(size, box.h * s), grab, first: true })
      })
    } else for (const d of this.pieces) {
      if (d.worn || (d.kind === 'cloth' && d.state === 'set')) continue
      const up = d.state === 'set' || (d.state === 'rest' && d.kind === 'teapot') ? 50 * p.cast : 0
      out.push({ x: d.root.x, y: d.root.y - up, w: 112, h: 112, tap: () => this.touchDish(d) })
    }
    // Who flies answers, too, but cannot be carried off.
    for (const a of this.actors) {
      const f = this.flyers.find(f => f.actor === a)!, w = Math.max(112, a.box.w * 2 * p.cast), h = a.box.h * p.cast, hat = a === this.table ? 0 : a === this.rifki && this.onThrone ? 60 : 24
      if (f.up) out.push({ ...f.at, w, h: h + 44, grab: at => this.poke(f, at) })
      else if (!(a === this.throne && this.onThrone)) out.push({ x: a.root.x, y: a.root.y - (h + hat) / 2, w, h: h + hat + 20, tap: () => { a.tap(); if (a === this.table) this.clink(220) } })
    }
    const crown = { x: this.crown.x, y: this.crown.y - 24 * p.cast, w: 116, h: 116 }
    if (this.crownOn === 'air') out.push({ ...crown, grab: at => { this.crownV.y -= 330; this.twirl(); return this.tug(this.leash, at) } })
    if (this.crownOn === 'teapot' && this.phase === 'muddle') out.push({ ...crown, tap: () => this.twirl() })
    out.push({ x: p.door.x, y: p.line - 44 - p.door.h / 2, w: p.door.w + 24, h: p.door.h, grab: at => this.push(at), last: this.aloft })
    return out
  }

  // ------------------------------------------------------------------ play

  /** Breakfast, as often as the child likes, until the door is shut. */
  async play(): Promise<void> {
    const { g, w, r } = this, { king, lift } = w
    this.takeOver()
    g.hintAfter = 9
    g.nextMove(() => this.move())
    g.onHelp(() => this.help())
    w.talk.prepare(L.tipi.lift[3])
    king.pose('reachOut', 0.3); king.express('sad', 1.5)
    w.talk.remark(L.kral.table)
    g.after(1.9, () => { if (this.phase === 'table' && !this.waves) w.talk.instruct(L.tipi.lift[3], { queue: true }) })
    lift.onRelease = (size, height) => this.released(size, height)
    await new Promise<void>(res => { this.leave = res })
    r.onWave = () => {}
  }
  /** Yesterday's breakfast. Resolves when the first wave has swept the king out of it. */
  async opening(): Promise<void> {
    const { g, w } = this, { king, lift } = w
    this.takeOver()
    king.pose(this.order[0] === 'cloth' ? 'wrapped' : 'hungry'); w.sound.tummy()
    w.talk.prepare(L.tipi.start)
    g.after(0.3, () => w.talk.remark(L.kral.back))
    g.after(2, () => { if (!this.waves) w.talk.instruct(L.tipi.start, { queue: true }) })
    g.hintAfter = 9
    g.nextMove(() => (this.waves || lift.active ? null : { path: [{ ...w.p.knot }, lift.goal(2)] }))
    const h = await new Promise<Hump>(res => { lift.onRelease = (size, height) => { const wave = this.r.send(size, height); if (!this.waves++) res(wave) } })
    await g.until(() => h.x > king.root.x - 60 || !w.carpet.humps.includes(h))
    h.spent = true
    // Off it comes, and the crown goes back where it belongs.
    const d = this.piece(this.order[0]), from = king.root
    d.worn = false; d.state = 'air'; king.wear(null); d.reveal(true)
    d.show('air', airborne[d.kind]); d.put(from.x, from.y - 150 * from.scale, 0); d.held = { x: from.x - 60, y: -900 }; d.flip()
    const at = king.crownAt
    this.crownOn = 'fall'
    w.sound.boing(1.1); g.sfx('sangir', { vol: 0.35, pitch: 1.3 }); king.express('wow', 0.6)
    void this.crown.leap(at.x, at.y, { d: 0.32, height: 70 }).then(() => { this.crown.visible = false; this.crownOn = 'king'; king.crowned = true })
    await g.wait(0.36)
    this.active = false
  }
  private takeOver(): void {
    const { w, r } = this, { lift } = w
    r.borrow(() => {})
    this.active = true
    w.focus = () => this.look()
    lift.onSize = size => { if (size !== null) { w.sound.swell(size); w.king.express((['smile', 'happy', 'happy', 'wow', 'wow'] as const)[size], 30) } else w.king.relax() }
    lift.onTickle = () => { if (this.phase === 'table' || this.phase === 'muddle') { w.king.tickle(); this.g.sfx('kikir', { vol: 0.8 }) } }
    w.onKingTap = at => {
      w.king.jolt(200); w.king.rattle(); void w.king.body.squash(0.16); this.g.sfx('squeak', { pitch: 0.7 })
      if (this.flyers[KING].up) return this.tug(this.flyers[KING], at)
      w.talk.remark(L.kral.notMe, 8); w.lift.beckon()
    }
  }
  private get g(): Palace['g'] { return this.w.g }
  private get still(): boolean { return this.phase === 'table' || this.phase === 'muddle' }
  private get aloft(): boolean { return this.phase === 'rising' || this.phase === 'air' }
  private piece(d: Dish): Piece { return this.pieces.find(p => p.kind === d)! }

  private released(size: Size, height: number): void {
    if (this.phase === 'air') { void this.crash(false); return }
    if (!this.still) return
    // Any third wave is the big one, too: nobody has to be strong enough.
    const h = this.r.send(size, height)
    if (size < 3 && ++this.waves < 3) return
    this.waves = 0
    this.launch(h)
  }
  private launch(h: Hump): void {
    const { w, g } = this
    this.act++
    this.phase = 'rising'; this.wave = h; this.arranged = false; this.complained = false; this.shown = null; this.flights++
    w.lift.enabled = false
    h.after = null; h.size = 4; h.goal = HUGE; h.slow = 1.55; h.spent = true
    g.musicLevel(0, 0.25)
    w.sound.release(4); g.tone({ from: 60, to: 130, dur: 1.5, vol: 0.28, wave: 'triangle' }); g.noise({ type: 'lowpass', from: 200, to: 900, dur: 1.4, vol: 0.2, attack: 0.5 })
    if (this.own) { const s = this.own; this.own = null; void s.to({ alpha: 0 }, { d: 0.3 }).then(() => s.remove()) }
  }
  private liftOff(i: number): void {
    const { w, g } = this, { king } = w, f = this.flyers[i]
    f.rise(w, i ? f.actor!.root.y : king.root.y)
    g.note('bell', 74 + i * 4, { vol: 0.25, dur: 1.4 }); g.note('flute', 62 + i * 4, { vol: 0.16, dur: 1.6 })
    if (i === KING) {
      king.express('wow', 1.2); g.sfx('kikir', { pitch: 0.95, vol: 0.8 })
      if (this.crownOn === 'king') { const at = king.crownAt; this.crown.at(at.x, at.y); king.crowned = false }
      this.crown.visible = true; this.crownOn = 'air'; this.crownV = { x: 120, y: -500 }
      if (this.piece(this.order[0]).state === 'rest') this.dress(true)
      king.pose(this.order[0] === 'cloth' && this.piece('cloth').worn ? 'wrapped' : 'float', 0.3)
    }
    if (i === GUARD) this.guard.express('wow')
    if (i === TABLE) {
      const first = this.table.turn.rot === 0
      if (!first) this.table.turn.rot = -180
      void this.table.turn.to({ rot: 180 }, { d: first ? 1.2 : 1.4, ease: 'inOut' })
      for (const s of this.plates) if (s.visible) { s.data.air = true; g.sfx('ding', { pitch: 1.4, vol: 0.4 }) }
    }
    if (i === 4) { this.rifki.sit(true); this.rifki.fill(0) }
    for (const d of this.pieces) if (d.state === 'set' ? i === TABLE : d.state === 'rest' && this.order.indexOf(d.kind) === i) { d.state = 'air'; d.since = 0 }
  }
  private async arrive(): Promise<void> {
    const { g, w } = this, act = this.act
    this.phase = 'air'; this.onThrone = true; this.airAt = this.touchedAt = g.clock.now; this.taught = false
    if (!this.arranged && (this.flights === 1 || !this.saved.moved)) w.talk.instruct(L.tipi.flight)
    else w.talk.prepare(L.tipi.flight)
    // The teapot pours in a high arc, and he has it in his glass: şıp.
    await g.wait(0.25); if (act !== this.act) return
    const pour = { a: 0, b: 0 }, draw = () => {
      const pot = this.tipOfTeapot(), to = this.rifki.teaAt, from = { x: pot.x + 52 * w.p.cast, y: pot.y + 52 * w.p.cast }, top = Math.min(from.y, to.y) - 110, n = 18
      const at = (t: number) => `${lerp(from.x, to.x, t).toFixed(1)} ${((1 - t) ** 2 * from.y + 2 * t * (1 - t) * (2 * top - (from.y + to.y) / 2) + t * t * (to.y - 26)).toFixed(1)}`
      let d = ''
      for (let i = 0; i <= n; i++) { const t = pour.b + (pour.a - pour.b) * (i / n); d += `${i ? 'L' : 'M'}${at(t)}` }
      this.tea.setAttribute('d', pour.a > pour.b ? d : '')
    }
    g.noise({ type: 'bandpass', from: 1500, to: 2600, dur: 0.9, vol: 0.1, q: 3, attack: 0.1 })
    void g.tween(pour, { a: 1 }, { d: 0.45, ease: 'linear', onUpdate: draw }).then(() => { const cup = { v: 0 }; void g.tween(cup, { v: 1 }, { d: 0.5, onUpdate: () => this.rifki.fill(Math.round(cup.v * 12) / 12) }) })
    await g.tween(pour, { b: 1 }, { d: 0.5, delay: 0.5, ease: 'linear', onUpdate: draw })
    this.tea.setAttribute('d', '')
    g.sfx('drip', { pitch: 1.3 }); this.rifki.fill(1); void this.rifki.glass.squash(0.2)
  }

  // ------------------------------------------------------------------ arranging

  /** On its way up, on the table, or wherever it came down: it cannot be carried now, but it answers. */
  private touchDish(d: Piece): void {
    d.knock()
    if (d.state === 'air') { d.flip(); this.g.sfx('pop', { pitch: 1.1 }); return }
    d.hop(330); this.g.sfx(d.kind === 'egg' && d.state === 'set' ? 'knock' : CLINK[d.kind], { pitch: 1.2 })
  }
  private slotAt(x: number): number { const xs = this.w.p.feast.x; return [0, 1, 2, 3].reduce((a, b) => (Math.abs(xs[b] - x) < Math.abs(xs[a] - x) ? b : a)) }
  private grab(d: Piece, from: Pt): Grip {
    const { g, w } = this, { king } = w
    let far = 0
    this.touchedAt = g.clock.now; this.shown = null
    d.held = { ...from }; d.knock()
    d.root.toFront()
    g.sfx('pop', { pitch: 1.1 })
    return {
      move: p => {
        far = Math.max(far, Math.hypot(p.x - from.x, p.y - from.y))
        d.held = { ...p }; this.touchedAt = g.clock.now
        if (d.worn && far > 14) { d.worn = false; king.wear(null); king.pose('float', 0.2); d.reveal(true); const at = king.root; d.put(at.x, at.y - 130 * at.scale, 0); w.king.jolt(200); g.sfx('snap', { pitch: 1.2 }) }
      },
      up: (p, cancelled) => {
        d.held = null; this.touchedAt = g.clock.now
        const was = this.order.indexOf(d.kind), tap = far < 14
        // A palm that lay there and gave way.
        if (tap && cancelled) return
        this.place(d, was, tap ? (was + 1) % 4 : this.slotAt(p.x))
        if (tap) { if (d.worn) { d.worn = false; king.wear(null); king.pose('float', 0.2); d.reveal(true); d.put(king.root.x, king.root.y - 130 * king.root.scale, 0) } d.flip(); g.sfx('swish', { pitch: 1.1 }) }
        this.arranged = true
        if (!this.saved.moved) { this.saved.moved = true; store(g, this.saved) }
      },
    }
  }
  private place(d: Piece, was: number, now: number): void {
    const { g } = this, other = this.piece(this.order[now])
    d.since = 0
    g.note('marimba', [60, 64, 67, 72][now], { vol: 0.5 }); g.note('bell', [84, 88, 91, 96][now], { vol: 0.14, delay: 0.06 })
    if (now === was) return
    if (other.worn) this.undress(other)
    this.order[was] = other.kind; this.order[now] = d.kind
    other.since = 0
    void g.tween(other, { arc: 0.6 }, { d: 0.2, ease: 'out' }).then(() => g.tween(other, { arc: 0 }, { d: 0.25, ease: 'in' }))
  }
  private undress(d: Piece): void {
    const { king } = this.w
    d.worn = false; king.wear(null); king.pose('float', 0.2); d.reveal(true); d.put(king.root.x, king.root.y - 130 * king.root.scale, 0)
  }
  /** The king puts on at once what comes to him. */
  private dress(whole: boolean): void {
    const { king } = this.w, d = this.piece(this.order[0])
    d.worn = true; d.reveal(false)
    king.wear(wornArt(d.kind, whole))
    if (d.kind === 'cloth') king.pose('wrapped', 0.18); else if (king.name === 'wrapped') king.pose(whole ? 'float' : 'sit', 0.2)
  }
  private get kingWants(): Pt { const k = this.w.king.root; return { x: k.x, y: k.y - 140 * k.scale } }

  // ------------------------------------------------------------------ whoever else flies

  /** Guard and butler turn head over heels, table and throne rock. */
  private poke(f: Flyer, at: Pt): Grip {
    const { g, w } = this, a = f.actor!, way = at.x < f.at.x ? 1 : -1
    void a.root.squash(0.1)
    if (a instanceof Furniture) {
      const low = a === this.throne ? 0.72 : 1
      f.tip(way)
      for (const [i, d] of [0, 0.36, 0.74].entries()) g.after(d, () => g.sfx('creak', { pitch: low * (i % 2 ? 1.16 : 1), vol: 0.75 - i * 0.2 }))
      if (a === this.table) this.plates.forEach((s, i) => { if (!s.visible) return; void s.wobble(50); g.sfx('ding', { pitch: 1.4 + i * 0.15, vol: 0.3 }) })
    } else {
      const k = a === this.rifki ? 0.8 : 1
      f.somersault(way)
      g.sfx('whoosh', { pitch: 0.75 * k, vol: 0.5 })
      g.tone({ from: 300 * k, to: 640 * k, dur: 0.6, vol: 0.13, vib: [6, 0.03] }); g.tone({ from: 640 * k, to: 320 * k, dur: 0.8, vol: 0.1, vib: [6, 0.03], delay: 0.6 })
      if (a === this.guard) { this.guard.express('joy'); g.after(1.9, () => { if (this.aloft) this.guard.express('wow') }) } else { g.sfx('ding', { pitch: 1.7, vol: 0.3 }); if (!g.isTalking) w.talk.remark(L.rifki.hop, 6) }
    }
    return this.tug(f, at)
  }
  /** Tınn. */
  private twirl(): void {
    const { g } = this
    this.spin.whirl = 1; void g.tween(this.spin, { whirl: 0 }, { d: 0.9, ease: 'linear' })
    g.sfx('ding', { pitch: 0.85 }); g.note('bell', 79, { vol: 0.4, dur: 1.6 }); g.note('bell', 91, { vol: 0.2, dur: 1.6, delay: 0.02 })
  }
  /** It leans after the finger and floats back. Then the nearest dish says what can be carried. */
  private tug(o: Leash, from: Pt): Grip {
    const { g } = this, touch = (this.touchedAt = g.clock.now)
    if (!this.arranged) g.after(0.7, () => { if (this.touchedAt === touch) this.nudge(from) })
    return {
      move: p => {
        const dx = p.x - from.x, dy = p.y - from.y
        if (!this.aloft || (!o.pull && Math.hypot(dx, dy) < 14)) return
        o.pull = { x: dx, y: dy }; this.touchedAt = g.clock.now
      },
      up: () => { if (o.pull) { o.pull = null; g.sfx('boing', { pitch: 1.5, vol: 0.35 }); if (!this.arranged) this.nudge(from) } },
    }
  }
  /** In the air it is the dishes that want to be taken. The tassel does so when the king has had enough. */
  nudge(p: Pt): boolean {
    if (this.w.lift.inZone(p)) return false
    if (this.phase !== 'air') return !this.still
    if (this.complained) return false
    const far = (d: Piece) => Math.hypot(d.root.x - p.x, d.root.y - p.y), near = this.pieces.filter(d => !d.worn && !d.held).sort((a, b) => far(a) - far(b))[0]
    near?.wink()
    return true
  }

  // ------------------------------------------------------------------ down again

  /** GÜM. Or, when nobody does anything for a long time, slowly. */
  private async crash(soft: boolean): Promise<void> {
    if (this.phase !== 'air') return
    const { g, w } = this, { king, lift } = w, act = ++this.act
    this.phase = 'falling'; w.pause()
    this.tea.setAttribute('d', '')
    for (const d of this.pieces) d.held = null
    this.leash.pull = null
    w.talk.prepare(L.tipi.lift[3])
    if (!this.piece(this.order[0]).worn) { this.dress(true) }
    if (soft) g.tone({ from: 620, to: 180, dur: 1.4, vol: 0.1, vib: [5, 0.02] }); else { w.sound.release(3); g.tone({ from: 900, to: 160, dur: 0.3, vol: 0.14 }) }
    const d = soft ? 1.4 : 0.3, wait = soft ? 0.12 : 0.045
    this.flyers.forEach((f, i) => g.after(i * wait, () => void f.fall(w, d, soft).then(() => { if (i) void f.actor!.root.squash(soft ? 0.08 : 0.26); else void king.body.squash(soft ? 0.1 : 0.34); if (i === 0) king.jolt(soft ? 0 : 200) })))
    g.after(d * 0.55, () => { for (const p of this.pieces) { p.state = 'rest'; p.spin = 0; p.arc = 0 } this.dress(false) })
    await g.wait(d)
    if (!soft) this.boom()
    g.sfx('pat', { pitch: 0.85 }); g.after(0.16, () => g.sfx('pat', { pitch: 1.1, vol: 0.7 })); g.after(0.3, () => g.sfx('pat', { pitch: 1.3, vol: 0.5 }))
    await g.wait(wait * 5 + 0.05)
    this.plates.forEach(s => { s.visible = false; s.data.air = false })
    king.pose(this.order[0] === 'cloth' ? 'wrapped' : 'sit', 0.15); king.express('wow', 1.4); this.guard.express('wow')
    if (!this.sips) { this.saved.sessions++; g.earn() }
    this.saved.muddle = [...this.order]; store(g, this.saved)
    // Silence. Then the crown.
    await g.wait(soft ? 0.1 : 0.45)
    await this.crownDown()
    king.express(MOODS[this.order[0]], 2.4); this.guard.express('smile')
    await g.wait(0.25)
    // Tea comes at once, so that every crash leads to a first sip, however eager the next lift is.
    this.phase = 'muddle'; lift.enabled = true
    g.musicLevel(1, 2)
    void this.teatime(act)
  }
  private boom(): void {
    const { g, w } = this, { p } = w
    g.sfx('sangir', { vol: 0.65 }); g.sfx('thud', { pitch: 0.6 }); g.tone({ from: 110, to: 38, dur: 0.5, vol: 0.35 }); g.after(0.14, () => g.sfx('tangir', { pitch: 1.2, vol: 0.6 }))
    for (const x of p.feast.x) g.burst(x, p.line, { n: 8, shape: 'dot', colors: [P.ivory, P.stoneLight, P.goldLight], power: 260, angle: -90, spread: 150, gravity: 420, size: 20, life: 0.8 })
    for (const s of this.plates) if (s.visible) g.burst(s.x, p.line - 10, { n: 7, shape: 'paper', colors: [P.fluff, '#DDE8EC'], power: 330, gravity: 900, size: 13, life: 0.8 })
    this.quake.y = 15; void g.tween(this.quake, { y: 0 }, { d: 0.55, ease: 'elastic', onUpdate: () => this.shift(this.dx) })
  }
  /** It spins like a coin, slower and slower, and settles on the teapot: tınnn. */
  private async crownDown(): Promise<void> {
    const { g, w } = this, { crown } = this, s = w.p.cast * 0.98, to = this.tipOfTeapot()
    this.crownOn = 'fall'
    await crown.to({ x: to.x, y: to.y }, { d: 0.3, ease: 'in' })
    this.crownOn = 'teapot'
    g.note('bell', 90, { vol: 0.25 })
    this.spin.whirl = 1
    for (const [i, d] of [0, 0.13, 0.28, 0.46, 0.68].entries()) g.after(d, () => g.noise({ from: 2600 - i * 260, to: 2000 - i * 260, dur: 0.1, vol: 0.06, q: 6 }))
    await g.tween(this.spin, { whirl: 0 }, { d: 0.9, ease: 'linear' })
    crown.scale = s
    g.sfx('ding', { pitch: 0.85 }); g.note('bell', 79, { vol: 0.4, dur: 2 }); g.note('bell', 91, { vol: 0.2, dur: 2, delay: 0.02 })
    void crown.squash(0.3)
    g.fx.ring(crown.x, crown.y - 20, 74, P.goldLight, 0.5)
  }
  private tipOfTeapot(): Pt { const d = this.piece('teapot'); return d.worn ? this.w.king.tip : d.tip.center() }

  private async teatime(act: number): Promise<void> {
    const { g, w, rifki } = this, wears = L.kral.wears[this.order[0]], nr = this.sips++
    // Every third time the butler explains himself, and only then the king finds out how he looks.
    // An eager child never leaves a pause after the tea: then the third one begins with the door.
    const explains = nr % 3 === 0, late = nr > 1 && !this.mentioned
    if (late) this.mention(); else void g.say(explains ? L.rifki.tea : wears)
    await rifki.drink(); if (act !== this.act) return
    if (explains || late) w.talk.remark(wears, 0, true)
    w.king.express(MOODS[this.order[0]], 2)
    this.drunkAt = g.clock.now
    // Once it was mentioned, the door is where the hand points after every tea, also if Tipi showed the tassel in between.
    if (this.mentioned) this.showDoor = true
    if (this.o.treat && !this.treated) await this.offer(act)
  }
  /** All three sugar sums were right: this tea is for the child. */
  private async offer(act: number): Promise<void> {
    const { g, w, rifki } = this
    await g.wait(0.6); if (act !== this.act) return
    this.treated = true
    void g.say(L.rifki.reward, { queue: true })
    const from = rifki.teaAt, s = this.own = g.add(ownGlass(1), { parent: this.top, x: from.x, y: from.y, scale: w.p.cast })
    s.touchable = false
    void s.to({ scale: 2 }, { d: 0.7, ease: 'back' })
    const to = this.treatAt
    await s.leap(to.x, to.y, { d: 0.7, height: 90 })
    s.touchable = true; s.idle('pulse', 1.4, 1.2)
    g.sfx('sparkle')
  }
  private get treatAt(): Pt { const { p } = this.w; return { x: (p.feast.x[GUARD] + p.feast.x[TABLE]) / 2, y: p.line - 330 } }
  private async ownTea(): Promise<void> {
    const { g } = this, s = this.own
    if (!s) return
    this.own = null; s.calm()
    g.sfx('hup', { pitch: 1.15 })
    void s.to({ rot: -38 }, { d: 0.3 })
    for (const v of [0.8, 0.6, 0.4, 0.2, 0]) { await g.wait(0.16); s.draw(ownGlass(v)) }
    g.burst(s.x, s.y - 30, { n: 14, shape: ['star', 'heart'], colors: [P.goldLight, P.rubyLight, P.ivory], power: 320, size: 20 })
    g.sfx('good'); await s.to({ rot: 0, scale: 0 }, { d: 0.35, ease: 'inBack' })
    s.remove()
  }

  // ------------------------------------------------------------------ the door

  private push(from: Pt): Grip {
    const { g } = this, start = this.door.open, nr = ++this.pushes
    let far = 0, step = 0
    // It may still be swinging from the last touch. From now on it follows the finger.
    g.clock.stop(this.door)
    this.touchedAt = g.clock.now
    return {
      move: p => {
        far = Math.max(far, Math.abs(p.x - from.x))
        this.door.open = clamp(start - (from.x - p.x) / DOOR_WAY, 0, 1)
        const now = Math.round(this.door.open * 5)
        if (now !== step) { step = now; g.sfx('creak', { pitch: 0.85 + this.door.open * 0.3, vol: 0.5 }) }
      },
      up: (_, cancelled) => {
        // It can only be shut after the first sip, and a good push is enough.
        if (this.sips && this.still && this.door.open < 0.28 && !this.over) { void this.shut(); return }
        if (far < 12 && !cancelled) { g.sfx('creak', { pitch: 1.1 }); void g.tween(this.door, { open: 0.6 }, { d: 0.22 }).then(() => { if (!this.over && nr === this.pushes) void g.tween(this.door, { open: 1 }, { d: 0.6, ease: 'back' }) }); return }
        g.sfx('creak', { pitch: 1.2, vol: 0.6 })
        void g.tween(this.door, { open: 1 }, { d: 0.7 })
      },
    }
  }
  private async shut(): Promise<void> {
    const { g, w } = this, { king } = w
    this.over = true; this.act++; w.lift.enabled = false; w.lift.cancel()
    await g.tween(this.door, { open: 0 }, { d: 0.12, ease: 'in' })
    g.sfx('thud', { pitch: 1.1 }); g.sfx('click', { pitch: 0.7 }); void this.leaf.shake()
    king.pose(this.order[0] === 'cloth' ? 'wrapped' : 'proud'); king.express('joy', 3)
    void this.guard.salute(); this.rifki.whirl('tie')
    await Promise.race([g.say(L.kral.exit), g.wait(2.4)])
    this.leave()
  }

  // ------------------------------------------------------------------ every frame

  private live(dt: number, now: number): void {
    const { w, g } = this, { p, king, carpet } = w, { feast } = p
    if (this.active && !this.flyers[0].up) {
      const x = feast.x[0], k = king.root
      if (carpet.lift(x) > 9 && Math.abs(k.y - carpet.top(x)) < 6 && this.still && king.name !== 'wrapped') king.express('joy', 0.5)
      k.at(x, carpet.top(x) + 4)
      king.lean += (clamp(carpet.slope(x), -15, 15) - king.lean) * (1 - Math.exp(-dt * 14))
    }
    if (this.phase === 'rising') this.riseAll()
    for (const f of this.flyers) f.live(dt, now)
    if (this.still && this.active) for (const h of carpet.humps) { const x = feast.x[TABLE]; if (h.x > x && h.x - 400 * dt < x && !h.spent) { this.clink(h.h * 4.2 + 60); h.spent = true } }
    for (const d of this.pieces) this.movePiece(d, dt, now)
    this.movePlates(dt, now)
    this.moveCrown(dt, now)
    this.glow()
    const s = this.leaf; s.sx = 1 - 0.75 * this.door.open
    if (this.phase === 'air') this.wait()
    if (this.still && this.sips && !this.over && !this.mentioned && !this.own && !g.isTalking && w.lift.enabled) this.suggest(Math.min(w.quiet, now - this.drunkAt))
  }
  /** After tea the door is mentioned once; who has only watched so far hears first that it can all go up again. */
  private suggest(rest: number): void {
    const { g, w } = this
    if (this.sips === 1 && !this.arranged && !this.reminded) {
      if (rest > 4) { this.reminded = true; this.drunkAt = g.clock.now; w.talk.instruct(L.tipi.lift[3]); void g.showHint() }
    } else if (this.sips > 2 || rest > (this.sips > 1 ? 6 : 10)) this.mention()
  }
  private mention(): void { this.mentioned = this.showDoor = true; this.g.hintAfter = 20; this.w.talk.instruct(L.tipi.exit); void this.g.showHint() }
  private riseAll(): void {
    const { w } = this, h = this.wave, { feast } = w.p, xs = [...feast.x, this.onThrone ? feast.x[THRONE] + 20 : feast.rifki.x], gone = !h || !w.carpet.humps.includes(h)
    this.flyers.forEach((f, i) => { if (!f.up && (gone || h.x > xs[i] - 24)) this.liftOff(i) })
    if (this.flyers.every(f => f.up && f.t > 0.55)) { this.wave = null; void this.arrive() }
  }
  /** Time passes in the air. */
  private wait(): void {
    const { g, w } = this, now = g.clock.now, idle = now - this.touchedAt
    // A finger that came to the tassel too early does not end the flight.
    w.forget()
    if (w.lift.active || this.pieces.some(d => d.held)) { this.touchedAt = now; w.lift.enabled = true; return }
    // Whoever has never moved anything sees the hand at once, before the tassel can end the flight.
    const fresh = !this.arranged && !this.saved.moved
    w.lift.enabled = now - this.airAt > (fresh ? TASSEL_FROM * 2 : TASSEL_FROM)
    if (fresh && !this.taught && now - this.airAt > 0.3) { this.taught = true; void g.showHint() }
    if (!this.arranged && !this.saved.moved && !this.complained && idle > 2 && idle < 2.1) void g.showHint()
    if (idle > COMPLAIN && !this.complained) { this.complained = true; this.shown = null; w.talk.remark(L.kral.hovering, 0); w.king.express('grumpy', 1.6); w.lift.beckon(); g.after(0.9, () => w.lift.beckon()) }
    if (idle > SINK) void this.crash(true)
  }
  private clink(v: number): void {
    const { g } = this, n = v > 300 ? 5 : 3
    for (const d of this.pieces) if (d.state !== 'air' && d.kind !== 'cloth') d.hop(v * g.rnd.float(0.7, 1.1))
    for (const s of this.plates) s.data.v = v * g.rnd.float(0.7, 1.1)
    for (let i = 0; i < n; i++) g.note('bell', g.rnd.pick([86, 88, 91, 93, 96]), { vol: 0.16, delay: i * 0.055 })
    g.sfx('ding', { pitch: 1.5, vol: 0.3 })
    if (v > 300 && this.phase === 'table') g.sfx('tangir', { pitch: 1.5, vol: 0.35 })
  }
  /** Where a slot's thing floats. */
  private hover(i: number, now: number): Pt { const { feast } = this.w.p; return { x: feast.x[i], y: feast.dish[i] + Math.sin(now * 2 + i * 1.7) * 7 } }
  private movePiece(d: Piece, dt: number, now: number): void {
    const { table, w } = this, { cast } = w.p, slot = this.order.indexOf(d.kind)
    if (d.worn) return
    if (d.state === 'set') {
      const t = table.root, a = (t.rot * Math.PI) / 180, s = SET[d.kind], up = (d.kind === 'cloth' ? 114 : 117) * cast
      d.show('set', s.art)
      d.rest({ x: t.x + s.x * cast * Math.cos(a) + up * Math.sin(a), y: t.y + s.x * cast * Math.sin(a) - up * Math.cos(a) }, t.rot, dt)
      return
    }
    if (d.state === 'air') {
      d.since += dt
      d.show('air', airborne[d.kind])
      const mine = slot === KING && this.phase !== 'falling', goal = d.held ? { x: d.held.x, y: d.held.y - ABOVE } : mine ? this.kingWants : this.hover(slot, now)
      d.float(goal, dt, !!d.held)
      if (mine && !d.held && this.active && d.since > 0.3 && Math.hypot(d.root.x - goal.x, d.root.y - goal.y) < 40 && this.flyers[KING].up) {
        this.dress(true)
        const { king } = w
        king.jolt(260); king.rattle(); void king.body.squash(0.16); king.express(MOODS[d.kind], 1.6)
        this.g.sfx(d.kind === 'egg' ? 'squish' : d.kind === 'teapot' ? 'knock' : 'pop', { pitch: 1.2 })
      }
      return
    }
    // It lies on guard, table or throne, and moves with them.
    const on = [null, this.guard, table, this.throne][slot]
    if (!on) return
    const { art, up, far } = perched(d.kind, slot), o = on.root, a = (o.rot * Math.PI) / 180, h = up * cast
    d.show(`on${slot}`, () => art, far)
    d.rest({ x: o.x + h * Math.sin(a), y: o.y - h * Math.cos(a) }, o.rot, dt)
  }
  private movePlates(dt: number, now: number): void {
    const { table, w } = this, { cast, feast } = w.p
    this.plates.forEach((s, i) => {
      if (!s.visible) return
      const side = i ? 1 : -1
      s.scale = cast
      if (s.data.air) {
        const k = 1 - Math.exp(-dt * 3), down = this.phase === 'falling'
        const goal = { x: feast.x[TABLE] + side * 74, y: down ? w.p.line : feast.dish[TABLE] + 130 + Math.sin(now * 2.3 + i) * 8 }
        s.at(lerp(s.x, goal.x, k), lerp(s.y, goal.y, down ? 1 - Math.exp(-dt * 12) : k)); s.rot = Math.sin(now * 1.4 + i * 2) * 16
        return
      }
      const d = s.data as { z?: number; v?: number }
      steps(dt, h => { d.v = (d.v ?? 0) - 1500 * h; d.z = Math.max(0, (d.z ?? 0) + d.v * h); if (!d.z) d.v = Math.max(0, d.v) })
      const t = table.root
      s.at(t.x + side * 88 * cast, t.y - 112 * cast - (d.z ?? 0)); s.rot = t.rot
    })
  }
  private moveCrown(dt: number, now: number): void {
    const { crown, w } = this, { cast, feast } = w.p
    // Like a coin.
    const fast = this.spin.whirl, turned = fast ? Math.cos((1 - (1 - fast) ** 2) * 30) * 0.5 + 0.5 || 0.1 : 1
    if (this.crownOn === 'air') {
      let { x, y } = crown
      const { leash } = this, k = leash.pull ? 200 : 30, c = leash.pull ? 20 : 5
      leash.follow(dt)
      const goal = { x: feast.crown.x + leash.x, y: feast.crown.y + leash.y }
      steps(dt, h => { this.crownV.x += ((goal.x - x) * k - this.crownV.x * c) * h; this.crownV.y += ((goal.y - y) * k - this.crownV.y * c) * h; x += this.crownV.x * h; y += this.crownV.y * h })
      crown.at(x, y); crown.rot = Math.sin(now * 1.3) * 16; crown.scale = cast; crown.sx = turned
    }
    if (this.crownOn === 'teapot') {
      const at = this.tipOfTeapot()
      crown.at(at.x, at.y); crown.scale = cast * 0.98
      crown.sx = turned
      crown.rot = Math.sin(fast * 34) * 16 * fast + (this.piece('teapot').worn ? w.king.root.rot : this.piece('teapot').root.rot)
    }
  }
  /** Shadows mark the four places; the one a held thing would go to lights up. */
  private glow(): void {
    const { p } = this.w, held = this.pieces.find(d => d.held && this.phase === 'air'), at = held ? this.slotAt(held.held!.x) : -1
    this.shadows.forEach((s, i) => { s.at(p.feast.x[i], p.line - 4); s.alpha = this.flyers[i].t * (i === at ? 1 : 0.75); s.scale = (i === at ? 1.35 : 1) * p.cast })
  }
  private look(): Pt | null {
    const held = this.pieces.find(d => d.held)
    if (held) return held.root
    return this.crown.visible && (this.phase === 'falling' || this.spin.whirl > 0) ? this.crown : null
  }

  // ------------------------------------------------------------------ help

  private move(): ReturnType<Parameters<Palace['g']['nextMove']>[0]> {
    const { w } = this, { p, lift } = w
    if (this.over || lift.active || this.pieces.some(d => d.held)) return null
    const pull = (size: Size) => ({ path: [{ ...p.knot }, lift.goal(size)] })
    if (this.phase === 'air') {
      // As long as it is about catching, the hand catches. Once the king wants to come down it is the tassel's turn.
      if (this.shown ? this.shown === 'dish' : !this.arranged && !this.saved.moved && !this.complained) {
        const d = this.piece(this.order[GUARD])
        return { path: [{ x: d.root.x, y: d.root.y + 20 }, { x: p.feast.x[KING], y: w.king.root.y - 60 }] }
      }
      return lift.enabled ? pull(1) : null
    }
    if (!this.still || !lift.enabled) return null
    if (this.own?.touchable) return { tap: { x: this.own.x, y: this.own.y - 20 } }
    if (this.showDoor) { const y = p.line - 44 - p.door.h * 0.45; return { path: [{ x: p.door.x + p.door.w * 0.2, y }, { x: p.door.x + p.door.w * 0.2 - DOOR_WAY - 12, y }] } }
    return pull(3)
  }
  /** After the first tea there are two things to do: once more, or home. */
  private help(): boolean {
    const { g, w } = this
    if (this.phase === 'air') {
      // In the air, too, once the child has carried something.
      const both = (this.arranged || this.saved.moved || this.complained) && w.lift.enabled
      this.shown = both && (this.shown ? this.shown === 'dish' : this.complained) ? 'tassel' : 'dish'
      this.touchedAt = g.clock.now
      w.talk.instruct(this.shown === 'dish' ? L.tipi.flight : L.tipi.start)
      void g.showHint()
      return true
    }
    if (!this.still || !this.sips || this.over) return false
    this.showDoor = !this.showDoor
    // Now the child knows the door, and whatever Tipi has shown stays true for a while.
    if (this.showDoor) { this.mentioned = true; g.hintAfter = 20 }
    this.drunkAt = g.clock.now
    w.talk.instruct(this.showDoor ? L.tipi.exit : L.tipi.lift[3])
    void g.showHint()
    return true
  }
}
