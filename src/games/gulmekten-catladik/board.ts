import type { DragControl, Game, Pt, Sprite } from '../../kit'
import { BESIDE, dist, layout, TOUCHING, WAIT_SCALE } from './layout'
import { L } from './lines'
import { Nut } from './nut'
import type { Kind } from './nut-art'
import { P } from './palette'
import { coneOpen, coneShut } from './props'
import { allContent, moodsOf, WAITING, type Mode, type Mood, type Solver, type Step } from './rules'
import { STEP, tak, voiceOf } from './sound'
import type { Talk } from './speech'
import { Tray } from './tray'

export interface Placed {
  kind: Kind
  look?: number
  seat: number
  /** Waits in a twisted paper cone until everybody else sits. */
  cone?: boolean
  /** The newcomer: holds out longest and then laughs alone for a moment. */
  guest?: boolean
  /** Place on the counter; otherwise the next free one. */
  slot?: number
}
export interface DropInfo { nut: Nut; better: boolean; trade: boolean }
interface Land { hollow: number; other?: Nut }

const near = (h: number) => (h < WAITING ? TOUCHING[h] : [])

/**
 * The tray with everybody on it. The seating decides all moods at the moment of a drop; the fights, yawns and
 * somersaults that follow only show it, so the child may go on at any time and nothing can be spoiled.
 */
export class Board {
  readonly tray: Tray
  nuts: Nut[] = []
  mode: Mode = 'day'
  solver: Solver | null = null
  /** Only these hollows light up (the very first drop), or all. */
  allowed: number[] | null = null
  held: Nut | null = null
  /** Full trays play themselves and free play has no misses. */
  free = false
  /** The very first fight takes its time. */
  slowFight = false
  onDrop: (d: DropInfo) => void = () => {}
  onGrab: (n: Nut) => void = () => {}
  /** A tap that changes nothing. */
  onTap: () => void = () => {}

  private slots = 1
  private lockedNow = true
  private drags = new Map<Nut, DragControl>()
  private guest: Nut | null = null
  private cone: { nut: Nut; sprite: Sprite; open: boolean } | null = null
  private wave = 0
  private busyUntil = 0
  /** How long a won tray is left alone before the round ends. A somersault has been pause enough. */
  private rest = 0.5
  private playing = 0
  private focus: { at: Pt; until: number } | null = null
  private nextQuarrel = 0
  private quarrels = 0
  private nextOffer = 0

  constructor(readonly g: Game, readonly talk: Talk) {
    this.tray = new Tray(g)
    talk.named = kinds => this.nuts.filter(n => kinds.includes(n.kind) && n !== this.held).slice(0, 3).forEach((n, i) => g.after(i * 0.12, () => { void n.sprite.hop(26, 0.36) }))
    this.tray.wells.forEach((w, i) => g.tap(w, () => { this.tray.knock(i); this.onTap() }))
    g.tap(this.tray.rim, () => {
      this.tray.rattle(); g.sfx('knock', { pitch: 0.8 })
      if (this.free && this.seated.length === 6) void this.play(4)
      this.onTap()
    })
    g.onLayout(() => this.place())
    g.tick(() => this.look())
  }

  // ------------------------------------------------------------------ who is where

  get seated(): Nut[] { return this.nuts.filter(n => n.seat < WAITING) }
  get waiting(): Nut[] { return this.nuts.filter(n => n.seat === WAITING) }
  at(h: number): Nut | undefined { return this.nuts.find(n => n.seat === h) }
  get places(): number[] { return this.nuts.map(n => n.seat) }
  get moods(): Mood[] { return moodsOf(this.nuts.map(n => n.kind), this.places, this.mode) }
  private beside(n: Nut): Nut[] { return near(n.seat).map(h => this.at(h)).filter(m => !!m) }
  /** Would a nut in hollow `h` touch this one? */
  touches(n: Nut, h: number): boolean { return n.seat < WAITING && near(n.seat).includes(h) }
  private mood(n: Nut): Mood { return n.going ? 'shut' : n.mood }
  get settled(): boolean { return !this.held && !this.tray.flipping && this.g.clock.now > this.busyUntil }
  /** Everybody sits, everybody laughs (or sleeps), and nobody is in the air. */
  get solved(): boolean {
    return this.settled && this.g.clock.now > this.busyUntil + this.rest && allContent(this.nuts.map(n => n.kind), this.places, this.mode)
  }
  /** The round is still to be won: nothing that is said about it has become untrue. */
  get open(): boolean { return !this.lockedNow && !!this.best() }
  /** Drops to go. */
  get left(): number { return this.solver?.left(this.places) ?? 0 }
  get locked(): boolean { return this.lockedNow }
  set locked(v: boolean) { this.lockedNow = v; for (const [n, d] of this.drags) d.enabled = !v && this.mayMove(n) }
  private mayMove(n: Nut): boolean { return this.cone?.nut !== n || this.cone.open }

