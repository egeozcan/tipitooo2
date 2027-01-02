import { C, ease, type DragControl, type Game, type Mood, type Pt, type Sprite } from '../../kit'
import type { Band } from './band'
import { H, W } from './palette'
import type { Part, Who } from './people'
import { caughtBody, duckingBody, heldBody, mixPose, ownBody, ownLegs, ownRoot, panHip, tapRoot, trick, wavingBody, type Body } from './poses'
import { beatOf, FIT, Screen } from './screens'

/** One thing that can be dragged: half a person, or a whole one that fills a column. */
export interface Piece {
  who: Who
  part: Part | 'whole'
  s: Screen
  col: number
  /** 0 above, 1 below. A whole person starts at 0. */
  row: number
  /** In flight: hands off. */
  busy: boolean
  /** Stands with its other half and is about to lock onto it: hands off until that has happened. */
  joining: boolean
  /** Counts the flights, so that only the last one lands. */
  flight: number
  held: boolean
  ctl: DragControl
  /** How far the body gives in to what is below or above it, 0…1. */
  act: number
  /** Seconds left of a delighted face, and of a cross one. */
  joy: number
  cross: number
  /** Progress of a trick, 1 when idle. */
  trick: number
  /** Raised pan, 0…1. Only Naciye has one. */
  pan: number
}
export interface Place { who: Who; part: Part; col: number; row: number }
export interface Spot { x: number; y: number; s: number }
/** `home` is a mere touch, `slip` a set that was pulled along and let go too early. */
export type DropResult = 'join' | 'swap' | 'home' | 'slip' | 'refuse'
export interface Hooks {
  /** A finger is on a set. */
  grabbed?: () => void
  dropped?: (r: DropResult, p: Piece) => void
  /** Somebody is whole. `first`: nobody else is through the same drop, half a second before. */
  joined?: (who: Who, first: boolean) => void
  allWhole?: () => void
  /** A body starts to suffer from its neighbour. */
  performs?: (body: Piece, other: Piece) => void
  refused?: (owner: Who) => void
  /** A touch on somebody; true if that was all. */
  touched?: (p: Piece) => boolean
}
const SLOT = [0, 1] as const
/** Each performance: this long caught, then as long in one's own rhythm. */
const CAUGHT = 1.5

/**
 * The wall of televisions. It knows who stands where, follows the finger, swaps and joins.
 * All positions are in units of one set (208 × 240); `root` carries place and size on the stage.
 */
export class Wall {
  readonly root: Sprite
  cols = 0
  pieces: Piece[] = []
  hooks: Hooks = {}
  /** In the shop window halves are swapped freely and nobody locks together. */
  free = false
  bw = false
  /** 1 on the bench, smaller while there is something to choose. */
  shrink = 1
  private spot: () => Spot = () => ({ x: 500, y: 350, s: 1 })
  private lockedFor = new Set<string>()
  private turn = 0
  private turnT = 0
  private announced: Piece | null = null
  private wrongAt = -99

  constructor(readonly g: Game, private band: Band) {
    this.root = g.add('')
    g.onLayout(() => { this.root.stop(); this.fit() })
    g.tick(dt => this.frame(dt))
  }

  // ------------------------------------------------------------------ places