  /** The first drop of the shortest win: company before jokes, and the shortest way. */
  best(): Step | null {
    const s = this.solver
    if (!s) return null
    if (this.cone?.open) {
      const to = s.lastWins(this.places)
      if (to >= 0 && to !== this.cone.nut.seat) return { nut: this.nuts.indexOf(this.cone.nut), to }
    }
    const first: Kind[] = ['findik', 'badem', 'kestane', 'ceviz', 'fistik', 'leblebi'], spots = layout(this.g).hollows
    const cost = (x: Step) => first.indexOf(this.nuts[x.nut].kind) * 1000 + dist(this.nuts[x.nut].sprite.center(), spots[x.to])
    return s.best(this.places).filter(x => !this.allowed || this.allowed.includes(x.to)).sort((a, b) => cost(a) - cost(b))[0] ?? null
  }

  // ------------------------------------------------------------------ dealing

  /** New nuts hop in from the sides, the old ones hop away. */
  deal(list: Placed[], mode: Mode, o: { solver?: Solver; slots?: number } = {}): void {
    for (const n of this.nuts) this.dismiss(n)
    const old = this.cone?.sprite
    void old?.to({ scale: 0, y: old.y + 60 }, { d: 0.25 }).then(() => old.remove())
    this.hush()
    this.nuts = []; this.cone = null; this.guest = null; this.held = null; this.allowed = null
    this.mode = mode; this.solver = o.solver ?? null
    this.wave++; this.busyUntil = this.g.clock.now + 0.7; this.quarrels = 0; this.nextQuarrel = 0
    this.tray.tie(null); this.tied = ''
    this.slots = o.slots ?? list.filter(p => p.seat === WAITING).length
    list.forEach((p, i) => this.bring(p, i * 0.09))
    // They arrive in the mood that their places give them, so the tray can be read at once.
    const moods = this.moods
    this.nuts.forEach((n, i) => { if (n.seat < WAITING) n.settle(moods[i], 0.01) })
    this.ripple()
  }
  /** One more nut hops in. */
  bring(p: Placed, delay = 0): Nut {
    const { g } = this, n = new Nut(g, p.kind, p.look)
    n.seat = p.seat
    const taken = this.waiting.map(m => m.slot)
    n.slot = p.slot ?? Array.from({ length: this.slots }, (_, i) => i).find(i => !taken.includes(i)) ?? 0
    n.sprite.data.nut = n
    this.nuts.push(n)
    if (p.guest) this.guest = n
    n.settle(this.ownMood(n), 0.01)
    this.arm(n)
    const to = this.home(n), side = p.seat === WAITING ? (to.x < g.W / 2 ? -1 : 1) : to.y < layout(g).tray.y ? -1 : 1
    if (p.cone) this.wrap(n)
    if (p.seat < WAITING) n.sprite.moveTo(this.tray.seats)
    const goal = this.local(n, to), from = p.seat === WAITING ? { x: goal.x + side * 120, y: goal.y + 420 } : { x: goal.x * 1.4, y: -layout(g).tray.y + g.view.y - 120 }
    n.sprite.at(from.x, from.y); n.sprite.scale = to.scale
    g.after(delay, () => {
      if (this.held === n || n.sprite.removed) return
      const now = this.home(n), spot = this.local(n, now)
      void n.sprite.leap(spot.x, spot.y, { d: 0.48, height: p.seat === WAITING ? 150 : 40 })
      g.sfx('whoosh', { pitch: 1.3, vol: 0.35 })
      g.after(0.48, () => { n.arrived = true; if (n.seat < WAITING) { tak(g, n, 0.7); this.tray.rattle(0.7) } else tak(g, n, 0.45); this.sortSeats(); this.scarf() })
    })
    return n
  }
  /** The nuts on the counter leave. */
  clearCounter(): void { for (const n of this.waiting) this.dismiss(n); this.nuts = this.seated }
  /** The show goes on without the tray: hands over the seated nuts, which from now on belong to the caller. */
  release(): Nut[] {
    const all = this.seated.sort((a, b) => a.seat - b.seat)
    this.wave++; this.hush(); this.tray.tie(null)
    for (const n of all) {
      const c = n.sprite.center()
      this.drags.get(n)?.off(); n.omen = null; n.strain = null; n.watch = null
      n.sprite.moveTo(this.g.layers.main).at(c.x, c.y)
    }
    this.nuts = []
    return all
  }
  private dismiss(n: Nut): void {
    const { g } = this, c = n.sprite.center(), side = c.x < g.W / 2 ? -1 : 1
    this.drags.get(n)?.off(); this.drags.delete(n)
    n.sprite.touchable = false
    n.sprite.stop().moveTo(g.layers.main); n.sprite.at(c.x, c.y)
    void n.sprite.to({ rot: side * 200, scale: 0.6 }, { d: 0.5 })
    void n.sprite.leap(c.x + side * 260, g.view.y + g.view.h + 160, { d: 0.55, height: 210 }).then(() => n.remove())
  }
  /** What a nut does on the counter, far from everybody. */
  private ownMood(n: Nut): Mood { return moodsOf([n.kind], [WAITING], this.mode)[0] }

  /** Resting place in stage units, with the scale it has there. */
  private home(n: Nut): Pt & { scale: number } {
    const l = layout(this.g)
    return n.seat < WAITING ? { ...l.hollows[n.seat], scale: 1 } : { ...l.waiting(this.slots)[n.slot], scale: WAIT_SCALE }
  }
  private local(n: Nut, p: Pt): Pt { return n.seat < WAITING ? this.tray.local(p) : p }
  private place(): void {
    for (const n of this.nuts) {
      if (n.sprite.held) continue
      const h = this.home(n), p = this.local(n, h)
      n.sprite.at(p.x, p.y); n.sprite.scale = h.scale
    }
    if (this.cone) { const h = layout(this.g).waiting(this.slots)[this.cone.nut.slot]; this.cone.sprite.at(h.x, h.y) }
    this.scarf()
  }
  /** The lower row overlaps the upper one. */
  private sortSeats(): void {
    const order = this.seated.filter(n => !n.sprite.held).sort((a, b) => layout(this.g).hollows[a.seat].y - layout(this.g).hollows[b.seat].y)
    for (const n of order) n.sprite.toFront()
  }

  // ------------------------------------------------------------------ carrying

  private arm(n: Nut): void {
    let cancelled = false
    const ctl = this.g.drag(n.sprite, {
      keep: true, quiet: true, home: false, lift: 1,
      targets: () => { const land = this.landing(n); return land ? [{ ...layout(this.g).hollows[land.hollow], r: 1e5, land }] : [] },
      onGrab: () => this.grab(n),
      onMove: () => this.carry(n),
      onEnd: c => { cancelled = c; this.letGo(n) },
      onDrop: t => { if (!cancelled) this.drop(n, t.land as Land); return true },
      onMiss: () => { if (!cancelled) this.g.sfx('swish', { vol: 0.5 }) },
    })
    ctl.enabled = !this.lockedNow
    this.drags.set(n, ctl)
    this.g.tap(n.sprite, () => this.tapped(n))
  }
  /**
   * Where a nut would land: the nearest free hollow (its own counts), or, held over a seated nut, the nearest free one
   * beside that nut. Only on a full tray two nuts trade places.
   */
  private landing(n: Nut): Land | null {
    const l = layout(this.g), p = n.sprite.center()
    if (Math.abs(p.x - l.tray.x) > l.tray.w / 2 + 30 || Math.abs(p.y - l.tray.y) > l.tray.h / 2 + 30) return null
    const others = this.seated.filter(m => m !== n), order = [0, 1, 2, 3, 4, 5].sort((a, b) => dist(p, l.hollows[a]) - dist(p, l.hollows[b]))
    if (others.length + (n.seat < WAITING ? 1 : 0) === 6) return { hollow: order[0], other: others.find(m => m.seat === order[0]) }
    const free = order.filter(h => !others.some(m => m.seat === h) && (!this.allowed || this.allowed.includes(h)))
    const host = others.find(m => dist(p, l.hollows[m.seat]) < BESIDE), close = host ? free.filter(h => near(host.seat).includes(h)) : []
    const hollow = close[0] ?? free[0]
    return hollow == null ? null : { hollow }
  }
  private grab(n: Nut): void {
    const { g } = this, c = n.sprite.center()
    this.held = n
    this.hush()
    n.sprite.moveTo(g.layers.main).at(c.x, c.y)
    void n.sprite.to({ scale: n.seat < WAITING ? 1.06 : 0.98, rot: 0 }, { d: 0.18, ease: 'back' })
    void g.tween(n.body, { lift: 1 }, { d: 0.12 })
    void n.sprite.squash(-0.1)
    g.sfx('grab', { pitch: n.kind === 'ceviz' ? 0.7 : n.kind === 'leblebi' ? 1.4 : 1 })
    if (n.kind === 'leblebi' && n.mood === 'laugh') n.laugh(0.5)
    if (n.kind === 'kestane' || n.kind === 'findik') this.tray.tie(null)
    this.carry(n)
    this.onGrab(n)
  }
  private carry(n: Nut): void {
    const land = this.landing(n), h = land?.hollow ?? null
    this.tray.light(h)
    // A mere touch must not chase Leblebi away.
    if (this.cone?.open && this.cone.nut !== n && dist(n.sprite.center(), this.home(n)) > 45) this.backIntoCone()
    const around = h == null ? [] : near(h).map(k => this.at(k)).filter(m => !!m && m !== n) as Nut[]
    for (const m of this.nuts) m.omen = null
    for (const m of around) {
      const sleepy = m.kind === 'fistik' || m.kind === 'findik' || (this.mode === 'night' && m.kind === 'leblebi')
      m.omen = n.kind === 'leblebi' && this.mode === 'day' && m.kind !== 'badem' && this.mood(m) !== 'sad' ? 'giggle' : n.kind === 'badem' && sleepy ? 'yawn' : n.kind === 'findik' && m.kind === 'kestane' ? 'friend' : null
    }
    const feels = (x: Mood) => around.some(m => this.mood(m) === x)
    n.omen = n.kind === 'kestane' ? (around.some(m => m.kind === 'findik') ? 'friend' : null) : this.mode === 'day' && feels('laugh') ? 'giggle' : feels('sleep') ? 'yawn' : null
  }
  /** The finger is off: back to its place, unless `drop` decides otherwise a moment later. */
  private letGo(n: Nut): void {
    this.held = null
    this.tray.light(null)
    for (const m of this.nuts) m.omen = null
    this.sit(n)
    if (n.kind === 'kestane' || n.kind === 'findik') this.g.after(0.25, () => this.scarf())
    this.openCone()
  }
  private sit(n: Nut, leap = false): void {
    const h = this.home(n)
    if (n.seat < WAITING) {
      const c = this.tray.local(n.sprite.center())
      n.sprite.moveTo(this.tray.seats).at(c.x, c.y)
    } else if (n.sprite.el.parentNode !== this.g.layers.main) {
      const c = n.sprite.center()
      n.sprite.moveTo(this.g.layers.main).at(c.x, c.y)
    }
    const p = this.local(n, h), far = Math.hypot(p.x - n.sprite.x, p.y - n.sprite.y)
    void this.g.tween(n.body, { lift: 0 }, { d: 0.14 })
    void n.sprite.to({ scale: h.scale }, { d: 0.2, ease: 'back' })
    if (leap || far > 150) {
      n.arrived = false
      void n.sprite.leap(p.x, p.y, { d: 0.42, height: 90 }).then(() => { n.arrived = true; this.scarf() })
    }
    else void n.sprite.to({ x: p.x, y: p.y }, { d: 0.11, ease: 'out' })
  }
  private drop(n: Nut, land: Land): void {
    const { g } = this
    if (land.hollow === n.seat) { tak(g, n, 0.6); void n.sprite.squash(0.16); return }
    const before = this.left, from = n.seat, slot = n.slot, other = land.other
    n.seat = land.hollow
    if (other) { other.seat = from; other.slot = slot; this.sit(other, true); g.sfx('whoosh', { pitch: 1.2, vol: 0.5 }) }
    this.sit(n)
    this.sortSeats()
    g.after(0.09, () => { tak(g, n); void n.sprite.squash(0.24); this.tray.rattle(0.8) })
    this.focus = { at: layout(g).hollows[n.seat], until: g.clock.now + 1.6 }
    this.spread([n, ...(other ? [other] : [])])
    this.openCone()
    const fired = this.cone?.nut === n, better = fired ? allContent(this.nuts.map(m => m.kind), this.places, this.mode) : this.left < before
    this.onDrop({ nut: n, better, trade: !!other })
  }