  private fit(): void { const p = this.spot(); this.root.at(p.x, p.y); this.root.scale = p.s * this.shrink }
  /** Move the wall somewhere else; it is found again there when the screen turns. */
  moveTo(spot: () => Spot, d = 0, shrink = 1): void {
    this.spot = spot; this.shrink = shrink
    if (!d) { this.root.stop(); this.fit(); return }
    const p = spot()
    void this.root.to({ x: p.x, y: p.y, scale: p.s * shrink }, { d, ease: 'inOut' })
  }
  slot(col: number, row: number, cols = this.cols): Pt { return { x: (col - (cols - 1) / 2) * W, y: (row - 0.5) * H } }
  private home(p: Piece): Pt { const q = this.slot(p.col, p.row); return p.part === 'whole' ? { x: q.x, y: 0 } : q }
  toStage(p: Pt): Pt { const r = this.root; return { x: r.x + p.x * r.scale, y: r.y + p.y * r.scale } }
  private toWall(p: Pt): Pt { const r = this.root; return { x: (p.x - r.x) / r.scale, y: (p.y - r.y) / r.scale } }
  /** A point of somebody's picture (figure units) on the stage. */
  point(p: Piece, fx: number, fy: number): Pt {
    const s = p.s.sprite, dy = p.part === 'body' ? H / 2 : p.part === 'legs' ? -H / 2 : 0
    return this.toStage({ x: s.x + fx * FIT, y: s.y + dy + fy * FIT })
  }
  at(col: number, row: number): Piece | undefined { return this.pieces.find(p => p.col === col && (p.part === 'whole' || p.row === row)) }
  find(who: Who, part?: Part): Piece | undefined { return this.pieces.find(p => p.who === who && (p.part === 'whole' || !part || p.part === part)) }
  get allWhole(): boolean { return this.pieces.length > 0 && this.pieces.every(p => p.part === 'whole') }
  /** Whether a column shows one person from head to foot. */
  matches(col: number): boolean {
    const a = this.at(col, 0), b = this.at(col, 1)
    return !!a && !!b && (a.part === 'whole' || (a.who === b.who && a.part === 'body' && b.part === 'legs'))
  }
  /** Middle of the set in the child's hand, on the stage. */
  get inHand(): Pt | null { const p = this.pieces.find(q => q.held); return p ? this.toStage(p.s.sprite) : null }
  get calm(): boolean { return this.pieces.every(p => !p.busy && !p.joining && !p.held) }

  // ------------------------------------------------------------------ pieces

  /** Several parts of the story may lock the wall; it opens when all of them are done. */
  lock(why: string, on: boolean): void {
    if (on) this.lockedFor.add(why); else this.lockedFor.delete(why)
    for (const p of this.pieces) this.arm(p)
  }
  get locked(): boolean { return this.lockedFor.size > 0 }
  private arm(p: Piece): void { p.ctl.enabled = !this.locked && !p.busy && !p.joining }

  add(who: Who, part: Piece['part'], col: number, row: number, bw = this.bw, crossbar = false): Piece {
    const s = new Screen(this.g, this.root, [{ who, part }], bw, crossbar)
    const p: Piece = { who, part, s, col, row, busy: false, joining: false, flight: 0, held: false, ctl: null!, act: 0, joy: 0, cross: 0, trick: 1, pan: 0 }
    const q = this.home(p)
    s.sprite.at(q.x, q.y)
    s.raise(row === 0, true)
    this.pieces.push(p)
    this.listen(p)
    this.pose(p, 0, false)
    return p
  }
  remove(p: Piece): void {
    p.ctl.off(); p.s.remove()
    this.pieces = this.pieces.filter(q => q !== p)
  }
  clear(): void { for (const p of [...this.pieces]) this.remove(p) }

  private listen(p: Piece): void {
    const { g, band } = this, s = p.s.sprite
    let start: Pt = { x: 0, y: 0 }, last = start, lifted = false
    p.ctl = g.drag(s, {
      keep: true, quiet: true, lift: 1.03, home: this.home(p),
      targets: () => [{ x: last.x, y: last.y, r: 1e6 }],
      onGrab: pt => {
        start = last = pt; lifted = false
        band.humOn(p.who); g.sfx('grab', { vol: 0.6 })
        p.s.fizz(0.12)
        this.hooks.grabbed?.()
      },
      onMove: pt => {
        last = pt
        if (!lifted && Math.hypot(pt.x - start.x, pt.y - start.y) > 12) {
          lifted = true; p.held = true
          void s.to({ scale: 1.1 }, { d: 0.18, ease: 'back' })
        }
        if (lifted) this.light(p, this.target(p, pt))
      },
      onEnd: () => { p.held = false; band.humOff(); this.light(null, null) },
      onDrop: () => this.drop(p, Math.hypot(last.x - start.x, last.y - start.y) < 60 ? null : this.target(p, last), lifted),
    })
    g.tap(s, () => this.release(p))
    this.arm(p)
  }
  /** Everything a held set could go to glows a little, the one under the finger brightly. */
  private light(p: Piece | null, on: Piece | null): void {
    for (const q of this.pieces) q.s.glow(!p || q === p ? 0 : q === on ? 1 : p.part !== 'whole' && q.part === 'whole' && !this.free ? 0 : 0.35)
  }
  /** The set under the finger, else the one that is covered most. */
  private target(p: Piece, finger: Pt): Piece | null {
    const f = this.toWall(finger), s = p.s.sprite, whole = p.part === 'whole', h = whole ? H * 2 : H
    let best: Piece | null = null, most = 0.3
    for (let col = 0; col < this.cols; col++) for (const row of whole ? [0] : SLOT) {
      const q = this.at(col, row)
      if (!q || q === p || (whole && col === p.col)) continue
      const c = whole ? { x: this.slot(col, 0).x, y: 0 } : this.slot(col, row)
      if (Math.abs(f.x - c.x) <= W / 2 && Math.abs(f.y - c.y) <= h / 2) return q
      const part = (Math.max(0, W - Math.abs(s.x - c.x)) / W) * (Math.max(0, h - Math.abs(s.y - c.y)) / h)
      if (part > most) { most = part; best = q }
    }
    return best
  }

  // ------------------------------------------------------------------ dropping

  private drop(p: Piece, q: Piece | null, moved: boolean): boolean {
    // Taken apart in the child's hand: there is nothing left to put anywhere.
    if (!this.pieces.includes(p)) return false
    // Turning the tablet lets go of everything: the set goes home instead of landing on what was below it.
    const turned = Math.abs(this.g.root.clientWidth / this.g.view.w - this.g.root.clientHeight / this.g.view.h) > 0.01
    if (!q || q.busy || q.joining || turned || this.locked) { this.release(p, !turned && moved); return false }
    if (!this.free && p.part !== 'whole' && q.part === 'whole') {
      q.cross = 1.1
      void q.s.sprite.shake(20)
      this.g.sfx('boing'); q.s.fizz(0.2)
      this.hooks.refused?.(q.who)
      this.hooks.dropped?.('refuse', p)
      return false
    }
    this.hooks.dropped?.(this.swap(p, q) ? 'join' : 'swap', p)
    return true
  }
  /** Set down where it was: home, pat!, and both halves of the person hop on the same note. */
  private release(p: Piece, moved = false): void {
    if (p.busy || !this.pieces.includes(p)) return
    this.band.pat()
    p.s.fizz(0.16)
    if (this.hooks.touched?.(p)) return
    if (!this.locked) this.hooks.dropped?.(moved ? 'slip' : 'home', p)
    if (p.part === 'whole') { this.show(p); return }
    // Black and white must not give itself away, but a child who has just tried gets a second look.
    const alone = p.s.bw && this.g.clock.now - this.wrongAt > 4
    this.hopTogether(p.who, alone ? p : undefined)
  }
  hopTogether(who: Who, only?: Piece): void {
    for (const q of this.pieces) if (only ? q === only : q.who === who) {
      q.joy = 0.9
      void q.s.sprite.hop(30, 0.4)
    }
    this.band.note(who); this.band.foot(who)
  }
  /** A whole person shows off. */
  show(p: Piece): void {
    p.joy = 1.2
    this.band.note(p.who); this.band.foot(p.who)
    void p.s.sprite.hop(18, 0.36)
    if (p.trick < 1) return
    p.trick = 0
    void this.g.tween(p, { trick: 1 }, { d: 0.95, ease: 'inOut' })
  }