  // ------------------------------------------------------------------ Leblebi's cone

  private wrap(n: Nut): void {
    const p = layout(this.g).waiting(this.slots)[n.slot]
    const sprite = this.g.add(coneShut(), { x: p.x, y: p.y, hit: 84, scale: 0 })
    void sprite.to({ scale: 0.86 }, { d: 0.4, ease: 'back', delay: 0.3 })
    sprite.idle('sway', 0.7, 0.34)
    this.cone = { nut: n, sprite, open: false }
    n.sprite.visible = false; n.sprite.touchable = false
    this.g.tap(sprite, () => {
      if (!this.cone || this.cone.open) return
      void sprite.squash(0.2)
      this.g.sfx('kikir', { pitch: 1.5, vol: 0.5 })
      this.talk.remark(L.leblebi.meLast, 5)
      this.onTap()
    })
  }
  /** Everybody else sits: the cone springs open at once. */
  private openCone(): void {
    const c = this.cone
    if (!c || c.open || this.held || this.nuts.some(n => n !== c.nut && n.seat === WAITING)) return
    c.open = true
    const h = this.home(c.nut), s = c.nut.sprite
    c.sprite.calm().draw(coneOpen()).touchable = false
    void c.sprite.pop(1.4)
    s.stop().at(h.x, h.y); s.visible = true; s.touchable = true; s.scale = h.scale; s.toFront()
    void s.hop(90, 0.5)
    c.nut.laugh()
    this.g.sfx('boing', { pitch: 1.3 }); this.g.sfx('rustle')
    this.g.burst(h.x, h.y - 20, { n: 8, colors: [P.paper, '#d9d5c8'], power: 300, size: 14 })
    this.drags.get(c.nut)!.enabled = !this.lockedNow
  }
  /** Somebody else gets up: he hops back into his cone, and without him the shells close softly one by one. */
  private backIntoCone(): void {
    const c = this.cone
    if (!c?.open) return
    c.open = false
    this.drags.get(c.nut)!.enabled = false
    const wasIn = c.nut.seat < WAITING, s = c.nut.sprite
    s.touchable = false
    c.nut.seat = WAITING
    if (wasIn) { this.sit(c.nut, true); this.g.sfx('whoosh', { pitch: 1.5, vol: 0.5 }); this.spread([]) }
    this.g.after(wasIn ? 0.44 : 0.02, () => {
      if (c.open || this.cone !== c) return
      s.visible = false
      c.sprite.draw(coneShut()).idle('sway', 0.7, 0.34).touchable = true
      void c.sprite.squash(0.3)
      this.g.sfx('rustle')
    })
  }