  /** Swap two sets, or two columns. A half that finds its other half always joins there. True if anybody becomes whole. */
  swap(p: Piece, q: Piece): boolean {
    const from = { col: p.col, row: p.row }, moved: Piece[] = [p]
    if (p.part === 'whole') {
      const to = q.col
      for (const r of this.pieces) if (r.col === to) { moved.push(r); r.col = from.col }
      p.col = to
    } else if (!this.free && q.who === p.who) {
      const stranger = this.pieces.find(r => r.col === q.col && r !== q && r !== p)
      if (stranger) { stranger.col = from.col; stranger.row = from.row; moved.push(stranger) }
      p.col = q.col
      p.row = p.part === 'body' ? 0 : 1
      if (q.row !== 1 - p.row) moved.push(q)
      q.row = 1 - p.row
    } else {
      p.col = q.col; p.row = q.row
      q.col = from.col; q.row = from.row
      moved.push(q)
    }
    for (const r of moved) void this.fly(r, r === p)
    return this.after(p, moved)
  }

  /** To its place: the set from the hand lands at once, the others hop over. */
  private async fly(p: Piece, fromHand: boolean, height = 90): Promise<void> {
    const s = p.s.sprite, to = this.home(p), flight = ++p.flight
    p.busy = true; p.ctl.home = to; this.arm(p)
    if (p.row !== 0) p.s.raise(false)
    if (fromHand) { await s.to(to, { d: 0.14 }); void s.squash(0.14) }
    else { s.toFront(); await s.leap(to.x, to.y, { d: 0.42, height }) }
    // Sent somewhere else before it came down.
    if (flight !== p.flight) return
    this.band.gum(fromHand ? 1 : 0.5)
    p.s.fizz(0.35)
    p.s.raise(p.row === 0)
    p.busy = false; this.arm(p)
  }
  /** What a drop leads to: halves that lock together, or a new muddle that performs at once. */
  private after(p: Piece, moved: Piece[]): boolean {
    const { g } = this, whole = p.part === 'whole'
    const joins = this.free ? [] : [...new Set(moved.map(r => r.col))].filter(c => this.matches(c) && this.at(c, 0)!.part !== 'whole')
    if (p.part !== 'whole') joins.sort(a => (a === p.col ? -1 : 1))
    joins.forEach((col, i) => {
      const pair = [this.at(col, 0)!, this.at(col, 1)!], wait = moved.some(r => r !== p && r.col === col) ? 0.46 : 0.17
      for (const r of pair) { r.joining = true; this.arm(r) }
      g.after(wait + i * 0.5, () => this.join(pair, i === 0, i === joins.length - 1))
    })
    if (!joins.length && !whole) { this.wrongAt = g.clock.now; g.after(0.46, () => this.perform(p.col)) }
    return joins.length > 0
  }
  /** Çat! The bar between the halves melts, and in black and white the colour comes. */
  private join(pair: Piece[], first: boolean, last: boolean): void {
    const { g } = this, [{ who, col, s: { bw: faded } }, legs] = pair
    if (pair.some(r => r.busy)) { g.after(0.05, () => this.join(pair, first, last)); return }
    for (const r of pair) { r.joining = false; this.arm(r) }
    // Nobody can part them while they wait. Should it ever happen all the same, they simply stay two halves.
    if (legs.col !== col || !this.matches(col) || !pair.every(r => this.pieces.includes(r))) return
    for (const r of pair) {
      if (!faded) { this.remove(r); continue }
      r.ctl.off(); r.s.sprite.touchable = false
      this.pieces = this.pieces.filter(q => q !== r)
      this.ghosts.push(r.s)
    }
    const p = this.add(who, 'whole', col, 0, false, true)
    for (const s of faded ? this.ghosts : []) { s.sprite.toFront(); void s.sprite.to({ alpha: 0 }, { d: 0.7 }).then(() => { s.remove(); this.ghosts = this.ghosts.filter(q => q !== s) }) }
    const m = { t: 0 }
    void g.tween(m, { t: 1 }, { d: 0.6, ease: ease.inOut, onUpdate: () => { if (!p.s.sprite.removed) p.s.melt(m.t) } })
    p.joy = 1.6
    p.s.fizz(0.15)
    this.band.cat(who); this.band.foot(who)
    void p.s.sprite.hop(26, 0.4)
    const c = this.point(p, 0, 0)
    g.burst(c.x, c.y, { n: 14, shape: ['star', 'dot'], colors: [C.lemon, C.snow, C.marigold], power: 360, size: 15 })
    this.hooks.joined?.(who, first)
    if (last && this.allWhole) this.hooks.allWhole?.()
  }
  private ghosts: Screen[] = []

  // ------------------------------------------------------------------ whole wall

  /** Halves hop from wherever people are now to a new arrangement. Resolves when all have landed. */
  async muddle(places: readonly Place[], bw = false): Promise<void> {
    const { g } = this
    this.lock('muddle', true)
    const now = new Map(this.pieces.map(p => [`${p.who}${p.part}`, p] as const))
    this.bw = bw
    const pieces = places.map(o => {
      const old = now.get(`${o.who}whole`), half = now.get(`${o.who}${o.part}`)
      if (half) { half.col = o.col; half.row = o.row; return half }
      const p = this.add(o.who, o.part, old?.col ?? o.col, o.part === 'body' ? 0 : 1, bw)
      p.col = o.col; p.row = o.row
      p.s.fizz(0.5)
      return p
    })
    for (const p of [...this.pieces]) if (p.part === 'whole') this.remove(p)
    await Promise.all(pieces.map(async (p, i) => {
      const q = this.home(p), s = p.s.sprite
      if (Math.hypot(q.x - s.x, q.y - s.y) < 2) { p.ctl.home = q; void s.hop(14, 0.3); return }
      p.busy = true
      await g.wait(i * 0.035)
      await this.fly(p, false, 70 + i * 14)
    }))
    this.turnT = 0; this.announced = null
    this.lock('muddle', false)
  }
  /** New people roll in from the left, side by side on one cart; everybody else makes room. `ride` is where the cart holds them meanwhile. */
  async enter(people: readonly Who[], bw: boolean, ride: () => number, d = 0.7): Promise<void> {
    const n = people.length, { g, root } = this
    this.cols += n
    for (const q of this.pieces) if (q.col >= 0) { q.col += n; const h = this.home(q); q.ctl.home = h; void q.s.sprite.to(h, { d: d * 0.7, ease: 'inOut' }) }
    const edge = (g.view.x - root.x) / root.scale
    const riders = people.map((who, col) => {
      const p = this.add(who, 'whole', col, 0, bw), s = p.s.sprite
      s.at(edge - W * (n - col), ride())
      p.busy = true; this.arm(p)
      return p
    })
    const off = g.tick(() => { for (const p of riders) p.s.sprite.y = ride() })
    await Promise.all(riders.map(p => p.s.sprite.to({ x: this.home(p).x }, { d, ease: n > 1 ? 'inOut' : 'out' })))
    off()
    // Off the cart: thump!
    await Promise.all(riders.map(p => p.s.sprite.to({ y: this.home(p).y }, { d: 0.11, ease: 'in' })))
    this.band.gum(0.6)
    for (const p of riders) { void p.s.sprite.squash(0.07); p.busy = false; this.arm(p) }
  }
  /** Up and away in one jump, over the heads of whoever comes next. */
  async leave(p: Piece, d = 0.5): Promise<void> {
    const { g, root } = this, from = p.col
    p.busy = true; this.arm(p)
    // No longer part of any column.
    p.col = -1
    this.cols--
    for (const q of this.pieces) if (q.col >= 0) { if (q.col > from) q.col--; const h = this.home(q); q.ctl.home = h; void q.s.sprite.to(h, { d, ease: 'inOut' }) }
    p.s.sprite.toFront(); p.joy = d
    await p.s.sprite.to({ y: (g.view.y - root.y) / root.scale - H * 1.2 }, { d, ease: 'inBack' })
    this.remove(p)
  }
  /** Every set jumps when the wall is hit. */
  jolt(amount = 1): void {
    for (const p of this.pieces) { void p.s.sprite.hop(12 * amount, 0.22); p.s.fizz(0.3) }
  }
  lightColumn(col: number, on: boolean): void { for (const p of this.pieces) if (p.col === col) p.s.glow(on ? 0.9 : 0) }

  // ------------------------------------------------------------------ acting