  // ------------------------------------------------------------------ moods spread

  /** Work out everybody's mood from the seating and let it travel from nut to nut. `moved`: who has just landed. */
  spread(moved: Nut[]): void {
    const { g } = this, wave = ++this.wave, now = g.clock.now, start = now + 0.12, want = this.moods, alive = () => wave === this.wave
    this.hush()
    const asleepWins = this.mode === 'night'
    /** When each nut's present mood starts to work on its neighbours. */
    const from = this.nuts.map((n, i) => (n.mood === want[i] && !n.going ? (moved.includes(n) ? start : now) : n.going === want[i] ? n.until : Infinity))
    const depth = this.nuts.map(() => 0)
    let fights = 0, soft = 0, end = start
    // First the ones that fall silent, softly one after the other.
    this.nuts.forEach((n, i) => {
      if (want[i] === 'laugh' || want[i] === 'sleep' || from[i] < Infinity) return
      const m = want[i], t = 0.1 + 0.16 * soft++
      from[i] = now + t
      g.after(t, () => { if (!alive()) return; if (m === 'sad') n.weep(false); else n.calmDown(m as 'shut' | 'calm'); if (m === 'calm') this.warmed(n); this.ripple() })
      end = Math.max(end, now + t + 0.3)
    })
    // Then what spreads, always the nearest next one.
    for (;;) {
      let pick = -1, at = Infinity, by = -1
      this.nuts.forEach((n, i) => {
        if (from[i] < Infinity) return
        const same = this.beside(n).map(m => this.nuts.indexOf(m)).filter(k => want[k] === want[i] && from[k] < Infinity).sort((a, b) => from[a] - from[b])
        const need = (n.kind === 'ceviz' && want[i] === 'laugh') || (n.kind === 'leblebi' && want[i] === 'sleep') ? 2 : 1, k = same[need - 1]
        // Leblebi laughs out of himself, Badem sleeps by herself.
        const t = k == null ? ((n.kind === 'leblebi' && want[i] === 'laugh') || n.kind === 'badem' ? start : Infinity) : Math.max(start, from[k] + 0.24)
        if (t < at) { at = t; pick = i; by = k ?? -1 }
      })
      if (pick < 0) break
      const n = this.nuts[pick], source = by < 0 ? null : this.nuts[by]
      depth[pick] = (by < 0 ? 0 : depth[by]) + 1
      if (want[pick] === 'laugh' && n.kind !== 'leblebi') {
        const sec = this.slowFight ? 2 : Math.max(0.5, 1.2 - 0.25 * (depth[pick] - 1)) * (n === this.guest ? 1.6 : 1)
        fights++
        from[pick] = at + sec
        g.after(at - now, () => { if (alive()) void n.fight(sec, source?.sprite.center() ?? null, { onCrack: () => this.burstOut(n) }) })
      } else if (want[pick] === 'laugh') {
        from[pick] = at + 0.3
        g.after(at - now, () => { if (!alive()) return; n.settle('laugh'); n.laugh(); this.tossFrom(n); this.ripple() })
      } else {
        from[pick] = at + 0.85
        g.after(at - now, () => { if (alive()) void n.doze(0.85, () => this.tossFrom(n)) })
        g.after(at - now + 0.87, () => { if (alive()) this.ripple() })
      }
      end = Math.max(end, from[pick])
    }
    this.slowFight = false
    // Those who carry their mood with them let it out where they land.
    for (const n of moved) if (!n.going && n.seat < WAITING) g.after(0.14, () => {
      if (!alive()) return
      if (n.mood === 'laugh') { n.laugh(0.9); this.tossFrom(n) } else if (n.mood === 'sleep') { void n.doze(0.8, () => this.tossFrom(n)); g.after(0.82, () => { if (alive()) this.ripple() }) }
      this.ripple()
    })
    g.after(0.16, () => { if (alive()) this.ripple() })
    this.scarf()
    this.busyUntil = end; this.rest = 0.5
    if (fights > 2 && !asleepWins) {
      this.busyUntil = end + 0.5 + 0.34 * (fights - 1); this.rest = 0
      g.after(end - now + 0.25, () => { if (alive()) void this.tray.somersault(fights - 2) })
    }
  }
  private burstOut(n: Nut): void {
    this.focus = { at: n.sprite.center(), until: this.g.clock.now + (n === this.guest ? 1.6 : 0.8) }
    this.tray.hop(n.kind === 'ceviz' ? 24 : 12)
    this.tossFrom(n)
    this.ripple()
  }
  /** Half-moons or bubbles fly into every touching hollow: where they land is the rule. */
  private tossFrom(n: Nut): void {
    if (n.seat === WAITING || n === this.held) return
    for (const h of near(n.seat)) this.tray.toss(n.seat, h, n.mood === 'sleep' || n.going === 'sleep' ? 'yawn' : 'laugh')
  }
  /** Everything that depends on what the neighbours show right now: single brows, one shut eye, tears, tokens in empty hollows. */
  private ripple(): void {
    for (const n of this.nuts) {
      if (n.seat === WAITING) { n.feel(0); n.muffled = false; continue }
      const around = this.beside(n), laughing = around.filter(m => this.mood(m) === 'laugh').length, asleep = around.filter(m => this.mood(m) === 'sleep').length
      if (n.kind === 'ceviz') {
        const rises = laughing > n.pull && laughing === 1
        n.feel(laughing)
        if (rises && !n.going && n.mood === 'shut') { const itches = () => n.pull === 1 && n.mood === 'shut' && !n.going; this.g.after(0.5, () => { if (itches()) this.talk.soon(L.ceviz.itch, itches) }) }
      }
      if (n.kind === 'leblebi') {
        const closes = this.mode === 'night' && asleep === 1 && n.pull !== 1 && n.mood === 'laugh'
        n.feel(this.mode === 'night' ? asleep : 0)
        if (closes) this.talk.soon(L.leblebi.notTired, () => this.mode === 'night' && n.pull === 1 && n.mood === 'laugh')
        const sad = around.some(m => this.mood(m) === 'sad')
        if (sad && !n.muffled) this.talk.soon(L.leblebi.crying, () => n.muffled)
        n.muffled = sad
      }
      if (n.kind === 'kestane' && this.mood(n) === 'sad') { if (laughing > n.pull) n.weep(true); n.feel(laughing) }
    }
    for (let h = 0; h < 6; h++) {
      const around = this.at(h) ? [] : near(h).map(k => this.at(k)).filter(m => !!m && m !== this.held) as Nut[]
      this.tray.lie(h, around.filter(m => this.mood(m) === 'laugh').length, around.filter(m => this.mood(m) === 'sleep').length)
    }
  }
  private warmed(n: Nut): void {
    this.g.sfx('hmm', { pitch: 0.8, vol: 0.7 })
    this.g.after(0.35, () => { if (n.mood === 'calm') this.talk.soon(L.kestane.warm, () => n.mood === 'calm', 30) })
  }
  private tied = ''
  /** Fındık's scarf goes round both while they sit side by side. */
  private scarf(): void {
    const here = (n: Nut) => n.arrived && n.seat < WAITING && n !== this.held
    const k = this.nuts.find(n => n.kind === 'kestane' && here(n)), f = k && this.beside(k).find(n => n.kind === 'findik' && here(n))
    const key = k && f ? `${k.seat}-${f.seat}-${this.g.portrait}` : ''
    if (k) k.lean = f ? Math.sign(layout(this.g).hollows[f.seat].x - layout(this.g).hollows[k.seat].x) * 0.9 : 0
    if (key === this.tied) return
    this.tied = key
    for (const n of this.nuts) n.cosy = n === f
    if (k && f) this.g.after(0.16, () => { if (this.tied === key) this.tray.tie(f.seat, k.seat) })
    else this.tray.tie(null)
  }

  // ------------------------------------------------------------------ taps

  private tapped(n: Nut): void {
    const { g, talk } = this
    this.onTap()
    // In the middle of the fight: only more laughter that wants to get out.
    if (n.going === 'laugh') { n.bulge(n.pose.eyes === 'tight'); return }
    void n.sprite.pop(1.1)
    if (n.mood === 'sleep') {
      n.peepEye(); g.sfx('horla', { vol: 0.5 })
      if (n.kind === 'badem') talk.remark(L.badem.resting, 6); else if (n.kind === 'fistik') talk.remark(L.fistik.fiveMore, 6)
    } else if (n.mood === 'laugh') {
      n.laugh(0.8)
      if (n.kind === 'leblebi') talk.remark(L.leblebi.why, 9); else if (n.kind === 'ceviz') talk.remark(L.ceviz.maybe, 9)
    } else if (n.kind === 'ceviz') { n.glower(); g.sfx('thud', { pitch: 1.4, vol: 0.7 }) } else if (n.kind === 'kestane') {
      n.lookRound(); g.sfx('hmm', { pitch: 1.5, vol: 0.5 })
      this.nuts.find(m => m.kind === 'findik' && m !== this.held)?.offerScarf()
    } else if (n.kind === 'findik') { n.offerScarf(); g.sfx('swish', { pitch: 1.2 }) } else {
      n.pressLips(); g.note('wood', 'G4', { vol: 0.7 })
      talk.remark(L.fistik.closed, 6)
    }
  }