  private get muddled(): number[] {
    const out: number[] = []
    for (let c = 0; c < this.cols; c++) if (!this.matches(c) && this.at(c, 0) && this.at(c, 1)) out.push(c)
    return out
  }
  /** It is this column's turn to suffer, now. */
  perform(col: number): void { this.turn = Math.max(0, this.muddled.indexOf(col)); this.turnT = 0; this.announced = null }

  private frame(dt: number): void {
    const list = this.muddled
    this.turnT += dt
    if (this.turnT > CAUGHT * 2) { this.turnT = 0; this.turn++; this.announced = null }
    const stage = this.turnT < CAUGHT ? list[this.turn % Math.max(1, list.length)] : -1
    for (const p of this.pieces) this.pose(p, dt, p.col === stage)
    for (const s of this.ghosts) s.frame(dt)
  }
  private pose(p: Piece, dt: number, onStage: boolean): void {
    const b = beatOf(this.g.clock.now), { who } = p, rig = p.s.rigs[0]
    p.joy = Math.max(0, p.joy - dt); p.cross = Math.max(0, p.cross - dt)
    let r = ownRoot(who, b), body = ownBody(who, b), legs = ownLegs(who, b), mood: Mood = 'smile', look: [number, number] = [0, 0]
    if (p.part === 'whole') {
      mood = 'happy'
      if (p.trick < 1) {
        const t = trick(who, p.trick), k = Math.sin(Math.PI * p.trick)
        r = { x: r.x + t.root.x, y: r.y + t.root.y, r: r.r * (1 - k) + t.root.r, px: t.root.px, sx: t.root.sx }
        body = mixPose(body, { ...body, ...t.body } as Body, Math.min(1, k * 1.5))
        if (t.spin) legs = ownLegs(who, b + t.spin)
      }
    } else {
      const other = this.at(p.col, 1 - p.row), near = other && other !== p && !other.busy && !p.busy && !p.held && !other.held
      const own = near && this.matches(p.col)
      const on = near && !own && onStage
      p.act += Math.sign((on ? 1 : 0) - p.act) * Math.min(Math.abs((on ? 1 : 0) - p.act), dt * 5)
      const k = p.act, up = p.row === 0
      if (p.held || p.busy) { if (p.part === 'body') { body = heldBody(b); mood = 'wow'; look = [0, 1] } else r = { ...r, y: r.y + 4 } }
      else if (near && k > 0) {
        const m = k * k * (3 - 2 * k)
        if (p.part === 'legs') { if (other.part === 'legs') r = mixPose(r, tapRoot(b), m) }
        else if (other.part === 'body') { body = mixPose(body, wavingBody(b), m); mood = 'happy'; look = [0, up ? 1 : -1] }
        else if (!up) { body = mixPose(body, duckingBody(b), m); mood = 'grumpy'; look = [0, -1] }
        else { const c = caughtBody(who, other.who, b); r = mixPose(r, c.root, m); body = mixPose(body, c.body, m); mood = other.who === 'naciye' ? 'cheeky' : 'wow'; look = [0, 0.8] }
        if (on && p.part === 'body' && this.announced === null && k > 0.6) { this.announced = p; this.hooks.performs?.(p, other) }
      } else if (p.part === 'body' && near && !own) look = [0, up ? 1 : -1]
      if (own) mood = 'happy'
    }
    if (p.pan > 0) {
      const flip = Math.max(0, Math.sin(Math.PI * b)) ** 2, x = panHip(b)
      legs = mixPose(legs, { ...legs, hip: x }, p.pan)
      body = mixPose(body, { ...body, x, r: -2, hr: -6, rx: 27, ry: -99 - 5 * flip, prop: -7 * flip }, p.pan)
      rig.dough(p.pan * flip)
    }
    if (p.joy > 0) mood = 'joy'
    if (p.cross > 0) { mood = 'grumpy'; body = { ...body, hr: 10 * Math.sin(this.g.clock.now * 26) * p.cross } }
    rig.root(r); rig.body(body); rig.legs(legs); rig.mood(mood, look)
    p.s.frame(dt)
  }
}