  // ------------------------------------------------------------------ the tray plays itself

  /** Every nut sounds its mood on the beat. A grab or a new drop hushes it. */
  async play(sec: number): Promise<void> {
    const id = ++this.playing, steps = Math.round(sec / STEP)
    for (let i = 0; i < steps; i++) {
      if (this.playing !== id) return
      this.beat(i)
      await this.g.wait(STEP)
    }
  }
  hush(): void { this.playing++ }
  private beat(i: number): void {
    const { g } = this, all = this.seated, chord = 0.9 / Math.sqrt(Math.max(1, all.length))
    if (i % 4 === 0) { this.tray.hop(i % 8 ? 10 : 18); g.note('tom', 'C3', { vol: 0.5 }) }
    for (const n of all) {
      const m = this.mood(n), v = voiceOf(n)
      if (m === 'laugh') {
        if (i % 11 === 0 && v.sfx) g.sfx(v.sfx, { pitch: v.pitch, vol: 0.5 * v.vol })
        if (v.clap[i % v.clap.length] !== 'x') continue
        g.note('marimba', v.note, { vol: 0.5 * chord })
        if (n.kind === 'fistik' || n.kind === 'ceviz') g.note('wood', n.kind === 'ceviz' ? 'C4' : v.note, { vol: 0.35 * chord, delay: 0.05 })
      } else if (m === 'sleep') { if (i % 8 !== (n.seat % 2) * 4) continue; g.sfx('horla', { pitch: n.kind === 'badem' ? 1 : 1.4, vol: 0.45 }) } else if (n.kind === 'ceviz') { if (i % 4 !== 2) continue; g.sfx('thud', { pitch: 1.3, vol: 0.5 }) } else if (n.kind === 'kestane') { if (i % 8 !== 5) continue; g.sfx('hmm', { pitch: 1.8, vol: 0.35 }) } else { if (i % 4 !== 1) continue; g.note('wood', 'E4', { vol: 0.4 }) }
      n.beat()
    }
  }

  // ------------------------------------------------------------------ every frame

  private look(): void {
    const { g } = this, now = g.clock.now, held = this.held?.sprite.center() ?? null
    const eyes = held ?? (this.focus && this.focus.until > now ? this.focus.at : null)
    const laughers = this.seated.filter(n => this.mood(n) === 'laugh' && n !== this.held)
    for (const n of this.nuts) {
      if (!n.going && n.mood !== 'calm' && now > n.looksRound) n.watch = n === this.held ? null : eyes
      // Kestane peeps at the giggler from inside the scarf.
      if (n.mood === 'calm') { const joker = this.nuts.find(m => m.kind === 'leblebi'); n.watch = joker ? joker.sprite.center() : null }
      const misses = this.mode === 'day' && n.seat < WAITING && n !== this.held && n.mood === 'shut' && !n.going && (n.kind === 'fistik' || n.kind === 'findik') && !this.beside(n).some(m => m.mood === 'laugh')
      const joke = misses && laughers.length ? laughers.reduce((a, b) => (dist(b.sprite, n.sprite) < dist(a.sprite, n.sprite) ? b : a)) : null
      if (!joke) n.strain = null
      else { const dx = joke.sprite.x - n.sprite.x, dy = joke.sprite.y - n.sprite.y, d = Math.hypot(dx, dy) || 1; n.strain = { x: dx / d, y: dy / d } }
    }
    // Nobody is wide awake at bedtime.
    if (this.mode === 'night' && !this.held) for (const n of this.nuts) if (n.mood === 'shut') n.omen = Math.sin(now * 1.6 + n.slot * 2.4 + n.seat) > 0.5 ? 'yawn' : null
    if (this.locked || !this.settled) return
    if (now > this.nextQuarrel) this.quarrel()
    if (now > this.nextOffer) {
      // A sad Kestane is never left alone: Fındık opens his scarf for her again and again.
      this.nextOffer = now + 5
      const friend = this.nuts.find(n => n.kind === 'findik')
      if (friend && this.nuts.some(n => n.seat < WAITING && n.mood === 'sad')) { friend.offerScarf(); void friend.sprite.hop(14, 0.3) }
    }
  }
  /** Two grumpy walnuts side by side stamp in turn. */
  private quarrel(): void {
    const { g } = this, grumpy = (n?: Nut) => n?.kind === 'ceviz' && n.mood === 'shut' && !n.going && n.seat < WAITING
    const a = this.nuts.find(n => grumpy(n) && this.beside(n).some(grumpy)), b = a && this.beside(a).find(grumpy)
    if (!a || !b) { this.nextQuarrel = g.clock.now + 0.5; return }
    this.nextQuarrel = g.clock.now + 5 + this.quarrels * 2
    const wave = this.wave
    ;[a, b, a, b].forEach((n, i) => g.after(0.2 + i * 0.32, () => {
      if (wave !== this.wave || this.held) return
      n.beat(); n.glower(); g.sfx('thud', { pitch: i % 2 ? 1 : 1.25, vol: 0.8 }); this.tray.rattle(i % 2 ? 1.6 : -1.6)
    }))
    if (this.quarrels++ ? this.talk.remark(L.ceviz.dontSulk) : this.talk.quarrel(L.ceviz.youFirst, L.ceviz.noYou)) return
  }
  /** Who is not where he should be in his mind: they ask for help with a little hop. */
  showUnhappy(): void {
    const want = this.mode === 'night' ? 'sleep' : 'laugh'
    this.nuts.filter(n => n.sprite.visible && n.kind !== 'badem' && n.mood !== want).forEach((n, i) => this.g.after(i * 0.28, () => {
      if (n === this.held || n.sprite.removed) return
      void n.sprite.hop(22, 0.34); void n.sprite.wobble(8)
      this.g.sfx('hmm', { pitch: n.kind === 'ceviz' ? 0.8 : 1.4, vol: 0.4 })
    }))
  }
}
